"""Layer 3: Full Analytics Engine — KPI computation, growth, and segmentation."""
from pathlib import Path
from typing import Dict, Any, Optional
import pandas as pd
import numpy as np
import json


class AnalyticsEngine:
    """Computes all business KPIs, trends, and segment breakdowns from a processed dataset."""

    @staticmethod
    def load_dataset_df(dataset_id: str) -> pd.DataFrame:
        """Loads dataset dataframe from PostgreSQL database repository with CSV fallback."""
        try:
            from app.db.session import get_db_context
            from app.db.repository import DatabaseRepository
            with get_db_context() as db:
                df = DatabaseRepository.get_dataset_dataframe(db, dataset_id)
                if not df.empty:
                    return df
        except Exception:
            pass

        # Fallback to disk CSV if DB offline or empty
        from app.core.config import settings
        proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
        if proc_path.exists():
            return pd.read_csv(proc_path, parse_dates=["date"] if "date" in pd.read_csv(proc_path, nrows=0).columns else [])

        raise FileNotFoundError(f"Dataset '{dataset_id}' not found in database or disk storage.")

    @staticmethod
    def load_processed(dataset_id: str, processed_dir: Optional[str] = None) -> pd.DataFrame:
        """Loads dataset dataframe with backward compatibility."""
        try:
            return AnalyticsEngine.load_dataset_df(dataset_id)
        except FileNotFoundError:
            if processed_dir:
                path = Path(processed_dir) / f"{dataset_id}_processed.csv"
                if path.exists():
                    return pd.read_csv(path, parse_dates=["date"] if "date" in pd.read_csv(path, nrows=0).columns else [])
            raise

    @staticmethod
    def compute_summary(df: pd.DataFrame) -> Dict[str, Any]:
        """Top-level executive KPI summary."""
        total_revenue = float(df["revenue"].sum()) if "revenue" in df.columns else 0.0
        total_cost = float(df["cost"].sum()) if "cost" in df.columns else 0.0
        gross_profit = float(df["gross_profit"].sum()) if "gross_profit" in df.columns else total_revenue - total_cost
        profit_margin = round((gross_profit / total_revenue * 100), 2) if total_revenue > 0 else 0.0
        total_units = int(df["units"].sum()) if "units" in df.columns else 0

        return {
            "total_revenue": round(total_revenue, 2),
            "total_cost": round(total_cost, 2),
            "gross_profit": round(gross_profit, 2),
            "profit_margin_pct": profit_margin,
            "total_units_sold": total_units,
            "total_transactions": len(df),
        }

    @staticmethod
    def compute_monthly_trend(df: pd.DataFrame) -> list[Dict[str, Any]]:
        """Month-over-month revenue and profit trend."""
        if "date" not in df.columns or "revenue" not in df.columns:
            return []

        df = df.copy()
        df["date"] = pd.to_datetime(df["date"])
        df["period"] = df["date"].dt.to_period("M")
        monthly = (
            df.groupby("period")
            .agg(revenue=("revenue", "sum"), profit=("gross_profit", "sum") if "gross_profit" in df.columns else ("revenue", "sum"))
            .reset_index()
        )
        monthly["period"] = monthly["period"].astype(str)

        # Compute month-over-month growth %
        monthly["mom_growth_pct"] = monthly["revenue"].pct_change().fillna(0).mul(100).round(2)

        return monthly.to_dict(orient="records")

    @staticmethod
    def compute_category_breakdown(df: pd.DataFrame) -> list[Dict[str, Any]]:
        """Revenue and profit breakdown by product category."""
        if "category" not in df.columns or "revenue" not in df.columns:
            return []
        agg_cols = {"revenue": "sum"}
        if "gross_profit" in df.columns:
            agg_cols["gross_profit"] = "sum"
        if "units" in df.columns:
            agg_cols["units"] = "sum"

        cat = df.groupby("category").agg(agg_cols).reset_index()
        cat["revenue_share_pct"] = (cat["revenue"] / cat["revenue"].sum() * 100).round(2)
        cat = cat.sort_values("revenue", ascending=False)
        return cat.round(2).to_dict(orient="records")

    @staticmethod
    def compute_region_breakdown(df: pd.DataFrame) -> list[Dict[str, Any]]:
        """Revenue and profit breakdown by region."""
        if "region" not in df.columns or "revenue" not in df.columns:
            return []
        agg_cols = {"revenue": "sum"}
        if "gross_profit" in df.columns:
            agg_cols["gross_profit"] = "sum"

        reg = df.groupby("region").agg(agg_cols).reset_index()
        reg["revenue_share_pct"] = (reg["revenue"] / reg["revenue"].sum() * 100).round(2)
        reg = reg.sort_values("revenue", ascending=False)
        return reg.round(2).to_dict(orient="records")

    @classmethod
    def full_analytics_report(cls, df: pd.DataFrame) -> Dict[str, Any]:
        """Complete analytics package for the dashboard."""
        return {
            "summary": cls.compute_summary(df),
            "monthly_trend": cls.compute_monthly_trend(df),
            "category_breakdown": cls.compute_category_breakdown(df),
            "region_breakdown": cls.compute_region_breakdown(df),
        }
