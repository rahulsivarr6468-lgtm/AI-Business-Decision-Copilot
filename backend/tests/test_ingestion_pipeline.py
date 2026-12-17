"""Tests for Data Ingestion, Cleaning, and Feature Transformation Pipeline."""
import pytest
import pandas as pd
import numpy as np
from pathlib import Path
import tempfile

from app.modules.ingestion.file_loader import FileDataLoader
from app.modules.pipeline.validator import DataValidator
from app.modules.pipeline.cleaner import DataCleaner
from app.modules.pipeline.transformer import DataTransformer
from app.modules.pipeline.pipeline_orchestrator import PipelineOrchestrator


@pytest.fixture
def sample_raw_dataframe():
    """Creates a sample business DataFrame with deliberate flaws."""
    return pd.DataFrame({
        "order_date": ["2025-01-01", "2025-01-02", "2025-01-02", "2025-01-03", "2025-01-04", "invalid-date"],
        "sales_amount": [1000.0, 2000.0, 2000.0, 50000.0, 1500.0, 800.0],
        "cogs": [600.0, 1200.0, 1200.0, 30000.0, np.nan, 400.0],
        "units_sold": [10, 20, 20, 100, 15, 8],
        "product_category": ["Software", "Hardware", "Hardware", "Consulting", None, "Hardware"],
        "sales_region": ["North", "South", "South", "East", "West", "North"]
    })


def test_validator_auto_mapping(sample_raw_dataframe):
    mapping = DataValidator.auto_detect_mapping(sample_raw_dataframe)
    assert mapping["date"] == "order_date"
    assert mapping["revenue"] == "sales_amount"
    assert mapping["cost"] == "cogs"
    assert mapping["units"] == "units_sold"
    assert mapping["category"] == "product_category"
    assert mapping["region"] == "sales_region"

    report = DataValidator.validate_dataset(sample_raw_dataframe)
    assert report["is_valid"] is True
    assert len(report["missing_required_columns"]) == 0


def test_cleaner_dedup_and_impute(sample_raw_dataframe):
    mapping = DataValidator.auto_detect_mapping(sample_raw_dataframe)
    clean_df, report = DataCleaner.clean_dataframe(sample_raw_dataframe, mapping, clip_outliers=True)

    # Duplicate row and invalid date row removed
    assert report["duplicates_removed"] == 1
    assert "order_date" in clean_df.columns
    # Null cogs imputed
    assert clean_df["cogs"].isnull().sum() == 0
    # Null category replaced
    assert "Unknown" in clean_df["product_category"].values


def test_transformer_derivations(sample_raw_dataframe):
    mapping = DataValidator.auto_detect_mapping(sample_raw_dataframe)
    clean_df, _ = DataCleaner.clean_dataframe(sample_raw_dataframe, mapping)
    trans_df, trans_report = DataTransformer.transform(clean_df, mapping)

    # Columns renamed to canonical
    assert "revenue" in trans_df.columns
    assert "cost" in trans_df.columns
    assert "gross_profit" in trans_df.columns
    assert "profit_margin_pct" in trans_df.columns
    assert "day_of_week" in trans_df.columns
    assert "quarter" in trans_df.columns

    # Profit check
    expected_profit = trans_df["revenue"] - trans_df["cost"]
    assert np.allclose(trans_df["gross_profit"], expected_profit)


def test_end_to_end_pipeline_orchestrator(sample_raw_dataframe):
    with tempfile.TemporaryDirectory() as temp_dir:
        raw_dir = Path(temp_dir) / "raw"
        proc_dir = Path(temp_dir) / "processed"
        orchestrator = PipelineOrchestrator(raw_dir=str(raw_dir), processed_dir=str(proc_dir))

        # Save dummy csv
        test_csv = Path(temp_dir) / "test_data.csv"
        sample_raw_dataframe.to_csv(test_csv, index=False)

        # Run pipeline
        meta = orchestrator.process_file(test_csv, dataset_id="test1234")

        assert meta["dataset_id"] == "test1234"
        assert Path(meta["processed_file_path"]).exists()
        assert Path(meta["raw_file_path"]).exists()

        # Check processed content
        processed_df = pd.read_csv(meta["processed_file_path"])
        assert "gross_profit" in processed_df.columns
        assert "profit_margin_pct" in processed_df.columns
        assert len(processed_df) > 0
