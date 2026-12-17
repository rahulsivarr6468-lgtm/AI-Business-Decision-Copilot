"""API endpoints for Layer 7: AI Copilot (Gemini)."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
from pathlib import Path
import pandas as pd

from app.modules.copilot.agent import DecisionCopilotAgent
from app.modules.analytics.kpi_calculator import AnalyticsEngine
from app.modules.prediction.forecaster_xgboost import XGBoostForecaster
from app.core.config import settings

router = APIRouter()
_agent = DecisionCopilotAgent()
_forecaster = XGBoostForecaster()


class ChatRequest(BaseModel):
    query: str
    dataset_id: Optional[str] = "sample_sales"
    horizon_days: int = 30


def _build_context(dataset_id: str, horizon_days: int) -> Dict[str, Any]:
    """Builds the full business context for the copilot from PostgreSQL database repository."""
    try:
        df = AnalyticsEngine.load_dataset_df(dataset_id)
    except FileNotFoundError:
        return {}

    analytics = AnalyticsEngine.full_analytics_report(df)

    # Check for stored forecasts in database first, or generate if needed
    stored_forecasts = []
    try:
        from app.db.session import get_db_context
        from app.db.repository import DatabaseRepository
        with get_db_context() as db:
            stored_forecasts = DatabaseRepository.get_latest_forecasts(db, dataset_id)
    except Exception:
        pass

    if stored_forecasts:
        analytics["forecast"] = stored_forecasts
    else:
        try:
            loaded = _forecaster.load(settings.MODEL_ARTIFACTS_DIR)
            if not loaded:
                _forecaster.train(df)
                _forecaster.save(settings.MODEL_ARTIFACTS_DIR)
            forecast = _forecaster.forecast(df, horizon_days=horizon_days)
            analytics["forecast"] = forecast
        except Exception:
            analytics["forecast"] = []

    return analytics


@router.post("/chat")
async def copilot_chat(request: ChatRequest):
    """Ask the AI Copilot a business question. Returns a Gemini-grounded answer."""
    key = settings.GEMINI_API_KEY
    if not key or key == "YOUR_GEMINI_API_KEY_HERE":
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured. Please open .env and replace YOUR_GEMINI_API_KEY_HERE with your Google Gemini API key."
        )

    context = _build_context(request.dataset_id, request.horizon_days)
    result = _agent.chat(
        user_query=request.query,
        business_context=context if context else None,
    )
    return result


@router.post("/fast-query")
async def fast_copilot_query(request: ChatRequest):
    """Fast Mode: Instant, sub-millisecond local answer without calling external APIs."""
    from app.modules.copilot.fast_query import FastQueryEngine
    return FastQueryEngine.answer_query(
        query=request.query,
        dataset_id=request.dataset_id or "sample_sales",
    )


@router.get("/context/{dataset_id}")
async def get_business_context(dataset_id: str):
    """Returns the full business context that will be passed to the Copilot."""
    context = _build_context(dataset_id, horizon_days=30)
    if not context:
        raise HTTPException(status_code=404, detail="Dataset not found.")
    return context
