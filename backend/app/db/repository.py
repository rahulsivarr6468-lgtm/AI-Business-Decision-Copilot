"""Data access repository for database operations, deduplication, and transactions."""
import uuid
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, date
import pandas as pd
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import select, delete, update, and_, func

from app.db.models import Dataset, BusinessRecord, ModelRegistry, ForecastRecord


class DatabaseRepository:
    """Repository handling all transactional queries for business data, models, and forecasts."""

    @staticmethod
    def upsert_dataset(db: Session, meta: Dict[str, Any]) -> Dataset:
        """Creates or updates dataset metadata in the database."""
        dataset_id = meta["dataset_id"]
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()

        min_d = meta.get("min_date")
        max_d = meta.get("max_date")
        if isinstance(min_d, str):
            min_d = datetime.strptime(min_d, "%Y-%m-%d").date()
        if isinstance(max_d, str):
            max_d = datetime.strptime(max_d, "%Y-%m-%d").date()

        if dataset is None:
            dataset = Dataset(
                id=dataset_id,
                name=meta.get("name") or meta.get("filename") or dataset_id,
                filename=meta.get("filename"),
                file_format=meta.get("format") or meta.get("file_format"),
                raw_file_path=meta.get("raw_file_path"),
                processed_file_path=meta.get("processed_file_path"),
                row_count=meta.get("processed_rows") or meta.get("row_count", 0),
                min_date=min_d,
                max_date=max_d,
                is_master=meta.get("is_master", False),
            )
            db.add(dataset)
        else:
            dataset.row_count = meta.get("processed_rows") or meta.get("row_count", dataset.row_count)
            if min_d:
                dataset.min_date = min_d
            if max_d:
                dataset.max_date = max_d
            if meta.get("processed_file_path"):
                dataset.processed_file_path = meta.get("processed_file_path")
            if meta.get("raw_file_path"):
                dataset.raw_file_path = meta.get("raw_file_path")

        db.flush()
        return dataset

    @staticmethod
    def get_dataset(db: Session, dataset_id: str) -> Optional[Dataset]:
        """Fetches dataset metadata by primary key."""
        return db.query(Dataset).filter(Dataset.id == dataset_id).first()

    @staticmethod
    def list_datasets(db: Session) -> List[Dict[str, Any]]:
        """Lists all registered datasets with row counts and date ranges."""
        datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
        result = []
        for d in datasets:
            result.append({
                "dataset_id": d.id,
                "name": d.name,
                "filename": d.filename,
                "row_count": d.row_count,
                "min_date": str(d.min_date) if d.min_date else None,
                "max_date": str(d.max_date) if d.max_date else None,
                "is_master": d.is_master,
                "created_at": d.created_at.isoformat() if d.created_at else None,
            })
        return result

    @classmethod
    def bulk_insert_business_records(
        cls,
        db: Session,
        dataset_id: str,
        df: pd.DataFrame,
    ) -> int:
        """
        Inserts processed rows into business_records table.
        Prevents duplicate records for the same dataset and updates dataset summary bounds.
        """
        if df.empty:
            return 0

        # Query existing record signatures for this dataset to guarantee deduplication
        existing = db.query(
            BusinessRecord.date,
            BusinessRecord.revenue,
            BusinessRecord.category,
            BusinessRecord.region,
        ).filter(BusinessRecord.dataset_id == dataset_id).all()

        existing_signatures = {
            (r[0], float(r[1]), str(r[2]), str(r[3])) for r in existing
        }

        records_to_insert = []
        df_clean = df.copy()

        # Ensure date format
        if "date" in df_clean.columns:
            df_clean["date_parsed"] = pd.to_datetime(df_clean["date"]).dt.date
        else:
            raise ValueError("Dataframe has no 'date' column for business records.")

        def _safe_int(val, default=0):
            if pd.isna(val):
                return default
            try:
                return int(float(val))
            except (ValueError, TypeError):
                return default

        def _safe_float(val, default=0.0):
            if pd.isna(val):
                return default
            try:
                return float(val)
            except (ValueError, TypeError):
                return default

        for _, row in df_clean.iterrows():
            d_val = row["date_parsed"]
            rev_val = round(_safe_float(row.get("revenue")), 2)
            cat_val = str(row.get("category", "Unknown"))
            reg_val = str(row.get("region", "Unknown"))

            sig = (d_val, rev_val, cat_val, reg_val)
            if sig in existing_signatures:
                continue
            existing_signatures.add(sig)

            records_to_insert.append(
                BusinessRecord(
                    dataset_id=dataset_id,
                    date=d_val,
                    revenue=rev_val,
                    cost=round(_safe_float(row.get("cost")), 2),
                    gross_profit=round(_safe_float(row.get("gross_profit")), 2),
                    profit_margin_pct=round(_safe_float(row.get("profit_margin_pct")), 2),
                    units=_safe_int(row.get("units")),
                    category=cat_val,
                    region=reg_val,
                    avg_unit_price=round(_safe_float(row.get("avg_unit_price")), 2),
                    year=_safe_int(row.get("year"), d_val.year),
                    month=_safe_int(row.get("month"), d_val.month),
                    quarter=_safe_int(row.get("quarter"), (d_val.month - 1) // 3 + 1),
                    day_of_week=_safe_int(row.get("day_of_week"), d_val.weekday()),
                    is_weekend=_safe_int(row.get("is_weekend"), 1 if d_val.weekday() in [5, 6] else 0),
                    month_sin=_safe_float(row.get("month_sin"), None) if pd.notna(row.get("month_sin")) else None,
                    month_cos=_safe_float(row.get("month_cos"), None) if pd.notna(row.get("month_cos")) else None,
                    revenue_lag_1=round(_safe_float(row.get("revenue_lag_1")), 2) if pd.notna(row.get("revenue_lag_1")) else None,
                    revenue_lag_7=round(_safe_float(row.get("revenue_lag_7")), 2) if pd.notna(row.get("revenue_lag_7")) else None,
                    revenue_rolling_avg_7=round(_safe_float(row.get("revenue_rolling_avg_7")), 2) if pd.notna(row.get("revenue_rolling_avg_7")) else None,
                )
            )

        if records_to_insert:
            db.bulk_save_objects(records_to_insert)

        # Update dataset summary bounds in database
        bounds = db.query(
            func.count(BusinessRecord.id),
            func.min(BusinessRecord.date),
            func.max(BusinessRecord.date),
        ).filter(BusinessRecord.dataset_id == dataset_id).first()

        if bounds:
            total_rows, min_d, max_d = bounds
            dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
            if dataset:
                dataset.row_count = total_rows
                dataset.min_date = min_d
                dataset.max_date = max_d

        db.flush()
        return len(records_to_insert)

    @classmethod
    def get_dataset_dataframe(cls, db: Session, dataset_id: str) -> pd.DataFrame:
        """Pulls chronological dataset records from PostgreSQL into an analytical DataFrame."""
        records = (
            db.query(BusinessRecord)
            .filter(BusinessRecord.dataset_id == dataset_id)
            .order_by(BusinessRecord.date.asc(), BusinessRecord.id.asc())
            .all()
        )

        if not records:
            return pd.DataFrame()

        rows = []
        for r in records:
            rows.append({
                "date": pd.to_datetime(r.date),
                "revenue": float(r.revenue),
                "cost": float(r.cost),
                "gross_profit": float(r.gross_profit),
                "profit_margin_pct": float(r.profit_margin_pct),
                "units": r.units,
                "category": r.category,
                "region": r.region,
                "avg_unit_price": float(r.avg_unit_price or 0.0),
                "year": r.year,
                "month": r.month,
                "quarter": r.quarter,
                "day_of_week": r.day_of_week,
                "is_weekend": r.is_weekend,
                "month_sin": r.month_sin,
                "month_cos": r.month_cos,
                "revenue_lag_1": float(r.revenue_lag_1 or 0.0),
                "revenue_lag_7": float(r.revenue_lag_7 or 0.0),
                "revenue_rolling_avg_7": float(r.revenue_rolling_avg_7 or 0.0),
            })

        return pd.DataFrame(rows)

    @classmethod
    def merge_dataset_into_master(
        cls,
        db: Session,
        new_dataset_id: str,
        master_dataset_id: str = "sample_sales",
    ) -> Dict[str, Any]:
        """
        Merges new uploaded dataset records into master dataset in PostgreSQL,
        re-engineers lag features chronologically, and updates master boundaries.
        """
        # Ensure master dataset entity exists
        master_ds = db.query(Dataset).filter(Dataset.id == master_dataset_id).first()
        if master_ds is None:
            master_ds = Dataset(
                id=master_dataset_id,
                name="Master Merged Dataset",
                is_master=True,
            )
            db.add(master_ds)
            db.flush()

        # Fetch both datasets
        df_new = cls.get_dataset_dataframe(db, new_dataset_id)
        df_master = cls.get_dataset_dataframe(db, master_dataset_id)

        old_rows_count = len(df_master)
        new_rows_count = len(df_new)

        if df_new.empty:
            return {
                "previous_master_rows": old_rows_count,
                "new_uploaded_rows": 0,
                "actual_rows_added": 0,
                "total_trained_rows": old_rows_count,
            }

        # Combine and deduplicate
        if not df_master.empty:
            df_combined = pd.concat([df_master, df_new], ignore_index=True)
            subset_cols = [c for c in ["date", "revenue", "category", "region"] if c in df_combined.columns]
            df_combined = df_combined.drop_duplicates(subset=subset_cols, keep="last")
        else:
            df_combined = df_new.copy()

        # Re-sort chronologically and update lag features across the unified timeline
        df_combined = df_combined.sort_values("date").reset_index(drop=True)
        if "revenue" in df_combined.columns:
            df_combined["revenue_lag_1"] = df_combined["revenue"].shift(1).bfill()
            df_combined["revenue_lag_7"] = df_combined["revenue"].shift(7).bfill()
            df_combined["revenue_rolling_avg_7"] = (
                df_combined["revenue"].rolling(window=7, min_periods=1).mean()
            )

        # Clear existing master records in DB and re-insert the unified series
        db.query(BusinessRecord).filter(BusinessRecord.dataset_id == master_dataset_id).delete()
        db.flush()

        cls.bulk_insert_business_records(db, master_dataset_id, df_combined)

        total_rows = len(df_combined)
        added_rows = total_rows - old_rows_count

        return {
            "previous_master_rows": old_rows_count,
            "new_uploaded_rows": new_rows_count,
            "actual_rows_added": max(0, added_rows),
            "total_trained_rows": total_rows,
            "df_combined": df_combined,
        }

    @staticmethod
    def register_trained_model(
        db: Session,
        model_info: Dict[str, Any],
    ) -> ModelRegistry:
        """Registers a trained model in model_registry and manages active status."""
        model_name = model_info.get("model_name", "xgboost_revenue")
        # Deactivate previous active models for this name
        db.query(ModelRegistry).filter(
            ModelRegistry.model_name == model_name,
            ModelRegistry.is_active == True,
        ).update({"is_active": False})

        registry_entry = ModelRegistry(
            id=str(uuid.uuid4())[:8],
            model_name=model_name,
            version=model_info.get("version", f"v{int(datetime.now().timestamp())}"),
            dataset_id=model_info.get("dataset_id"),
            artifact_path=model_info.get("artifact_path", "backend/data/models/xgboost_revenue.pkl"),
            trained_rows=model_info.get("trained_rows", 0),
            min_date=model_info.get("min_date"),
            max_date=model_info.get("max_date"),
            training_time_seconds=model_info.get("training_time_seconds", 0.0),
            features_used=model_info.get("features_used", []),
            metrics=model_info.get("metrics", {}),
            is_active=True,
        )
        db.add(registry_entry)
        db.flush()
        return registry_entry

    @staticmethod
    def save_forecasts(
        db: Session,
        model_id: str,
        dataset_id: str,
        forecast_list: List[Dict[str, Any]],
        horizon_days: int = 30,
    ) -> int:
        """Replaces previous forecasts for this dataset with newly computed forecast points."""
        db.query(ForecastRecord).filter(
            ForecastRecord.dataset_id == dataset_id
        ).delete()

        records = []
        for f in forecast_list:
            d_val = datetime.strptime(f["date"], "%Y-%m-%d").date() if isinstance(f["date"], str) else f["date"]
            records.append(
                ForecastRecord(
                    model_id=model_id,
                    dataset_id=dataset_id,
                    forecast_date=d_val,
                    predicted_revenue=round(float(f["predicted_revenue"]), 2),
                    horizon_days=horizon_days,
                )
            )

        if records:
            db.bulk_save_objects(records)
        db.flush()
        return len(records)

    @staticmethod
    def get_latest_forecasts(db: Session, dataset_id: str) -> List[Dict[str, Any]]:
        """Pulls stored forward forecast points from the database."""
        forecasts = (
            db.query(ForecastRecord)
            .filter(ForecastRecord.dataset_id == dataset_id)
            .order_by(ForecastRecord.forecast_date.asc())
            .all()
        )
        return [
            {
                "date": f.forecast_date.strftime("%Y-%m-%d"),
                "predicted_revenue": float(f.predicted_revenue),
            }
            for f in forecasts
        ]

    @classmethod
    def delete_dataset(cls, db: Session, dataset_id: str) -> Dict[str, Any]:
        """Safely deletes an uploaded dataset or sample_sales and its associated business records.
        Protects unrelated datasets, cleans up forecasts, and marks active models as requiring retraining.
        """
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset:
            return {"found": False, "deleted_rows": 0}

        is_master = bool(dataset.is_master or dataset.id == "sample_sales")
        dataset_name = dataset.name or dataset.filename or dataset_id
        dataset_filename = dataset.filename or f"{dataset_id}.csv"

        # Count isolated business records before deletion
        row_count = db.query(BusinessRecord).filter(BusinessRecord.dataset_id == dataset_id).count()

        # Delete dependent forecast records first
        forecast_count = db.query(ForecastRecord).filter(ForecastRecord.dataset_id == dataset_id).delete()

        # Delete associated business records
        db.query(BusinessRecord).filter(BusinessRecord.dataset_id == dataset_id).delete()

        # Delete dataset entity
        db.delete(dataset)
        db.flush()

        # Mark active models that depend on this dataset as stale
        stale_models_count = cls.mark_active_models_stale(
            db,
            reason=f"Dataset '{dataset_filename}' ({dataset_id}) was deleted from the platform."
        )

        return {
            "found": True,
            "deleted_rows": row_count,
            "deleted_forecasts": forecast_count,
            "name": dataset_name,
            "filename": dataset_filename,
            "is_master": is_master,
            "stale_models_count": stale_models_count,
        }

    @staticmethod
    def mark_active_models_stale(db: Session, reason: str) -> int:
        """Marks active model registry entries as stale / requiring retrain."""
        active_models = db.query(ModelRegistry).filter(ModelRegistry.is_active == True).all()
        updated_count = 0
        for m in active_models:
            current_metrics = dict(m.metrics or {})
            current_metrics["is_stale"] = True
            current_metrics["stale_reason"] = reason
            current_metrics["stale_at"] = datetime.now().isoformat()
            m.metrics = current_metrics
            updated_count += 1
        db.flush()
        return updated_count
