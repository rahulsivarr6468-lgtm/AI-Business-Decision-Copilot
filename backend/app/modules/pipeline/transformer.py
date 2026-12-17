"""Feature engineering, temporal decomposition, financial derivations, and ML encodings."""
from typing import Dict, Any, Tuple
import pandas as pd
import numpy as np


class DataTransformer:
    """Transforms cleaned business data into an analytical and ML-ready dataset."""

    @staticmethod
    def transform(
        df: pd.DataFrame,
        column_mapping: Dict[str, str],
        create_ml_features: bool = True,
    ) -> Tuple[pd.DataFrame, Dict[str, Any]]:
        """Applies canonical renaming, financial derivations, temporal decomposition, and lag features."""
        trans_df = df.copy()

        # 1. Rename columns to canonical names for standard downstream processing
        reverse_mapping = {raw: canonical for canonical, raw in column_mapping.items() if raw in trans_df.columns}
        trans_df = trans_df.rename(columns=reverse_mapping)

        # 2. Derive Core Financial KPIs
        if "revenue" in trans_df.columns and "cost" in trans_df.columns:
            trans_df["gross_profit"] = trans_df["revenue"] - trans_df["cost"]
            # Avoid division by zero
            trans_df["profit_margin_pct"] = np.where(
                trans_df["revenue"] > 0,
                (trans_df["gross_profit"] / trans_df["revenue"]) * 100,
                0.0
            )

        if "revenue" in trans_df.columns and "units" in trans_df.columns:
            trans_df["avg_unit_price"] = np.where(
                trans_df["units"] > 0,
                trans_df["revenue"] / trans_df["units"],
                0.0
            )

        # 3. Temporal Decomposition
        if "date" in trans_df.columns:
            dates = pd.to_datetime(trans_df["date"])
            trans_df["year"] = dates.dt.year
            trans_df["month"] = dates.dt.month
            trans_df["quarter"] = dates.dt.quarter
            trans_df["day_of_week"] = dates.dt.dayofweek
            trans_df["is_weekend"] = dates.dt.dayofweek.isin([5, 6]).astype(int)

            # Cyclical month encoding (helpful for seasonality in ML)
            trans_df["month_sin"] = np.sin(2 * np.pi * dates.dt.month / 12)
            trans_df["month_cos"] = np.cos(2 * np.pi * dates.dt.month / 12)

        # 4. Optional ML Features (Rolling averages & Lags for Forecasting)
        if create_ml_features and "revenue" in trans_df.columns and "date" in trans_df.columns:
            # Sort chronologically
            trans_df = trans_df.sort_values(by="date").reset_index(drop=True)
            trans_df["revenue_lag_1"] = trans_df["revenue"].shift(1).bfill()
            trans_df["revenue_lag_7"] = trans_df["revenue"].shift(7).bfill()
            trans_df["revenue_rolling_avg_7"] = (
                trans_df["revenue"].rolling(window=7, min_periods=1).mean()
            )

        engineered_features = [
            col for col in trans_df.columns if col not in df.columns and col not in column_mapping.values()
        ]

        transformation_summary = {
            "canonical_columns": [col for col in ["date", "revenue", "cost", "units", "category", "region"] if col in trans_df.columns],
            "engineered_features": engineered_features,
            "total_features": len(trans_df.columns),
        }

        return trans_df, transformation_summary
