"""Orchestrates the entire Ingestion -> Validation -> Cleaning -> Transformation pipeline."""
from pathlib import Path
from typing import Dict, Any, Optional
import uuid
import json
import pandas as pd

from app.modules.ingestion.file_loader import FileDataLoader
from app.modules.pipeline.validator import DataValidator
from app.modules.pipeline.cleaner import DataCleaner
from app.modules.pipeline.transformer import DataTransformer
from app.core.config import settings


class PipelineOrchestrator:
    """End-to-end pipeline coordinator."""

    def __init__(
        self,
        raw_dir: Optional[str] = None,
        processed_dir: Optional[str] = None,
    ):
        self.raw_dir = Path(raw_dir or settings.DATA_RAW_DIR)
        self.processed_dir = Path(processed_dir or settings.DATA_PROCESSED_DIR)
        self.raw_dir.mkdir(parents=True, exist_ok=True)
        self.processed_dir.mkdir(parents=True, exist_ok=True)

    def process_file(
        self,
        file_path: str | Path,
        dataset_id: Optional[str] = None,
        custom_mapping: Optional[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """Runs the complete ingestion and cleaning pipeline for a given file."""
        dataset_id = dataset_id or str(uuid.uuid4())[:8]

        # 1. Load Raw File
        df_raw = FileDataLoader.load_file(file_path)

        # Save raw copy
        raw_dest = self.raw_dir / f"{dataset_id}_raw.csv"
        df_raw.to_csv(raw_dest, index=False)

        # 2. Validation & Column Mapping
        validation_report = DataValidator.validate_dataset(
            df=df_raw,
            column_mapping=custom_mapping,
        )

        if not validation_report["is_valid"]:
            missing = validation_report["missing_required_columns"]
            raise ValueError(f"Dataset failed validation. Missing required business columns: {missing}")

        mapping = validation_report["detected_mapping"]

        # 3. Cleaning
        df_clean, cleaning_report = DataCleaner.clean_dataframe(
            df=df_raw,
            column_mapping=mapping,
        )

        # 4. Transformation & Feature Engineering
        df_transformed, trans_report = DataTransformer.transform(
            df=df_clean,
            column_mapping=mapping,
            create_ml_features=True,
        )

        # 5. Persist Processed Dataset (CSV preserved on disk)
        processed_dest = self.processed_dir / f"{dataset_id}_processed.csv"
        df_transformed.to_csv(processed_dest, index=False)

        # Detect date range bounds
        min_date_str = None
        max_date_str = None
        if "date" in df_transformed.columns and not df_transformed["date"].empty:
            d_s = pd.to_datetime(df_transformed["date"]).dropna()
            if not d_s.empty:
                min_date_str = d_s.min().strftime("%Y-%m-%d")
                max_date_str = d_s.max().strftime("%Y-%m-%d")

        # 6. Structured Database Ingestion (PostgreSQL / SQLite)
        db_inserted_rows = 0
        try:
            from app.db.session import get_db_context
            from app.db.repository import DatabaseRepository
            with get_db_context() as db:
                dataset_entity_meta = {
                    "dataset_id": dataset_id,
                    "name": Path(file_path).name,
                    "filename": Path(file_path).name,
                    "file_format": Path(file_path).suffix.lower(),
                    "raw_file_path": str(raw_dest),
                    "processed_file_path": str(processed_dest),
                    "processed_rows": len(df_transformed),
                    "min_date": min_date_str,
                    "max_date": max_date_str,
                    "is_master": (dataset_id == "sample_sales"),
                }
                DatabaseRepository.upsert_dataset(db, dataset_entity_meta)
                db_inserted_rows = DatabaseRepository.bulk_insert_business_records(
                    db=db,
                    dataset_id=dataset_id,
                    df=df_transformed,
                )
        except Exception as e:
            # Non-fatal log so pipeline metadata can still complete if DB is momentarily unreachable
            import logging
            logging.getLogger(__name__).warning(f"Database insertion failed for {dataset_id}: {e}")

        # Persist Pipeline Metadata
        metadata = {
            "dataset_id": dataset_id,
            "raw_rows": len(df_raw),
            "processed_rows": len(df_transformed),
            "db_inserted_rows": db_inserted_rows,
            "columns": list(df_transformed.columns),
            "column_mapping": mapping,
            "validation": validation_report,
            "cleaning": cleaning_report,
            "transformation": trans_report,
            "processed_file_path": str(processed_dest),
            "raw_file_path": str(raw_dest),
        }

        meta_dest = self.processed_dir / f"{dataset_id}_meta.json"
        with open(meta_dest, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2, default=str)

        return metadata

    def list_processed_datasets(self) -> list[Dict[str, Any]]:
        """Returns list of all processed datasets stored in database or fallback filesystem."""
        try:
            from app.db.session import get_db_context
            from app.db.repository import DatabaseRepository
            with get_db_context() as db:
                db_datasets = DatabaseRepository.list_datasets(db)
                if db_datasets:
                    return db_datasets
        except Exception:
            pass

        datasets = []
        for meta_file in self.processed_dir.glob("*_meta.json"):
            try:
                with open(meta_file, "r", encoding="utf-8") as f:
                    datasets.append(json.load(f))
            except Exception:
                continue
        return datasets
