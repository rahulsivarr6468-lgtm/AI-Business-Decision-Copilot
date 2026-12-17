"""Unified API Endpoints for the 5-Stage Business Decision Flow."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
from typing import Optional, Dict, Any, List
import pandas as pd

from app.modules.analytics.kpi_calculator import AnalyticsEngine
from app.modules.prediction.forecaster_xgboost import XGBoostForecaster
from app.modules.explainability.shap_explainer import ShapExplainer
from app.modules.decision.what_if_simulator import WhatIfSimulator
from app.modules.decision.recommender import DecisionRecommender
from app.core.config import settings

router = APIRouter()
_forecaster = XGBoostForecaster()
_explainer = ShapExplainer(settings.MODEL_ARTIFACTS_DIR)


class SimulationRequest(BaseModel):
    expense_change_pct: float = 0.0
    price_change_pct: float = 0.0
    volume_change_pct: float = 0.0


def _load_df(dataset_id: str) -> pd.DataFrame:
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
    if not proc_path.exists():
        raise HTTPException(status_code=404, detail=f"Dataset '{dataset_id}' not found. Please upload data first.")
    return pd.read_csv(proc_path, parse_dates=["date"] if "date" in pd.read_csv(proc_path, nrows=0).columns else [])


@router.get("/story/{dataset_id}")
async def get_full_decision_story(dataset_id: str):
    """
    Returns the comprehensive 5-Stage Decision Intelligence Story:
    1. WHAT happened?
    2. WHY did it happen? (SHAP)
    3. WHAT will happen? (Forecasting)
    4. WHAT IF something changes? (Simulation)
    5. WHAT should the business consider doing? (Recommendations)
    """
    df = _load_df(dataset_id)

    # 1. WHAT happened? (Analytics)
    analytics_report = AnalyticsEngine.full_analytics_report(df)
    summary = analytics_report["summary"]
    trend = analytics_report["monthly_trend"]
    latest_trend = trend[-1] if len(trend) > 0 else {}
    mom_growth = latest_trend.get("mom_growth_pct", 0.0)

    # 2. WHY did it happen? (SHAP explainability)
    # Ensure model is trained
    loaded = _forecaster.load(settings.MODEL_ARTIFACTS_DIR)
    if not loaded:
        _forecaster.train(df)
        _forecaster.save(settings.MODEL_ARTIFACTS_DIR)

    why_analysis = _explainer.explain_drivers(df)

    # 3. WHAT will happen? (Forecasting)
    forecast_results = _forecaster.forecast(df, horizon_days=30)
    total_projected_30d = round(sum(f["predicted_revenue"] for f in forecast_results), 2)

    # 4. WHAT IF? (Baseline scenario: e.g. +10% expenses)
    default_scenario = WhatIfSimulator.simulate_scenario(
        baseline_summary=summary,
        expense_change_pct=10.0,
        price_change_pct=0.0,
        volume_change_pct=0.0,
    )

    # 5. WHAT should we do? (Prescriptive recommendations)
    recommendations = DecisionRecommender.generate_recommendations(
        analytics_summary=summary,
        category_breakdown=analytics_report["category_breakdown"],
        region_breakdown=analytics_report["region_breakdown"],
        drivers=why_analysis.get("top_drivers", []),
    )

    return {
        "dataset_id": dataset_id,
        "step_1_what_happened": {
            "title": "1. WHAT Happened?",
            "summary": summary,
            "mom_growth_pct": mom_growth,
            "recent_month_revenue": latest_trend.get("revenue", 0.0),
            "headline": (
                f"Revenue reached ₹{summary.get('total_revenue', 0):,.0f} with a {summary.get('profit_margin_pct', 0)}% margin. "
                f"Recent month-over-month growth trend was {mom_growth:+.1f}%."
            ),
            "monthly_trend": trend,
            "category_breakdown": analytics_report["category_breakdown"],
            "region_breakdown": analytics_report["region_breakdown"],
        },
        "step_2_why_did_it_happen": {
            "title": "2. WHY Did It Happen?",
            "headline": why_analysis.get("executive_summary"),
            "top_drivers": why_analysis.get("top_drivers", []),
            "segment_insights": why_analysis.get("segment_insights", []),
        },
        "step_3_what_will_happen": {
            "title": "3. WHAT Will Happen?",
            "horizon_days": 30,
            "total_projected_revenue": total_projected_30d,
            "headline": f"Revenue is projected to reach ₹{total_projected_30d:,.0f} over the next 30 days.",
            "forecast_sample": forecast_results,
        },
        "step_4_what_if": {
            "title": "4. WHAT IF Something Changes?",
            "sample_scenario": default_scenario,
            "prompt": "What happens if expenses increase 10% or prices adjust 5%?",
        },
        "step_5_what_should_we_do": {
            "title": "5. WHAT Should the Business Consider Doing?",
            "headline": "Targeted, risk-assessed strategic interventions to safeguard margins and drive velocity.",
            "recommendations": recommendations,
        },
    }


@router.post("/simulate/{dataset_id}")
async def simulate_custom_scenario(dataset_id: str, request: SimulationRequest):
    """Executes a custom scenario simulation with user-provided parameters."""
    df = _load_df(dataset_id)
    summary = AnalyticsEngine.compute_summary(df)
    result = WhatIfSimulator.simulate_scenario(
        baseline_summary=summary,
        expense_change_pct=request.expense_change_pct,
        price_change_pct=request.price_change_pct,
        volume_change_pct=request.volume_change_pct,
    )
    return result
