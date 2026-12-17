"""API endpoints for Layer 3: Analytics Engine."""
from fastapi import APIRouter, HTTPException
from pathlib import Path
import pandas as pd

from app.modules.analytics.kpi_calculator import AnalyticsEngine
from app.core.config import settings

router = APIRouter()


def _load_df(dataset_id: str) -> pd.DataFrame:
    try:
        return AnalyticsEngine.load_dataset_df(dataset_id)
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"Dataset '{dataset_id}' not found. Please upload and process data first."
        )


@router.get("/summary/{dataset_id}")
async def get_analytics_summary(dataset_id: str):
    """Returns full analytics report: KPIs, monthly trend, category & region breakdown."""
    df = _load_df(dataset_id)
    return AnalyticsEngine.full_analytics_report(df)


@router.get("/kpis/{dataset_id}")
async def get_kpis(dataset_id: str):
    """Returns top-level business KPI summary."""
    df = _load_df(dataset_id)
    return AnalyticsEngine.compute_summary(df)


@router.get("/trend/{dataset_id}")
async def get_monthly_trend(dataset_id: str):
    """Returns month-over-month revenue and profit trend."""
    df = _load_df(dataset_id)
    return AnalyticsEngine.compute_monthly_trend(df)


@router.get("/categories/{dataset_id}")
async def get_category_breakdown(dataset_id: str):
    """Returns revenue and profit breakdown by product category."""
    df = _load_df(dataset_id)
    return AnalyticsEngine.compute_category_breakdown(df)


@router.get("/regions/{dataset_id}")
async def get_region_breakdown(dataset_id: str):
    """Returns revenue and profit breakdown by region."""
    df = _load_df(dataset_id)
    return AnalyticsEngine.compute_region_breakdown(df)
