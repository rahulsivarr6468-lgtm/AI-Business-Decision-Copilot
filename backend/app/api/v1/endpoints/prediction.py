"""API endpoints for Layer 5: Prediction & Forecasting."""
from fastapi import APIRouter, HTTPException, Body, Query
from pathlib import Path
from typing import Optional, Dict, Any, List
import pandas as pd
import numpy as np

from app.modules.prediction.forecaster_xgboost import XGBoostForecaster
from app.core.config import settings
from app.modules.analytics.kpi_calculator import AnalyticsEngine

router = APIRouter()
_forecaster = XGBoostForecaster()


def _load_df(dataset_id: str) -> pd.DataFrame:
    """Load dataframe with priority on disk raw/processed files where product-level granularity is preserved."""
    from app.core.config import settings

    # 1. Raw file on disk
    raw_path = Path(settings.DATA_RAW_DIR) / f"{dataset_id}_raw.csv"
    if raw_path.exists():
        try:
            df = pd.read_csv(raw_path)
            if "order_date" in df.columns and "date" not in df.columns:
                df["date"] = pd.to_datetime(df["order_date"], errors="coerce")
            elif "date" in df.columns:
                df["date"] = pd.to_datetime(df["date"], errors="coerce")
            return df
        except Exception:
            pass

    # 2. Processed file on disk
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
    if proc_path.exists():
        try:
            df = pd.read_csv(proc_path)
            if "date" in df.columns:
                df["date"] = pd.to_datetime(df["date"], errors="coerce")
            return df
        except Exception:
            pass

    # 3. Fallback to AnalyticsEngine / Database
    try:
        return AnalyticsEngine.load_dataset_df(dataset_id)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail=f"Dataset '{dataset_id}' not found.")


def _get_prod_column(df: pd.DataFrame) -> Optional[str]:
    """Helper to detect product or category column."""
    for candidate in ["product", "product_name", "category", "product_category"]:
        if candidate in df.columns:
            return candidate
    return None


def _get_qty_column(df: pd.DataFrame) -> Optional[str]:
    """Helper to detect quantity or units column."""
    for candidate in ["quantity_sold", "units", "units_sold", "quantity"]:
        if candidate in df.columns:
            return candidate
    return None


def _get_rev_column(df: pd.DataFrame) -> Optional[str]:
    """Helper to detect sales or revenue column."""
    for candidate in ["revenue", "sales_amount", "sales", "total_sales"]:
        if candidate in df.columns:
            return candidate
    return None


def _get_profit_column(df: pd.DataFrame) -> Optional[str]:
    """Helper to detect profit or gross_profit column."""
    for candidate in ["profit", "gross_profit"]:
        if candidate in df.columns:
            return candidate
    return None


@router.post("/train/{dataset_id}")
async def train_forecast_model(dataset_id: str):
    """Trains the XGBoost revenue forecasting model on the specified processed dataset."""
    df = _load_df(dataset_id)
    result = _forecaster.train(df)
    _forecaster.save(settings.MODEL_ARTIFACTS_DIR)

    # Register in database model_registry
    try:
        from app.db.session import get_db_context
        from app.db.repository import DatabaseRepository
        with get_db_context() as db:
            min_d = df["date"].min().date() if not df["date"].empty else None
            max_d = df["date"].max().date() if not df["date"].empty else None
            reg = DatabaseRepository.register_trained_model(
                db=db,
                model_info={
                    "model_name": "xgboost_revenue",
                    "version": "v1.0",
                    "dataset_id": dataset_id,
                    "artifact_path": str(Path(settings.MODEL_ARTIFACTS_DIR) / "xgboost_revenue.pkl"),
                    "trained_rows": len(df),
                    "min_date": min_d,
                    "max_date": max_d,
                    "features_used": result.get("features_used", []),
                }
            )
            result["model_id"] = reg.id
    except Exception:
        pass

    return {"status": "trained", "dataset_id": dataset_id, **result}


