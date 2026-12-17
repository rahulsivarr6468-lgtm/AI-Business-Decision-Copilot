"""API endpoints for Layer 8: Decision Engine & Ranking."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
import pandas as pd

from app.modules.analytics.kpi_calculator import AnalyticsEngine
from app.modules.decision.what_if_simulator import WhatIfSimulator
from app.modules.decision.recommender import DecisionRecommender
from app.core.config import settings

router = APIRouter()


class ScenarioRequest(BaseModel):
    expense_change_pct: float = 0.0
    price_change_pct: float = 0.0
    volume_change_pct: float = 0.0


def _load_df(dataset_id: str) -> pd.DataFrame:
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
    if not proc_path.exists():
        raise HTTPException(status_code=404, detail=f"Dataset '{dataset_id}' not found.")
    return pd.read_csv(proc_path, parse_dates=["date"] if "date" in pd.read_csv(proc_path, nrows=0).columns else [])


@router.get("/recommendations/{dataset_id}")
async def get_action_recommendations(dataset_id: str):
    """Produces prioritized, risk-weighted recommendations for the business."""
    df = _load_df(dataset_id)
    report = AnalyticsEngine.full_analytics_report(df)
    return DecisionRecommender.generate_recommendations(
        analytics_summary=report["summary"],
        category_breakdown=report["category_breakdown"],
        region_breakdown=report["region_breakdown"],
    )


@router.post("/simulate/{dataset_id}")
async def simulate_scenario(dataset_id: str, request: ScenarioRequest):
    """Simulates business levers (expenses, price, volume) and returns projected delta."""
    df = _load_df(dataset_id)
    summary = AnalyticsEngine.compute_summary(df)
    return WhatIfSimulator.simulate_scenario(
        baseline_summary=summary,
        expense_change_pct=request.expense_change_pct,
        price_change_pct=request.price_change_pct,
        volume_change_pct=request.volume_change_pct,
    )
