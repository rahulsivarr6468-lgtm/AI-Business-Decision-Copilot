"""Tests for Fast Mode Query Engine and DataTrainer incremental training flow."""
import pytest
import pandas as pd
from pathlib import Path

from app.modules.copilot.fast_query import FastQueryEngine
from app.modules.pipeline.data_trainer import DataTrainer


def test_fast_query_engine():
    # Test revenue query in fast mode
    res_rev = FastQueryEngine.answer_query("what is the revenue this month?", dataset_id="sample_sales")
    assert res_rev["mode"] == "fast"
    assert "Revenue Analysis" in res_rev["answer"] or "Total Lifetime Revenue" in res_rev["answer"]
    assert res_rev["response_time_ms"] < 200  # sub-200ms locally

    # Test exact date query (17-08-2026)
    res_date = FastQueryEngine.answer_query("give me the revenue of 17-08-2026", dataset_id="sample_sales")
    assert "Revenue on 17-08-2026" in res_date["answer"]
    assert "₹51.4K" in res_date["answer"]

    # Test training status query
    res_status = FastQueryEngine.answer_query("how can i know the data are trained or not", dataset_id="sample_sales")
    assert "TRAINED & ACTIVE" in res_status["answer"]
    assert "1,129" in res_status["answer"]

    # Test profit margin query
    res_prof = FastQueryEngine.answer_query("what is the profit margin?", dataset_id="sample_sales")
    assert "Profitability Overview" in res_prof["answer"]
    assert "Profit Margin:" in res_prof["answer"]

    # Test forecast query
    res_fore = FastQueryEngine.answer_query("what will happen next month forecast?", dataset_id="sample_sales")
    assert "Revenue Forecast" in res_fore["answer"]

    # Test category query
    res_cat = FastQueryEngine.answer_query("which category is top?", dataset_id="sample_sales")
    assert "Category" in res_cat["answer"]


def test_data_trainer_date_range():
    dates = pd.date_range("2026-08-17", "2026-09-17", freq="D")
    df = pd.DataFrame({"date": dates, "revenue": [1000] * len(dates)})
    info = DataTrainer.get_dataset_date_range(df)
    assert info["has_dates"] is True
    assert "17.08.2026 to 17.09.2026" in info["range_str"]
    assert info["days_covered"] == 32
