"""SQLAlchemy ORM models for datasets, business records, model registry, and forecasts."""
from datetime import datetime
from sqlalchemy import (
    Column,
    String,
    Integer,
    BigInteger,
    Numeric,
    Float,
    Boolean,
    Date,
    DateTime,
    Text,
    ForeignKey,
    UniqueConstraint,
    Index,
    JSON,
    func,
)
from sqlalchemy.orm import declarative_base, relationship

Base = declarative_base()


class Dataset(Base):
    """Represents an uploaded batch or consolidated master business dataset."""
    __tablename__ = "datasets"

    id = Column(String(64), primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    filename = Column(String(255), nullable=True)
    file_format = Column(String(32), nullable=True)
    raw_file_path = Column(Text, nullable=True)
    processed_file_path = Column(Text, nullable=True)
    row_count = Column(Integer, default=0)
    min_date = Column(Date, nullable=True)
    max_date = Column(Date, nullable=True)
    is_master = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    records = relationship("BusinessRecord", back_populates="dataset", cascade="all, delete-orphan")
    forecasts = relationship("ForecastRecord", back_populates="dataset", cascade="all, delete-orphan")


class BusinessRecord(Base):
    """Normalized, feature-engineered daily business records."""
    __tablename__ = "business_records"

    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    dataset_id = Column(String(64), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    revenue = Column(Numeric(14, 2), nullable=False)
    cost = Column(Numeric(14, 2), default=0.0)
    gross_profit = Column(Numeric(14, 2), default=0.0)
    profit_margin_pct = Column(Numeric(6, 2), default=0.0)
    units = Column(Integer, default=0)
    category = Column(String(128), default="Unknown", index=True)
    region = Column(String(128), default="Unknown", index=True)
    avg_unit_price = Column(Numeric(12, 2), default=0.0)

    # Temporal & Cyclical ML features
    year = Column(Integer, nullable=True)
    month = Column(Integer, nullable=True)
    quarter = Column(Integer, nullable=True)
    day_of_week = Column(Integer, nullable=True)
    is_weekend = Column(Integer, nullable=True)
    month_sin = Column(Float, nullable=True)
    month_cos = Column(Float, nullable=True)

    # Rolling & Lag ML features
    revenue_lag_1 = Column(Numeric(14, 2), nullable=True)
    revenue_lag_7 = Column(Numeric(14, 2), nullable=True)
    revenue_rolling_avg_7 = Column(Numeric(14, 2), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="records")

    __table_args__ = (
        UniqueConstraint("dataset_id", "date", "revenue", "category", "region", name="uq_dataset_record"),
        Index("idx_records_dataset_date", "dataset_id", "date"),
    )


class ModelRegistry(Base):
    """Registry tracking trained ML model versions, parameters, and artifact references."""
    __tablename__ = "model_registry"

    id = Column(String(64), primary_key=True, index=True)
    model_name = Column(String(128), nullable=False, default="xgboost_revenue")
    version = Column(String(32), nullable=False)
    dataset_id = Column(String(64), ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True)
    artifact_path = Column(Text, nullable=False)
    trained_rows = Column(Integer, nullable=False)
    min_date = Column(Date, nullable=True)
    max_date = Column(Date, nullable=True)
    training_time_seconds = Column(Float, nullable=True)
    features_used = Column(JSON, nullable=True)
    metrics = Column(JSON, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    forecasts = relationship("ForecastRecord", back_populates="model", cascade="all, delete-orphan")


class ForecastRecord(Base):
    """Stores generated forward-looking forecasts with model lineage."""
    __tablename__ = "forecast_records"

    id = Column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True, autoincrement=True)
    model_id = Column(String(64), ForeignKey("model_registry.id", ondelete="CASCADE"), nullable=False, index=True)
    dataset_id = Column(String(64), ForeignKey("datasets.id", ondelete="CASCADE"), nullable=False, index=True)
    forecast_date = Column(Date, nullable=False, index=True)
    predicted_revenue = Column(Numeric(14, 2), nullable=False)
    horizon_days = Column(Integer, default=30)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    dataset = relationship("Dataset", back_populates="forecasts")
    model = relationship("ModelRegistry", back_populates="forecasts")

    __table_args__ = (
        Index("idx_forecast_dataset_date", "dataset_id", "forecast_date"),
    )
