"""initial_schema

Revision ID: f20316095aa5
Revises:
Create Date: 2026-10-01 15:35:39.883664

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f20316095aa5'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. datasets table
    op.create_table(
        'datasets',
        sa.Column('id', sa.String(length=64), primary_key=True),
        sa.Column('name', sa.String(length=255), nullable=False),
        sa.Column('filename', sa.String(length=255), nullable=True),
        sa.Column('file_format', sa.String(length=32), nullable=True),
        sa.Column('raw_file_path', sa.Text(), nullable=True),
        sa.Column('processed_file_path', sa.Text(), nullable=True),
        sa.Column('row_count', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('min_date', sa.Date(), nullable=True),
        sa.Column('max_date', sa.Date(), nullable=True),
        sa.Column('is_master', sa.Boolean(), nullable=True, server_default=sa.text('false')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
    )
    op.create_index('ix_datasets_id', 'datasets', ['id'])

    # 2. business_records table
    op.create_table(
        'business_records',
        sa.Column('id', sa.BigInteger().with_variant(sa.Integer(), "sqlite"), primary_key=True, autoincrement=True),
        sa.Column('dataset_id', sa.String(length=64), sa.ForeignKey('datasets.id', ondelete='CASCADE'), nullable=False),
        sa.Column('date', sa.Date(), nullable=False),
        sa.Column('revenue', sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column('cost', sa.Numeric(precision=14, scale=2), nullable=True, server_default='0.0'),
        sa.Column('gross_profit', sa.Numeric(precision=14, scale=2), nullable=True, server_default='0.0'),
        sa.Column('profit_margin_pct', sa.Numeric(precision=6, scale=2), nullable=True, server_default='0.0'),
        sa.Column('units', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('category', sa.String(length=128), nullable=True, server_default='Unknown'),
        sa.Column('region', sa.String(length=128), nullable=True, server_default='Unknown'),
        sa.Column('avg_unit_price', sa.Numeric(precision=12, scale=2), nullable=True, server_default='0.0'),
        sa.Column('year', sa.Integer(), nullable=True),
        sa.Column('month', sa.Integer(), nullable=True),
        sa.Column('quarter', sa.Integer(), nullable=True),
        sa.Column('day_of_week', sa.Integer(), nullable=True),
        sa.Column('is_weekend', sa.Integer(), nullable=True),
        sa.Column('month_sin', sa.Float(), nullable=True),
        sa.Column('month_cos', sa.Float(), nullable=True),
        sa.Column('revenue_lag_1', sa.Numeric(precision=14, scale=2), nullable=True),
        sa.Column('revenue_lag_7', sa.Numeric(precision=14, scale=2), nullable=True),
        sa.Column('revenue_rolling_avg_7', sa.Numeric(precision=14, scale=2), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
        sa.UniqueConstraint('dataset_id', 'date', 'revenue', 'category', 'region', name='uq_dataset_record'),
    )
    op.create_index('idx_records_dataset_date', 'business_records', ['dataset_id', 'date'])
    op.create_index('ix_business_records_category', 'business_records', ['category'])
    op.create_index('ix_business_records_region', 'business_records', ['region'])
    op.create_index('ix_business_records_date', 'business_records', ['date'])

    # 3. model_registry table
    op.create_table(
        'model_registry',
        sa.Column('id', sa.String(length=64), primary_key=True),
        sa.Column('model_name', sa.String(length=128), nullable=False),
        sa.Column('version', sa.String(length=32), nullable=False),
        sa.Column('dataset_id', sa.String(length=64), sa.ForeignKey('datasets.id', ondelete='SET NULL'), nullable=True),
        sa.Column('artifact_path', sa.Text(), nullable=False),
        sa.Column('trained_rows', sa.Integer(), nullable=False),
        sa.Column('min_date', sa.Date(), nullable=True),
        sa.Column('max_date', sa.Date(), nullable=True),
        sa.Column('training_time_seconds', sa.Float(), nullable=True),
        sa.Column('features_used', sa.JSON(), nullable=True),
        sa.Column('metrics', sa.JSON(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=True, server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
    )
    op.create_index('ix_model_registry_id', 'model_registry', ['id'])

    # 4. forecast_records table
    op.create_table(
        'forecast_records',
        sa.Column('id', sa.BigInteger().with_variant(sa.Integer(), "sqlite"), primary_key=True, autoincrement=True),
        sa.Column('model_id', sa.String(length=64), sa.ForeignKey('model_registry.id', ondelete='CASCADE'), nullable=False),
        sa.Column('dataset_id', sa.String(length=64), sa.ForeignKey('datasets.id', ondelete='CASCADE'), nullable=False),
        sa.Column('forecast_date', sa.Date(), nullable=False),
        sa.Column('predicted_revenue', sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column('horizon_days', sa.Integer(), nullable=True, server_default='30'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=True),
    )
    op.create_index('idx_forecast_dataset_date', 'forecast_records', ['dataset_id', 'forecast_date'])


def downgrade() -> None:
    op.drop_table('forecast_records')
    op.drop_table('model_registry')
    op.drop_table('business_records')
    op.drop_table('datasets')
