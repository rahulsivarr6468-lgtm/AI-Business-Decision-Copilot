"""Data Trainer & Incremental Merging Engine — merges new uploaded month data with existing historical data and retrains models."""
import time
from pathlib import Path
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np

from app.modules.pipeline.transformer import DataTransformer
from app.modules.prediction.forecaster_xgboost import XGBoostForecaster
from app.core.config import settings

_forecaster = XGBoostForecaster()


class DataTrainer:
    """Merges new upload datasets (e.g., month of 17.08.26 to 17.09.26) into historical data and retrains models."""

    @classmethod
    def get_dataset_date_range(cls, df: pd.DataFrame) -> Dict[str, Any]:
        """Detects date span from a dataframe."""
        if "date" not in df.columns:
            return {"has_dates": False, "range_str": "No Date Column", "min_date": None, "max_date": None}

        d_series = pd.to_datetime(df["date"], errors="coerce").dropna()
        if d_series.empty:
            return {"has_dates": False, "range_str": "Invalid Dates", "min_date": None, "max_date": None}

        min_d = d_series.min()
        max_d = d_series.max()
        return {
            "has_dates": True,
            "min_date": min_d.strftime("%Y-%m-%d"),
            "max_date": max_d.strftime("%Y-%m-%d"),
            "range_str": f"{min_d.strftime('%d.%m.%Y')} to {max_d.strftime('%d.%m.%Y')}",
            "days_covered": (max_d - min_d).days + 1,
        }

    @classmethod
    def merge_and_train(
        cls,
        new_dataset_id: str,
        master_dataset_id: str = "sample_sales",
    ) -> Dict[str, Any]:
        """
        Merges new uploaded data into existing historical data, re-engineers lag features,
        and retrains the XGBoost model to update predictions and Fast Mode memory.
        """
        start_time = time.perf_counter()
        processed_dir = Path(settings.DATA_PROCESSED_DIR)

        new_path = processed_dir / f"{new_dataset_id}_processed.csv"
        master_path = processed_dir / f"{master_dataset_id}_processed.csv"

        if not new_path.exists():
            raise FileNotFoundError(f"Uploaded dataset '{new_dataset_id}' not found at {new_path}")

        df_new = pd.read_csv(new_path, parse_dates=["date"] if "date" in pd.read_csv(new_path, nrows=0).columns else [])
        new_date_info = cls.get_dataset_date_range(df_new)
        new_rows_count = len(df_new)

        # Merge in structured database
        df_combined = None
        db_merge_stats = None
        try:
            from app.db.session import get_db_context
            from app.db.repository import DatabaseRepository
            with get_db_context() as db:
                db_merge_stats = DatabaseRepository.merge_dataset_into_master(
                    db=db,
                    new_dataset_id=new_dataset_id,
                    master_dataset_id=master_dataset_id,
                )
                df_combined = DatabaseRepository.get_dataset_dataframe(db, master_dataset_id)
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning(f"Database merge fallback to CSV: {e}")

        # If DB was not available or empty, use disk CSV merge
        if df_combined is None or df_combined.empty:
            if master_path.exists():
                df_master = pd.read_csv(master_path, parse_dates=["date"] if "date" in pd.read_csv(master_path, nrows=0).columns else [])
                old_rows_count = len(df_master)
                df_combined = pd.concat([df_master, df_new], ignore_index=True)
                subset_cols = [c for c in ["date", "revenue", "category", "region"] if c in df_combined.columns]
                if subset_cols:
                    df_combined = df_combined.drop_duplicates(subset=subset_cols, keep="last")
                else:
                    df_combined = df_combined.drop_duplicates(keep="last")
            else:
                old_rows_count = 0
                df_combined = df_new.copy()

            if "date" in df_combined.columns:
                df_combined["date"] = pd.to_datetime(df_combined["date"])
                df_combined = df_combined.sort_values("date").reset_index(drop=True)
                if "revenue" in df_combined.columns:
                    df_combined["revenue_lag_1"] = df_combined["revenue"].shift(1).bfill()
                    df_combined["revenue_lag_7"] = df_combined["revenue"].shift(7).bfill()
                    df_combined["revenue_rolling_avg_7"] = (
                        df_combined["revenue"].rolling(window=7, min_periods=1).mean()
                    )
        else:
            old_rows_count = db_merge_stats.get("previous_master_rows", 0) if db_merge_stats else 0

        # Save merged dataset as updated master CSV for file artifact parity
        df_combined.to_csv(master_path, index=False)

        # Retrain the XGBoost forecasting model
        train_result = _forecaster.train(df_combined)
        _forecaster.save(settings.MODEL_ARTIFACTS_DIR)

        elapsed = round(time.perf_counter() - start_time, 2)
        total_rows = len(df_combined)
        added_rows = total_rows - old_rows_count

        # Register model in database and persist forward forecasts
        model_version = f"v{int(time.time())}"
        model_id = None
        try:
            from app.db.session import get_db_context
            from app.db.repository import DatabaseRepository
            with get_db_context() as db:
                min_d_val = df_combined["date"].min().date() if not df_combined["date"].empty else None
                max_d_val = df_combined["date"].max().date() if not df_combined["date"].empty else None
                reg_entry = DatabaseRepository.register_trained_model(
                    db=db,
                    model_info={
                        "model_name": "xgboost_revenue",
                        "version": model_version,
                        "dataset_id": master_dataset_id,
                        "artifact_path": str(Path(settings.MODEL_ARTIFACTS_DIR) / "xgboost_revenue.pkl"),
                        "trained_rows": total_rows,
                        "min_date": min_d_val,
                        "max_date": max_d_val,
                        "training_time_seconds": elapsed,
                        "features_used": train_result.get("features_used", []),
                        "metrics": {"total_rows": total_rows, "added_rows": added_rows},
                    }
                )
                model_id = reg_entry.id

                # Generate 30-day forecast and persist to forecast_records
                forecast_points = _forecaster.forecast(df_combined, horizon_days=30)
                DatabaseRepository.save_forecasts(
                    db=db,
                    model_id=model_id,
                    dataset_id=master_dataset_id,
                    forecast_list=forecast_points,
                    horizon_days=30,
                )
        except Exception as e:
            import logging
            logging.getLogger(__name__).warning(f"Could not log to model_registry/forecasts: {e}")

        return {
            "status": "success",
            "message": f"Successfully trained and merged {new_rows_count} rows ({new_date_info['range_str']}) into the model.",
            "new_dataset_id": new_dataset_id,
            "master_dataset_id": master_dataset_id,
            "model_id": model_id,
            "model_version": model_version,
            "date_range": new_date_info,
            "previous_master_rows": old_rows_count,
            "new_uploaded_rows": new_rows_count,
            "actual_rows_added": max(0, added_rows),
            "total_trained_rows": total_rows,
            "training_time_seconds": elapsed,
            "model_features_used": train_result.get("features_used", []),
        }
