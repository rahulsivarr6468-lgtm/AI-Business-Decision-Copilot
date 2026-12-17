"""Data cleaning, deduplication, outlier clipping, and missing value handling."""
from typing import Dict, Any, Tuple
import pandas as pd
import numpy as np


class DataCleaner:
    """Cleans raw business datasets and outputs a clean dataset with audit metrics."""

    @staticmethod
    def clean_dataframe(
        df: pd.DataFrame,
        column_mapping: Dict[str, str],
        clip_outliers: bool = True,
    ) -> Tuple[pd.DataFrame, Dict[str, Any]]:
        """Performs complete end-to-end cleaning pipeline on a pandas DataFrame."""
        cleaned_df = df.copy()
        initial_rows = len(cleaned_df)

        # 1. Deduplication
        cleaned_df = cleaned_df.drop_duplicates()
        duplicates_removed = initial_rows - len(cleaned_df)

        # 2. Date parsing & sorting
        date_col = column_mapping.get("date")
        if date_col and date_col in cleaned_df.columns:
            cleaned_df[date_col] = pd.to_datetime(cleaned_df[date_col], errors="coerce")
            # Drop rows where date failed to parse completely
            cleaned_df = cleaned_df.dropna(subset=[date_col])
            cleaned_df = cleaned_df.sort_values(by=date_col).reset_index(drop=True)

        # 3. Numeric conversions & missing value imputation
        imputed_counts = {}
        for canonical in ["revenue", "cost", "units"]:
            col = column_mapping.get(canonical)
            if col and col in cleaned_df.columns:
                cleaned_df[col] = pd.to_numeric(cleaned_df[col], errors="coerce")
                nulls_before = cleaned_df[col].isnull().sum()
                if nulls_before > 0:
                    median_val = cleaned_df[col].median()
                    cleaned_df[col] = cleaned_df[col].fillna(median_val if not pd.isna(median_val) else 0.0)
                    imputed_counts[col] = int(nulls_before)

        # 4. Categorical missing imputation
        for canonical in ["category", "region"]:
            col = column_mapping.get(canonical)
            if col and col in cleaned_df.columns:
                cleaned_df[col] = cleaned_df[col].fillna("Unknown").astype(str).str.strip()
                cleaned_df[col] = cleaned_df[col].replace(["nan", "None", "", "<NA>"], "Unknown")

        # 5. Outlier clipping using IQR (Interquartile Range)
        outliers_clipped = {}
        if clip_outliers:
            for canonical in ["revenue", "cost"]:
                col = column_mapping.get(canonical)
                if col and col in cleaned_df.columns:
                    q1 = cleaned_df[col].quantile(0.01)
                    q3 = cleaned_df[col].quantile(0.99)
                    iqr = q3 - q1
                    upper_bound = q3 + (2.5 * iqr)
                    lower_bound = max(0.0, q1 - (2.5 * iqr))

                    count_clipped = int(((cleaned_df[col] > upper_bound) | (cleaned_df[col] < lower_bound)).sum())
                    if count_clipped > 0:
                        cleaned_df[col] = cleaned_df[col].clip(lower=lower_bound, upper=upper_bound)
                        outliers_clipped[col] = count_clipped

        cleaning_report = {
            "initial_rows": initial_rows,
            "final_rows": len(cleaned_df),
            "duplicates_removed": duplicates_removed,
            "imputed_missing_values": imputed_counts,
            "outliers_clipped": outliers_clipped,
        }

        return cleaned_df, cleaning_report
