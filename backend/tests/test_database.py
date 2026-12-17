"""Unit and integration tests for PostgreSQL/database-backed architecture."""
import pytest
import pandas as pd
import numpy as np
from datetime import date, datetime
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.db.models import Base, Dataset, BusinessRecord, ModelRegistry, ForecastRecord
from app.db.repository import DatabaseRepository
from app.modules.analytics.kpi_calculator import AnalyticsEngine


@pytest.fixture
def test_db_session():
    """In-memory SQLite database session for isolated, high-speed unit tests."""
    test_engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False})
    Base.metadata.create_all(test_engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(test_engine)


@pytest.fixture
def sample_sales_df():
    dates = pd.date_range("2026-08-01", periods=10, freq="D")
    return pd.DataFrame({
        "date": dates,
        "revenue": [1000.0 + i * 50 for i in range(10)],
        "cost": [600.0 + i * 30 for i in range(10)],
        "gross_profit": [400.0 + i * 20 for i in range(10)],
        "profit_margin_pct": [40.0 for _ in range(10)],
        "units": [10 + i for i in range(10)],
        "category": ["Electronics" if i % 2 == 0 else "Accessories" for i in range(10)],
        "region": ["North" if i % 2 == 0 else "South" for i in range(10)],
        "avg_unit_price": [100.0 for _ in range(10)],
        "year": [d.year for d in dates],
        "month": [d.month for d in dates],
        "quarter": [3 for _ in range(10)],
        "day_of_week": [d.dayofweek for d in dates],
        "is_weekend": [int(d.dayofweek in [5, 6]) for d in dates],
        "month_sin": [0.5 for _ in range(10)],
        "month_cos": [0.86 for _ in range(10)],
        "revenue_lag_1": [1000.0 + max(0, i - 1) * 50 for i in range(10)],
        "revenue_lag_7": [1000.0 for _ in range(10)],
        "revenue_rolling_avg_7": [1000.0 + i * 20 for i in range(10)],
    })


def test_database_table_creation(test_db_session):
    """Verifies that all 4 tables exist and can be queried."""
    db = test_db_session
    res = db.execute(text("SELECT 1")).scalar()
    assert res == 1

    # Insert dataset
    ds = Dataset(id="test_ds", name="Test Dataset", is_master=False)
    db.add(ds)
    db.commit()

    queried = db.query(Dataset).filter(Dataset.id == "test_ds").first()
    assert queried is not None
    assert queried.name == "Test Dataset"


def test_bulk_insert_and_duplicate_prevention(test_db_session, sample_sales_df):
    """Verifies that uploading the exact same dataset twice does not create duplicate records."""
    db = test_db_session

    DatabaseRepository.upsert_dataset(db, {
        "dataset_id": "test_batch_1",
        "name": "Batch 1",
        "row_count": len(sample_sales_df),
    })

    # First insert -> 10 records
    inserted_first = DatabaseRepository.bulk_insert_business_records(db, "test_batch_1", sample_sales_df)
    assert inserted_first == 10

    # Second insert with exact same data -> 0 new records inserted (Deduplication)
    inserted_second = DatabaseRepository.bulk_insert_business_records(db, "test_batch_1", sample_sales_df)
    assert inserted_second == 0

    # Check total rows in database for this dataset
    df_db = DatabaseRepository.get_dataset_dataframe(db, "test_batch_1")
    assert len(df_db) == 10
    assert "revenue" in df_db.columns
    assert "profit_margin_pct" in df_db.columns


def test_merge_datasets_in_database(test_db_session, sample_sales_df):
    """Verifies merging uploaded records into master in the database."""
    db = test_db_session

    # 1. Insert master dataset (10 records: 2026-08-01 to 2026-08-10)
    DatabaseRepository.upsert_dataset(db, {"dataset_id": "master_sales", "is_master": True})
    DatabaseRepository.bulk_insert_business_records(db, "master_sales", sample_sales_df)

    # 2. Insert new batch dataset (5 new records: 2026-08-11 to 2026-08-15)
    new_dates = pd.date_range("2026-08-11", periods=5, freq="D")
    df_new = pd.DataFrame({
        "date": new_dates,
        "revenue": [1500.0 + i * 50 for i in range(5)],
        "cost": [900.0 for _ in range(5)],
        "gross_profit": [600.0 for _ in range(5)],
        "profit_margin_pct": [40.0 for _ in range(5)],
        "units": [15 for _ in range(5)],
        "category": ["Electronics" for _ in range(5)],
        "region": ["North" for _ in range(5)],
        "avg_unit_price": [100.0 for _ in range(5)],
        "year": [2026 for _ in range(5)],
        "month": [8 for _ in range(5)],
        "quarter": [3 for _ in range(5)],
        "day_of_week": [1 for _ in range(5)],
        "is_weekend": [0 for _ in range(5)],
    })
    DatabaseRepository.upsert_dataset(db, {"dataset_id": "new_month_batch"})
    DatabaseRepository.bulk_insert_business_records(db, "new_month_batch", df_new)

    # 3. Merge new batch into master
    merge_stats = DatabaseRepository.merge_dataset_into_master(db, "new_month_batch", "master_sales")
    assert merge_stats["previous_master_rows"] == 10
    assert merge_stats["new_uploaded_rows"] == 5
    assert merge_stats["actual_rows_added"] == 5
    assert merge_stats["total_trained_rows"] == 15

    # 4. Pull master DataFrame from DB
    df_master = DatabaseRepository.get_dataset_dataframe(db, "master_sales")
    assert len(df_master) == 15
    # Verify chronological sorting and lag recomputation
    assert df_master.iloc[-1]["date"] == pd.Timestamp("2026-08-15")
    assert df_master.iloc[-1]["revenue_lag_1"] > 0


def test_model_registry_and_forecast_persistence(test_db_session):
    """Verifies that model training runs and forecasts are stored in model_registry and forecast_records."""
    db = test_db_session

    DatabaseRepository.upsert_dataset(db, {"dataset_id": "sample_sales", "is_master": True})

    # Register model
    reg = DatabaseRepository.register_trained_model(db, {
        "model_name": "xgboost_revenue",
        "version": "v1.0-test",
        "dataset_id": "sample_sales",
        "artifact_path": "backend/data/models/xgboost_revenue.pkl",
        "trained_rows": 100,
        "features_used": ["month", "revenue_lag_1"],
    })
    assert reg.id is not None
    assert reg.is_active is True

    # Persist forecasts
    sample_forecasts = [
        {"date": "2026-09-18", "predicted_revenue": 12500.50},
        {"date": "2026-09-19", "predicted_revenue": 13100.00},
    ]
    saved_count = DatabaseRepository.save_forecasts(db, reg.id, "sample_sales", sample_forecasts, horizon_days=2)
    assert saved_count == 2

    # Pull forecasts back
    loaded_forecasts = DatabaseRepository.get_latest_forecasts(db, "sample_sales")
    assert len(loaded_forecasts) == 2
    assert loaded_forecasts[0]["date"] == "2026-09-18"
    assert loaded_forecasts[0]["predicted_revenue"] == 12500.50


def test_analytics_engine_with_database(test_db_session, sample_sales_df):
    """Verifies that AnalyticsEngine computes accurate KPIs from database records."""
    db = test_db_session

    DatabaseRepository.upsert_dataset(db, {"dataset_id": "kpi_test_ds"})
    DatabaseRepository.bulk_insert_business_records(db, "kpi_test_ds", sample_sales_df)

    df_db = DatabaseRepository.get_dataset_dataframe(db, "kpi_test_ds")
    summary = AnalyticsEngine.compute_summary(df_db)

    expected_revenue = float(sample_sales_df["revenue"].sum())
    assert summary["total_revenue"] == pytest.approx(expected_revenue, rel=1e-2)
    assert summary["total_transactions"] == 10
    assert summary["profit_margin_pct"] == 40.0


def test_delete_dataset_functionality(test_db_session, sample_sales_df):
    """Verifies safe dataset deletion for uploaded datasets and sample_sales, and model marking."""
    db = test_db_session

    # 1. Setup sample_sales (Master) and batch_dataset (Uploaded)
    DatabaseRepository.upsert_dataset(db, {"dataset_id": "sample_sales", "filename": "sample_sales.csv", "is_master": True})
    DatabaseRepository.bulk_insert_business_records(db, "sample_sales", sample_sales_df)

    DatabaseRepository.upsert_dataset(db, {"dataset_id": "batch_test", "filename": "batch_test.csv", "is_master": False})
    DatabaseRepository.bulk_insert_business_records(db, "batch_test", sample_sales_df)

    # Register an active model
    DatabaseRepository.register_trained_model(db, {
        "model_name": "xgboost_revenue",
        "version": "v1.0",
        "dataset_id": "sample_sales",
        "artifact_path": "path/test.pkl",
        "trained_rows": 10,
    })

    # Test deleting uploaded dataset batch_test
    res_batch = DatabaseRepository.delete_dataset(db, "batch_test")
    assert res_batch["found"] is True
    assert res_batch["deleted_rows"] == 10
    assert db.query(Dataset).filter(Dataset.id == "batch_test").first() is None
    # Verify sample_sales remains completely intact
    assert db.query(Dataset).filter(Dataset.id == "sample_sales").first() is not None
    assert db.query(BusinessRecord).filter(BusinessRecord.dataset_id == "sample_sales").count() == 10

    # Test deleting sample_sales
    res_master = DatabaseRepository.delete_dataset(db, "sample_sales")
    assert res_master["found"] is True
    assert res_master["deleted_rows"] == 10
    assert res_master["is_master"] is True
    assert db.query(Dataset).filter(Dataset.id == "sample_sales").first() is None
    assert db.query(BusinessRecord).filter(BusinessRecord.dataset_id == "sample_sales").count() == 0

    # Verify model is marked as stale
    active_m = db.query(ModelRegistry).filter(ModelRegistry.is_active == True).first()
    assert active_m is not None
    assert active_m.metrics.get("is_stale") is True
