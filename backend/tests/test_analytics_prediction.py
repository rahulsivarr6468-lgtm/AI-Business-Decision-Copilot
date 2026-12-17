"""Tests for Layer 3 (Analytics Engine) and Layer 5 (XGBoost Prediction)."""
import pytest
import pandas as pd
from pathlib import Path

from app.modules.analytics.kpi_calculator import AnalyticsEngine
from app.modules.prediction.forecaster_xgboost import XGBoostForecaster


@pytest.fixture
def sample_processed_data():
    """Generates a sample DataFrame mimicking a processed business dataset."""
    dates = pd.date_range("2025-01-01", periods=60, freq="D")
    df = pd.DataFrame({
        "date": dates,
        "revenue": [1000 + i * 20 for i in range(60)],
        "cost": [600 + i * 10 for i in range(60)],
        "gross_profit": [400 + i * 10 for i in range(60)],
        "units": [10 + (i % 5) for i in range(60)],
        "category": ["Enterprise Software" if i % 2 == 0 else "Cloud Storage" for i in range(60)],
        "region": ["North America" if i % 3 == 0 else "Europe" for i in range(60)],
        "month": [d.month for d in dates],
        "quarter": [d.quarter for d in dates],
        "day_of_week": [d.dayofweek for d in dates],
        "is_weekend": [int(d.dayofweek in [5, 6]) for d in dates],
        "month_sin": [0.5 for _ in dates],
        "month_cos": [0.86 for _ in dates],
        "revenue_lag_1": [1000 + max(0, i - 1) * 20 for i in range(60)],
        "revenue_lag_7": [1000 + max(0, i - 7) * 20 for i in range(60)],
        "revenue_rolling_avg_7": [1000 + i * 15 for i in range(60)],
    })
    return df


def test_analytics_kpi_summary(sample_processed_data):
    summary = AnalyticsEngine.compute_summary(sample_processed_data)
    assert summary["total_revenue"] > 0
    assert summary["gross_profit"] > 0
    assert summary["profit_margin_pct"] > 0
    assert summary["total_transactions"] == 60


def test_analytics_monthly_trend(sample_processed_data):
    trend = AnalyticsEngine.compute_monthly_trend(sample_processed_data)
    assert len(trend) >= 2
    assert "revenue" in trend[0]
    assert "mom_growth_pct" in trend[0]


def test_analytics_breakdowns(sample_processed_data):
    cats = AnalyticsEngine.compute_category_breakdown(sample_processed_data)
    regs = AnalyticsEngine.compute_region_breakdown(sample_processed_data)
    assert len(cats) == 2
    assert len(regs) == 2
    assert sum(c["revenue_share_pct"] for c in cats) == pytest.approx(100.0, rel=1e-2)


def test_xgboost_train_and_forecast(sample_processed_data):
    forecaster = XGBoostForecaster()
    train_res = forecaster.train(sample_processed_data)
    assert train_res["trained_on_rows"] == 60

    forecast = forecaster.forecast(sample_processed_data, horizon_days=14)
    assert len(forecast) == 14
    assert all("predicted_revenue" in f for f in forecast)
    assert all(f["predicted_revenue"] >= 0 for f in forecast)
