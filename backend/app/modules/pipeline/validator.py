"""Data validation and schema conformance checks for business data."""
from typing import Dict, List, Any, Optional
import pandas as pd


class DataValidator:
    """Validates schemas, data health, missing rate tolerances, and column mappings."""

    # Default canonical business columns expected across copilot models
    CANONICAL_COLUMNS = {
        "date": ["date", "timestamp", "order_date", "transaction_date", "day", "created_at"],
        "revenue": ["revenue", "sales", "total_sales", "turnover", "sales_amount", "amount"],
        "cost": ["cost", "cogs", "expenses", "total_cost", "expenditure", "cost_of_goods"],
        "units": ["units", "units_sold", "quantity", "volume", "qty"],
        "category": ["category", "product_category", "department", "segment", "item_category"],
        "region": ["region", "sales_region", "market", "territory", "city", "country", "state", "geo"],
    }

    @classmethod
    def auto_detect_mapping(cls, df: pd.DataFrame) -> Dict[str, str]:
        """Automatically guesses column mappings based on common business naming patterns."""
        detected_mapping = {}
        normalized_cols = {col.lower().strip().replace(" ", "_"): col for col in df.columns}

        for canonical_name, aliases in cls.CANONICAL_COLUMNS.items():
            for alias in aliases:
                if alias in normalized_cols:
                    detected_mapping[canonical_name] = normalized_cols[alias]
                    break

        return detected_mapping

    @classmethod
    def validate_dataset(
        cls,
        df: pd.DataFrame,
        required_canonical: Optional[List[str]] = None,
        column_mapping: Optional[Dict[str, str]] = None,
        max_missing_threshold: float = 0.5,
    ) -> Dict[str, Any]:
        """Validates dataframe schema conformance and overall data health."""
        if df.empty:
            raise ValueError("Dataset is completely empty.")

        required_canonical = required_canonical or ["date", "revenue"]
        effective_mapping = column_mapping or cls.auto_detect_mapping(df)

        missing_required = []
        for req in required_canonical:
            if req not in effective_mapping or effective_mapping[req] not in df.columns:
                missing_required.append(req)

        # Check missing value percentage
        missing_stats = (df.isnull().sum() / len(df)).to_dict()
        columns_exceeding_threshold = [
            col for col, pct in missing_stats.items() if pct > max_missing_threshold
        ]

        is_valid = len(missing_required) == 0

        return {
            "is_valid": is_valid,
            "detected_mapping": effective_mapping,
            "missing_required_columns": missing_required,
            "columns_with_excessive_nulls": columns_exceeding_threshold,
            "total_rows": len(df),
            "total_columns": len(df.columns),
            "missing_percentages": {k: round(v * 100, 2) for k, v in missing_stats.items()},
        }