@router.get("/product-analytics/{dataset_id}")
async def get_product_analytics(dataset_id: str):
    """Returns historical product sales analysis including units, revenue, profit, margin, inventory, and trend."""
    df = _load_df(dataset_id)
    if df.empty:
        return {"products": [], "overall": {}}

    prod_col = _get_prod_column(df)
    if not prod_col:
        return {"products": [], "overall": {}}

    df_work = df.copy()
    df_work[prod_col] = df_work[prod_col].fillna("Unknown").astype(str)

    qty_col = _get_qty_column(df_work)
    rev_col = _get_rev_column(df_work)
    profit_col = _get_profit_column(df_work)
    cost_col = None
    for c in ["cost", "cogs", "total_cost"]:
        if c in df_work.columns:
            cost_col = c
            break

    # If profit is missing, derive it from rev - cost
    if not profit_col and rev_col and cost_col:
        df_work["_computed_profit"] = df_work[rev_col] - df_work[cost_col]
        profit_col = "_computed_profit"

    # Aggregations
    agg_kwargs = {}
    if qty_col:
        agg_kwargs["units"] = (qty_col, "sum")
    else:
        agg_kwargs["units"] = (rev_col if rev_col else prod_col, "count")

    if rev_col:
        agg_kwargs["revenue"] = (rev_col, "sum")
    else:
        agg_kwargs["revenue"] = (qty_col if qty_col else prod_col, "count")

    if profit_col:
        agg_kwargs["profit"] = (profit_col, "sum")
    else:
        agg_kwargs["profit"] = ("revenue", "sum")

    if cost_col:
        agg_kwargs["cost"] = (cost_col, "sum")

    agg = df_work.groupby(prod_col).agg(**agg_kwargs).reset_index()
    agg.rename(columns={prod_col: "product"}, inplace=True)

    agg["units"] = agg["units"].round(0).astype(int)
    agg["revenue"] = agg["revenue"].round(2)
    agg["profit"] = agg["profit"].round(2)
    if "cost" in agg.columns:
        agg["cost"] = agg["cost"].round(2)
    else:
        agg["cost"] = (agg["revenue"] - agg["profit"]).round(2)

    total_revenue = float(agg["revenue"].sum())
    total_profit = float(agg["profit"].sum())
    total_units = int(agg["units"].sum())

    agg["margin_pct"] = agg.apply(
        lambda r: round((r["profit"] / r["revenue"] * 100), 1) if r["revenue"] > 0 else 0.0,
        axis=1
    )
    agg["revenue_share_pct"] = agg.apply(
        lambda r: round((r["revenue"] / total_revenue * 100), 1) if total_revenue > 0 else 0.0,
        axis=1
    )

    # Check for inventory
    inv_col = None
    for c in ["inventory_level", "inventory", "stock"]:
        if c in df_work.columns:
            inv_col = c
            break

    date_col = None
    for c in ["date", "order_date"]:
        if c in df_work.columns:
            date_col = c
            break

    if inv_col:
        if date_col:
            inv_agg = (
                df_work.sort_values(date_col)
                .groupby(prod_col)
                .agg(inventory=(inv_col, "last"))
                .reset_index()
                .rename(columns={prod_col: "product"})
            )
        else:
            inv_agg = (
                df_work.groupby(prod_col)
                .agg(inventory=(inv_col, "last"))
                .reset_index()
                .rename(columns={prod_col: "product"})
            )
        agg = agg.merge(inv_agg, on="product", how="left")
    else:
        agg["inventory"] = None

    # Sort products by revenue descending
    products_list = agg.sort_values("revenue", ascending=False).to_dict(orient="records")

    # Overall summary
    overall_margin = round((total_profit / total_revenue * 100), 1) if total_revenue > 0 else 0.0
    overall = {
        "total_revenue": total_revenue,
        "total_profit": total_profit,
        "total_units": total_units,
        "profit_margin_pct": overall_margin,
        "product_count": len(products_list),
    }

    return {
        "dataset_id": dataset_id,
        "product_column": prod_col,
        "products": products_list,
        "overall": overall,
    }


