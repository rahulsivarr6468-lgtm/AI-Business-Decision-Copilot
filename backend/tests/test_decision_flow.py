"""Tests for the 5-Stage Decision Flow: What, Why (SHAP), What Will Happen, What If, What To Do."""
import pytest
import pandas as pd
import numpy as np

from app.modules.explainability.shap_explainer import ShapExplainer
from app.modules.decision.what_if_simulator import WhatIfSimulator
from app.modules.decision.recommender import DecisionRecommender
from app.modules.prediction.forecaster_xgboost import XGBoostForecaster


@pytest.fixture
def sample_dataset(tmp_path):
    dates = pd.date_range("2025-01-01", periods=60, freq="D")
    df = pd.DataFrame({
        "date": dates,
        "revenue": [1000 + i * 20 for i in range(60)],
        "cost": [600 + i * 10 for i in range(60)],
        "gross_profit": [400 + i * 10 for i in range(60)],
        "units": [10 + (i % 5) for i in range(60)],
        "category": ["Product A" if i % 2 == 0 else "Product B" for i in range(60)],
        "region": ["North" if i % 3 == 0 else "South" for i in range(60)],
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
    # Save a model to tmp_path
    forecaster = XGBoostForecaster()
    forecaster.train(df)
    forecaster.save(str(tmp_path))
    return df, tmp_path


def test_what_if_simulator():
    baseline = {"total_revenue": 1000000.0, "total_cost": 600000.0, "gross_profit": 400000.0, "profit_margin_pct": 40.0}
    # Test +10% expenses
    sim = WhatIfSimulator.simulate_scenario(baseline, expense_change_pct=10.0)
    assert sim["simulated"]["cost"] == 660000.0
    assert sim["simulated"]["profit"] == 340000.0
    assert sim["delta"]["profit_delta"] == -60000.0
    assert sim["simulated"]["margin_pct"] == 34.0

    # Test +5% price hike
    sim2 = WhatIfSimulator.simulate_scenario(baseline, price_change_pct=5.0)
    assert sim2["simulated"]["revenue"] == 1050000.0
    assert sim2["delta"]["profit_delta"] == 50000.0


def test_shap_explainer(sample_dataset):
    df, model_dir = sample_dataset
    explainer = ShapExplainer(str(model_dir))
    explanation = explainer.explain_drivers(df)
    assert "top_drivers" in explanation
    assert len(explanation["top_drivers"]) > 0
    assert "segment_insights" in explanation


def test_decision_recommender():
    summary = {"total_revenue": 2000000.0, "total_cost": 1400000.0, "profit_margin_pct": 30.0}
    categories = [{"category": "Product A", "revenue_share_pct": 75.0}, {"category": "Product B", "revenue_share_pct": 25.0}]
    regions = [{"region": "North", "revenue_share_pct": 65.0}, {"region": "South", "revenue_share_pct": 35.0}]

    recs = DecisionRecommender.generate_recommendations(summary, categories, regions)
    assert len(recs) >= 3
    assert any("Cost Control" in r["category"] for r in recs)
    assert any("Product Strategy" in r["category"] for r in recs)
    assert all("action_items" in r for r in recs)
