"""Database initialization, table creation, and auto-seeding from existing processed datasets."""
import json
import logging
from pathlib import Path
import pandas as pd

from app.core.config import settings
from app.db.session import engine, get_db_context
from app.db.models import Base, Dataset
from app.db.repository import DatabaseRepository

logger = logging.getLogger(__name__)


def init_database(seed_existing: bool = True):
    """Initializes tables and seeds existing processed datasets into the database."""
    print(f"[INFO] Initializing Database at: {settings.get_database_url()}")
    Base.metadata.create_all(bind=engine)
    print("[SUCCESS] Tables verified / created: datasets, business_records, model_registry, forecast_records.")

    if not seed_existing:
        return

    processed_dir = Path(settings.DATA_PROCESSED_DIR)
    if not processed_dir.exists():
        print(f"[INFO] Processed directory not found: {processed_dir}")
        return

    csv_files = list(processed_dir.glob("*_processed.csv"))
    print(f"[INFO] Found {len(csv_files)} existing processed dataset file(s) to synchronize.")

    with get_db_context() as db:
        for csv_path in csv_files:
            dataset_id = csv_path.stem.replace("_processed", "")
            meta_path = processed_dir / f"{dataset_id}_meta.json"

            meta = {}
            if meta_path.exists():
                try:
                    with open(meta_path, "r", encoding="utf-8") as f:
                        meta = json.load(f)
                except Exception as e:
                    print(f"[WARN] Warning loading meta for {dataset_id}: {e}")

            df = pd.read_csv(csv_path, parse_dates=["date"] if "date" in pd.read_csv(csv_path, nrows=0).columns else [])
            if df.empty or "date" not in df.columns:
                continue

            # Ensure dataset entity
            min_d = df["date"].min().strftime("%Y-%m-%d") if not df["date"].empty else None
            max_d = df["date"].max().strftime("%Y-%m-%d") if not df["date"].empty else None
            is_master = (dataset_id == "sample_sales")

            dataset_meta = {
                "dataset_id": dataset_id,
                "name": "Master Merged Dataset" if is_master else (meta.get("filename") or dataset_id),
                "filename": meta.get("filename") or f"{dataset_id}.csv",
                "file_format": ".csv",
                "raw_file_path": meta.get("raw_file_path"),
                "processed_file_path": str(csv_path),
                "processed_rows": len(df),
                "min_date": min_d,
                "max_date": max_d,
                "is_master": is_master,
            }

            DatabaseRepository.upsert_dataset(db, dataset_meta)
            inserted = DatabaseRepository.bulk_insert_business_records(db, dataset_id, df)
            print(f"   -> Dataset '{dataset_id}': Synced ({len(df)} total rows, {inserted} newly inserted).")

    print("[DONE] Database initialization and data synchronization complete!")


if __name__ == "__main__":
    init_database(seed_existing=True)