@router.post("/forecast/{dataset_id}")
async def generate_forecast(
    dataset_id: str,
    horizon_days: int = 30,
    product: Optional[str] = Query(None),
):
    """Generates a revenue & product sales forecast for the next N days (7, 14, 30, 60, or 90)."""
    df = _load_df(dataset_id)
    prod_col = _get_prod_column(df)
    qty_col = _get_qty_column(df)
    rev_col = _get_rev_column(df)

    is_filtered_product = bool(product and product.lower() != "all" and prod_col and prod_col in df.columns)
    product_df = df.copy()

    if is_filtered_product:
        product_df = df[df[prod_col].astype(str) == product].copy()
        if len(product_df) < 5:
            # If not enough records for single product, use overall dataset
            product_df = df.copy()
            is_filtered_product = False

    # Auto train if model not loaded or if forecasting filtered product
    forecaster = XGBoostForecaster()
    try:
        forecaster.train(product_df)
    except Exception:
        # Fallback to general forecaster
        loaded = _forecaster.load(settings.MODEL_ARTIFACTS_DIR)
        if not loaded:
            _forecaster.train(df)
            _forecaster.save(settings.MODEL_ARTIFACTS_DIR)
        forecaster = _forecaster

    forecast_raw = forecaster.forecast(product_df, horizon_days=horizon_days)

    # Calculate daily average & confidence interval (±10% to ±15%)
    total_projected = sum(f.get("predicted_revenue", 0.0) for f in forecast_raw)
    daily_avg = total_projected / horizon_days if horizon_days > 0 else 0.0

    # Calculate average unit price to project units
    avg_price = 100.0
    if rev_col and qty_col and rev_col in product_df.columns and qty_col in product_df.columns:
        tot_rev = product_df[rev_col].sum()
        tot_qty = product_df[qty_col].sum()
        if tot_qty > 0 and tot_rev > 0:
            avg_price = tot_rev / tot_qty

    enriched_forecast = []
    for f in forecast_raw:
        rev = f.get("predicted_revenue", 0.0)
        units = round(rev / avg_price) if avg_price > 0 else 0
        err = 0.12 # 12% standard error margin for confidence band
        enriched_forecast.append({
            "date": f["date"],
            "predicted_revenue": round(rev, 2),
            "predicted_units": units,
            "confidence_lower": round(max(0.0, rev * (1.0 - err)), 2),
            "confidence_upper": round(rev * (1.0 + err), 2),
        })

    total_projected_units = sum(f["predicted_units"] for f in enriched_forecast)

    # Compute product breakdown projections over horizon
    product_breakdown = []
    if prod_col and prod_col in df.columns:
        agg = df.groupby(prod_col).agg(
            rev=(rev_col if rev_col else prod_col, "sum" if rev_col else "count"),
            qty=(qty_col if qty_col else prod_col, "sum" if qty_col else "count"),
        ).reset_index()
        all_rev = agg["rev"].sum()
        for _, r in agg.iterrows():
            share = (r["rev"] / all_rev) if all_rev > 0 else 0.0
            p_proj_rev = round(total_projected * share, 2)
            p_avg_price = (r["rev"] / r["qty"]) if r["qty"] > 0 else avg_price
            p_proj_units = round(p_proj_rev / p_avg_price) if p_avg_price > 0 else 0
            product_breakdown.append({
                "product": str(r[prod_col]),
                "revenue_share_pct": round(share * 100, 1),
                "projected_revenue": p_proj_rev,
                "projected_units": p_proj_units,
            })
        product_breakdown.sort(key=lambda x: x["projected_revenue"], reverse=True)

    # Retrieve last trained model info from DB if possible
    model_version = "v1.0 (XGBoost Regressor)"
    last_trained = None
    try:
        from app.db.session import get_db_context
        from app.db.models import ModelRegistry
        with get_db_context() as db:
            active = db.query(ModelRegistry).filter(ModelRegistry.is_active == True).first()
            if active:
                model_version = f"{active.version} ({active.model_name})"
                last_trained = active.created_at.isoformat() if active.created_at else None
    except Exception:
        pass

    return {
        "dataset_id": dataset_id,
        "selected_product": product if is_filtered_product else "All Products Consolidated",
        "horizon_days": horizon_days,
        "total_projected_revenue": round(total_projected, 2),
        "total_projected_units": total_projected_units,
        "daily_average_revenue": round(daily_avg, 2),
        "model_version": model_version,
        "last_trained": last_trained,
        "forecast": enriched_forecast,
        "product_breakdown": product_breakdown,
    }
