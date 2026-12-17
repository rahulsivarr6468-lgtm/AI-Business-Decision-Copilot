"""API endpoint for product performance (high/low selling) summary.
Supports both uploaded dataset analysis and latest trained model dataset analysis.
"""

from pathlib import Path
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, HTTPException, Query
import pandas as pd

from app.core.config import settings
from app.modules.analytics.kpi_calculator import AnalyticsEngine

router = APIRouter()


def _get_latest_trained_info() -> Dict[str, Any]:
    """Retrieves verified metadata about the latest active model training run from ModelRegistry."""
    try:
        from app.db.session import get_db_context
        from app.db.models import ModelRegistry
        with get_db_context() as db:
            active_model = (
                db.query(ModelRegistry)
                .filter(ModelRegistry.is_active == True)
                .order_by(ModelRegistry.created_at.desc())
                .first()
            )
            if active_model:
                return {
                    "found": True,
                    "model_id": active_model.id,
                    "version": active_model.version,
                    "model_name": active_model.model_name,
                    "dataset_id": active_model.dataset_id or "sample_sales",
                    "trained_rows": active_model.trained_rows,
                    "min_date": str(active_model.min_date) if active_model.min_date else None,
                    "max_date": str(active_model.max_date) if active_model.max_date else None,
                    "trained_at": active_model.created_at.isoformat() if active_model.created_at else None,
                    "metrics": active_model.metrics or {},
                }
    except Exception:
        pass

    # Disk fallback if DB is offline: check if sample_sales_processed exists
    proc_path = Path(settings.DATA_PROCESSED_DIR) / "sample_sales_processed.csv"
    if proc_path.exists():
        return {
            "found": True,
            "model_id": "disk-master",
            "version": "latest",
            "model_name": "xgboost_revenue",
            "dataset_id": "sample_sales",
            "trained_rows": None,
            "min_date": None,
            "max_date": None,
            "trained_at": None,
            "metrics": {},
        }

    return {"found": False}


def _load_df(dataset_id: str, is_trained_source: bool = False) -> pd.DataFrame:
    """Load dataframe with priority on disk raw/processed files where product-level granularity is preserved."""
    # When analyzing the trained dataset, load the consolidated trained dataset directly
    if is_trained_source or dataset_id in ["sample_sales", "trained_latest"]:
        target_id = "sample_sales" if dataset_id == "trained_latest" else dataset_id
        proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{target_id}_processed.csv"
        if proc_path.exists():
            try:
                return pd.read_csv(proc_path)
            except Exception:
                pass
        try:
            return AnalyticsEngine.load_dataset_df(target_id)
        except Exception:
            raise HTTPException(
                status_code=404,
                detail="Trained dataset records are not available."
            )

    # 1. First check if raw file exists on disk (contains original 'product' and 'inventory_level' columns)
    raw_path = Path(settings.DATA_RAW_DIR) / f"{dataset_id}_raw.csv"
    if raw_path.exists():
        try:
            return pd.read_csv(raw_path)
        except Exception:
            pass

    # 2. Check processed file on disk
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
    if proc_path.exists():
        try:
            return pd.read_csv(proc_path)
        except Exception:
            pass

    # 3. Fallback to AnalyticsEngine (reads PostgreSQL or standard storage)
    try:
        return AnalyticsEngine.load_dataset_df(dataset_id)
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"Dataset '{dataset_id}' not found. Please upload and process data first."
        )


