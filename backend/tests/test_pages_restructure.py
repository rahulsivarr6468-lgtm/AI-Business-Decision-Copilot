import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_master_dataset_analytics_summary():
    """Verify Master Merged Dataset summary returns correct structure and calculations."""
    res = client.get("/api/v1/analytics/summary/sample_sales")
    assert res.status_code == 200
    data = res.json()
    assert "summary" in data
    assert "monthly_trend" in data
    assert "category_breakdown" in data
    assert data["summary"]["total_revenue"] > 0
    assert data["summary"]["profit_margin_pct"] >= 0


def test_product_analytics_endpoint():
    """Verify product-level historical sales analytics endpoint."""
    res = client.get("/api/v1/prediction/product-analytics/sample_sales")
    assert res.status_code == 200
    data = res.json()
    assert "products" in data
    assert "overall" in data
    assert len(data["products"]) > 0
    first_prod = data["products"][0]
    assert "product" in first_prod
    assert "units" in first_prod
    assert "revenue" in first_prod
    assert "profit" in first_prod
    assert "margin_pct" in first_prod


def test_prediction_forecast_enrichment():
    """Verify prediction forecast returns enriched confidence bands and product breakdown."""
    res = client.post("/api/v1/prediction/forecast/sample_sales?horizon_days=30")
    assert res.status_code == 200
    data = res.json()
    assert "forecast" in data
    assert len(data["forecast"]) == 30
    assert "total_projected_revenue" in data
    assert "total_projected_units" in data
    assert "daily_average_revenue" in data
    assert "product_breakdown" in data
    assert len(data["product_breakdown"]) > 0

    first_day = data["forecast"][0]
    assert "predicted_revenue" in first_day
    assert "confidence_lower" in first_day
    assert "confidence_upper" in first_day


def test_product_filtered_forecast():
    """Verify product-filtered forecast operates correctly."""
    res = client.post("/api/v1/prediction/forecast/sample_sales?horizon_days=14&product=Enterprise%20Software")
    assert res.status_code == 200
    data = res.json()
    assert data["horizon_days"] == 14
    assert len(data["forecast"]) == 14
    assert data["total_projected_revenue"] > 0
