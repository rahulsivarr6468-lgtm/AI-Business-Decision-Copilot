"""Handles loading, reading, and extracting metadata from CSV, Excel, and JSON files."""
import io
import json
from pathlib import Path
from typing import Dict, Any, Tuple, Optional
import pandas as pd


class FileDataLoader:
    """Production-grade file loader supporting CSV, Excel, and JSON formats."""

    @staticmethod
    def inspect_file(file_path: str | Path) -> Dict[str, Any]:
        """Inspects file without loading the entire content into memory where possible."""
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found: {path}")

        file_size_kb = round(path.stat().st_size / 1024, 2)
        suffix = path.suffix.lower()

        if suffix == ".csv":
            # Read only first few rows for metadata
            preview_df = pd.read_csv(path, nrows=5)
            # Estimate total lines
            with open(path, "r", encoding="utf-8", errors="ignore") as f:
                row_count = sum(1 for _ in f) - 1
        elif suffix in [".xlsx", ".xls"]:
            preview_df = pd.read_excel(path, nrows=5)
            full_df = pd.read_excel(path)
            row_count = len(full_df)
        elif suffix == ".json":
            preview_df = pd.read_json(path)
            row_count = len(preview_df)
            preview_df = preview_df.head(5)
        else:
            raise ValueError(f"Unsupported file format '{suffix}'. Supported: .csv, .xlsx, .xls, .json")

        return {
            "filename": path.name,
            "format": suffix,
            "size_kb": file_size_kb,
            "estimated_rows": max(0, row_count),
            "columns": list(preview_df.columns),
            "column_types": {col: str(dtype) for col, dtype in preview_df.dtypes.items()},
            "preview_sample": preview_df.to_dict(orient="records"),
        }

    @staticmethod
    def load_file(file_path: str | Path) -> pd.DataFrame:
        """Loads complete file into a pandas DataFrame."""
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"File not found: {path}")

        suffix = path.suffix.lower()
        if suffix == ".csv":
            try:
                return pd.read_csv(path, encoding="utf-8")
            except UnicodeDecodeError:
                return pd.read_csv(path, encoding="latin1")
        elif suffix in [".xlsx", ".xls"]:
            return pd.read_excel(path)
        elif suffix == ".json":
            return pd.read_json(path)
        else:
            raise ValueError(f"Unsupported file format '{suffix}'. Supported: .csv, .xlsx, .xls, .json")

    @staticmethod
    def load_from_bytes(file_bytes: bytes, filename: str) -> pd.DataFrame:
        """Loads DataFrame directly from in-memory byte buffer (e.g. from FastAPI UploadFile)."""
        suffix = Path(filename).suffix.lower()
        buffer = io.BytesIO(file_bytes)

        if suffix == ".csv":
            try:
                return pd.read_csv(buffer, encoding="utf-8")
            except UnicodeDecodeError:
                buffer.seek(0)
                return pd.read_csv(buffer, encoding="latin1")
        elif suffix in [".xlsx", ".xls"]:
            return pd.read_excel(buffer)
        elif suffix == ".json":
            return pd.read_json(buffer)
        else:
            raise ValueError(f"Unsupported file format '{suffix}'")