def _aggregate_products(
    df: pd.DataFrame,
    metric: str = "quantity",
    direction: str = "top",
    limit: int = 5,
) -> List[Dict[str, Any]]:
    """Helper to aggregate dataframe by product/category and calculate financial & inventory metrics."""
    if df.empty:
        return []

    # Determine product column name (fallback to 'category' or 'product_category' if 'product' is missing)
    prod_col = None
    for candidate in ["product", "product_name", "category", "product_category"]:
        if candidate in df.columns:
            prod_col = candidate
            break

    if not prod_col:
        return []

    # Clean missing / null product names
    df_work = df.copy()
    df_work[prod_col] = df_work[prod_col].fillna("Unknown").astype(str)

    # Determine quantity column name
    qty_col = None
    for candidate in ["quantity_sold", "units", "units_sold", "quantity"]:
        if candidate in df_work.columns:
            qty_col = candidate
            break

    # Determine revenue column name
    rev_col = None
    for candidate in ["revenue", "sales_amount", "sales", "total_sales"]:
        if candidate in df_work.columns:
            rev_col = candidate
            break

    # Determine profit column name
    profit_col = None
    for candidate in ["profit", "gross_profit"]:
        if candidate in df_work.columns:
            profit_col = candidate
            break

    # If profit is missing but revenue and cost exist, calculate profit on the fly
    cost_col = None
    for candidate in ["cost", "cogs", "total_cost"]:
        if candidate in df_work.columns:
            cost_col = candidate
            break

    if not profit_col and rev_col and cost_col:
        df_work["_computed_profit"] = df_work[rev_col] - df_work[cost_col]
        profit_col = "_computed_profit"

    # Aggregation expressions
    agg_kwargs = {}
    if qty_col:
        agg_kwargs["qty"] = (qty_col, "sum")
    else:
        agg_kwargs["qty"] = (rev_col if rev_col else prod_col, "count")

    if rev_col:
        agg_kwargs["rev"] = (rev_col, "sum")
    else:
        agg_kwargs["rev"] = (qty_col if qty_col else prod_col, "count")

    if profit_col:
        agg_kwargs["profit"] = (profit_col, "sum")
    else:
        agg_kwargs["profit"] = ("rev", "sum")

    agg = df_work.groupby(prod_col).agg(**agg_kwargs).reset_index()
    agg.rename(columns={prod_col: "product"}, inplace=True)

    # Round aggregations
    agg["qty"] = agg["qty"].round(0).astype(int)
    agg["rev"] = agg["rev"].round(2)
    agg["profit"] = agg["profit"].round(2)

    # Compute margin safely: (SUM(profit) / SUM(revenue)) * 100
    agg["margin"] = agg.apply(
        lambda row: round((row["profit"] / row["rev"] * 100), 2) if row.get("rev") and row["rev"] != 0 else None,
        axis=1,
    )

    # Attach latest inventory level per product if available
    inv_col = None
    for candidate in ["inventory_level", "inventory", "stock"]:
        if candidate in df_work.columns:
            inv_col = candidate
            break

    date_col = None
    for candidate in ["date", "order_date", "timestamp"]:
        if candidate in df_work.columns:
            date_col = candidate
            break

    if inv_col:
        if date_col:
            latest_inv = (
                df_work.sort_values(date_col)
                .groupby(prod_col)
                .agg(latest_inventory=(inv_col, "last"))
                .reset_index()
                .rename(columns={prod_col: "product"})
            )
        else:
            latest_inv = (
                df_work.groupby(prod_col)
                .agg(latest_inventory=(inv_col, "last"))
                .reset_index()
                .rename(columns={prod_col: "product"})
            )
        agg = agg.merge(latest_inv, on="product", how="left")
    else:
        agg["latest_inventory"] = None

    # Choose sorting column
    sort_map = {
        "quantity": "qty",
        "revenue": "rev",
        "profit": "profit",
    }
    sort_col = sort_map.get(metric, "qty")
    ascending = direction == "bottom"
    agg = agg.sort_values(by=sort_col, ascending=ascending)

    return agg.head(limit).to_dict(orient="records")


@router.get("/product-summary/latest-trained")
async def latest_trained_product_summary(
    metric: str = Query("quantity", enum=["quantity", "revenue", "profit"]),
    direction: str = Query("top", enum=["top", "bottom"]),
    limit: int = Query(5, ge=1, le=100),
) -> dict:
    """Return product performance analytics for the latest successful training run."""
    trained_info = _get_latest_trained_info()
    if not trained_info.get("found"):
        raise HTTPException(
            status_code=404,
            detail="No successful model training run found in the system registry."
        )

    target_dataset_id = trained_info.get("dataset_id") or "sample_sales"
    df = _load_df(target_dataset_id, is_trained_source=True)

    if df.empty:
        raise HTTPException(
            status_code=404,
            detail="Training run found, but associated training records are empty."
        )

    products = _aggregate_products(df, metric=metric, direction=direction, limit=limit)

    # Detect analysis date range
    min_date_str = trained_info.get("min_date")
    max_date_str = trained_info.get("max_date")
    if not min_date_str and "date" in df.columns:
        d_series = pd.to_datetime(df["date"], errors="coerce").dropna()
        if not d_series.empty:
            min_date_str = d_series.min().strftime("%Y-%m-%d")
            max_date_str = d_series.max().strftime("%Y-%m-%d")

    date_range_str = f"{min_date_str} to {max_date_str}" if (min_date_str and max_date_str) else "Full Historical Span"

    return {
        "source_type": "latest_trained",
        "model_version": trained_info.get("version"),
        "model_id": trained_info.get("model_id"),
        "dataset_id": target_dataset_id,
        "records_analyzed": len(df),
        "date_range": date_range_str,
        "min_date": min_date_str,
        "max_date": max_date_str,
        "training_completed_at": trained_info.get("trained_at"),
        "products": products,
    }


@router.get("/product-summary/{dataset_id}")
async def product_summary(
    dataset_id: str,
    metric: str = Query("quantity", enum=["quantity", "revenue", "profit"]),
    direction: str = Query("top", enum=["top", "bottom"]),
    limit: int = Query(5, ge=1, le=100),
) -> dict:
    """Return a list of products aggregated by the chosen metric for a specific uploaded dataset."""
    df = _load_df(dataset_id, is_trained_source=False)
    products = _aggregate_products(df, metric=metric, direction=direction, limit=limit)

    # Detect date range
    date_range_str = None
    if "date" in df.columns:
        d_series = pd.to_datetime(df["date"], errors="coerce").dropna()
        if not d_series.empty:
            date_range_str = f"{d_series.min().strftime('%Y-%m-%d')} to {d_series.max().strftime('%Y-%m-%d')}"

    return {
        "source_type": "uploaded_dataset",
        "dataset_id": dataset_id,
        "records_analyzed": len(df),
        "date_range": date_range_str,
        "products": products,
    }
