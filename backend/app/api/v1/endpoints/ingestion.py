"""API endpoints for Layer 1 & 2: Data Ingestion & Data Pipeline."""
from fastapi import APIRouter, UploadFile, File, HTTPException, Body, Query
from fastapi.responses import Response, StreamingResponse
from pathlib import Path
import tempfile
import io
import pandas as pd
from typing import Dict, Any, List, Optional

from app.modules.ingestion.file_loader import FileDataLoader
from app.modules.pipeline.pipeline_orchestrator import PipelineOrchestrator
from app.schemas.ingestion import IngestionPreviewResponse, ProcessDatasetResponse, DBConnectRequest
from app.modules.ingestion.db_connector import DatabaseConnector

router = APIRouter()
orchestrator = PipelineOrchestrator()


@router.post("/preview", response_model=IngestionPreviewResponse)
async def preview_file(file: UploadFile = File(...)):
    """Pre-inspects an uploaded file to see column names, format, and sample rows."""
    suffix = Path(file.filename).suffix.lower()
    if suffix not in [".csv", ".xlsx", ".xls", ".json"]:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{suffix}'. Supported: .csv, .xlsx, .xls, .json"
        )

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = Path(tmp.name)

    try:
        inspection = FileDataLoader.inspect_file(tmp_path)
        return inspection
    finally:
        if tmp_path.exists():
            tmp_path.unlink()


@router.post("/upload", response_model=ProcessDatasetResponse)
async def upload_and_process(
    file: UploadFile = File(...),
):
    """Uploads a file and immediately runs the end-to-end cleaning and transformation pipeline."""
    suffix = Path(file.filename).suffix.lower()
    if suffix not in [".csv", ".xlsx", ".xls", ".json"]:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{suffix}'. Supported: .csv, .xlsx, .xls, .json"
        )

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = Path(tmp.name)

    try:
        result = orchestrator.process_file(tmp_path)
        from app.modules.pipeline.data_trainer import DataTrainer
        from app.modules.analytics.kpi_calculator import AnalyticsEngine
        processed_file = orchestrator.processed_dir / f"{result['dataset_id']}_processed.csv"
        if processed_file.exists():
            df_proc = pd.read_csv(processed_file, parse_dates=["date"] if "date" in pd.read_csv(processed_file, nrows=0).columns else [])
            result["date_range"] = DataTrainer.get_dataset_date_range(df_proc)
            result["kpis"] = AnalyticsEngine.compute_summary(df_proc)
            result["categories"] = AnalyticsEngine.compute_category_breakdown(df_proc)[:3]
            result["regions"] = AnalyticsEngine.compute_region_breakdown(df_proc)[:3]
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        import logging
        import traceback
        logging.getLogger(__name__).error(f"Upload endpoint failure: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Pipeline error: {str(e)}")
    finally:
        if tmp_path.exists():
            tmp_path.unlink()


@router.post("/merge-and-train/{dataset_id}")
async def merge_and_train_dataset(dataset_id: str):
    """Merges the uploaded dataset with historical master data and retrains the XGBoost model."""
    from app.modules.pipeline.data_trainer import DataTrainer
    try:
        res = DataTrainer.merge_and_train(dataset_id)
        return res
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training error: {str(e)}")


@router.get("/datasets", response_model=List[Dict[str, Any]])
async def list_datasets():
    """Lists all processed datasets available in the platform."""
    return orchestrator.list_processed_datasets()


@router.get("/datasets-management")
async def list_datasets_management():
    """Lists all datasets with rich status flags for Dataset Management under Settings."""
    try:
        from app.db.session import get_db_context
        from app.db.models import Dataset, ModelRegistry
        with get_db_context() as db:
            datasets = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
            active_model = db.query(ModelRegistry).filter(ModelRegistry.is_active == True).first()
            active_model_dataset_id = active_model.dataset_id if active_model else "sample_sales"
            active_is_stale = bool(active_model.metrics.get("is_stale", False)) if (active_model and active_model.metrics) else False

            result = []
            for d in datasets:
                # Check status
                status = "Processed" if d.row_count and d.row_count > 0 else "Ready"

                # Check if this dataset is master
                is_master = bool(d.is_master or d.id == "sample_sales")

                # Training and model status
                is_active_model_corpus = (d.id == active_model_dataset_id)

                # All registered datasets can be deleted by explicit user action
                result.append({
                    "dataset_id": d.id,
                    "name": d.name or d.filename or d.id,
                    "filename": d.filename or f"{d.id}.csv",
                    "file_format": d.file_format or ".csv",
                    "row_count": d.row_count or 0,
                    "min_date": str(d.min_date) if d.min_date else None,
                    "max_date": str(d.max_date) if d.max_date else None,
                    "date_range": f"{d.min_date} to {d.max_date}" if (d.min_date and d.max_date) else None,
                    "is_master": is_master,
                    "status": status,
                    "is_active_model_corpus": is_active_model_corpus,
                    "active_model_stale": active_is_stale,
                    "can_delete": True,
                    "created_at": d.created_at.isoformat() if d.created_at else None,
                })
            return result
    except Exception as e:
        # Fallback to filesystem
        base_list = orchestrator.list_processed_datasets()
        return [
            {
                **item,
                "status": "Processed",
                "can_delete": True,
                "is_active_model_corpus": (item.get("dataset_id") == "sample_sales"),
            }
            for item in base_list
        ]


@router.get("/datasets/{dataset_id}/preview")
async def preview_dataset_records(dataset_id: str, limit: int = 15):
    """Provides a safe limited preview of the dataset rows, schema, and column types."""
    from app.core.config import settings
    # 1. Try disk raw file for original column fidelity
    raw_path = Path(settings.DATA_RAW_DIR) / f"{dataset_id}_raw.csv"
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"

    df = None
    source_type = "raw"
    if raw_path.exists():
        try:
            df = pd.read_csv(raw_path, nrows=limit)
        except Exception:
            pass

    if df is None and proc_path.exists():
        try:
            df = pd.read_csv(proc_path, nrows=limit)
            source_type = "processed"
        except Exception:
            pass

    if df is None:
        try:
            from app.db.session import get_db_context
            from app.db.repository import DatabaseRepository
            with get_db_context() as db:
                df_full = DatabaseRepository.get_dataset_dataframe(db, dataset_id)
                if not df_full.empty:
                    df = df_full.head(limit)
                    source_type = "database"
        except Exception:
            pass

    if df is None or df.empty:
        raise HTTPException(status_code=404, detail="Dataset records could not be loaded for preview.")

    # Calculate column types safely
    column_types = {col: str(dtype) for col, dtype in df.dtypes.items()}

    # Get total row count
    total_rows = len(df)
    try:
        from app.db.session import get_db_context
        from app.db.repository import DatabaseRepository
        with get_db_context() as db:
            ds = DatabaseRepository.get_dataset(db, dataset_id)
            if ds and ds.row_count:
                total_rows = ds.row_count
    except Exception:
        pass

    return {
        "dataset_id": dataset_id,
        "source_type": source_type,
        "total_rows": total_rows,
        "columns": list(df.columns),
        "column_types": column_types,
        "preview_rows": df.fillna("").to_dict(orient="records"),
    }


def _load_cleaned_dataset_df(dataset_id: str) -> pd.DataFrame:
    """Helper to load cleaned, processed records for any dataset (uploaded or master)."""
    from app.core.config import settings
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
    if proc_path.exists():
        try:
            return pd.read_csv(proc_path)
        except Exception:
            pass

    # Database fallback
    try:
        from app.db.session import get_db_context
        from app.db.repository import DatabaseRepository
        with get_db_context() as db:
            df = DatabaseRepository.get_dataset_dataframe(db, dataset_id)
            if not df.empty:
                return df
    except Exception:
        pass

    raise HTTPException(status_code=404, detail=f"Cleaned records for dataset '{dataset_id}' not found.")


@router.get("/datasets/{dataset_id}/download-cleaned")
async def download_cleaned_dataset(dataset_id: str):
    """Downloads the full cleaned and processed CSV for a specific dataset."""
    df = _load_cleaned_dataset_df(dataset_id)
    csv_buffer = io.StringIO()
    df.to_csv(csv_buffer, index=False)
    csv_bytes = csv_buffer.getvalue().encode("utf-8")

    filename = f"cleaned_{dataset_id}.csv" if dataset_id != "sample_sales" else "master_dataset_cleaned.csv"
    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/export/monthly")
async def export_monthly_dataset(
    dataset_id: str = Query(..., description="Target dataset ID or 'sample_sales' for master"),
    year: int = Query(..., ge=2000, le=2100, description="Year to export (e.g. 2026)"),
    month: int = Query(..., ge=1, le=12, description="Month to export (1-12)"),
):
    """Exports cleaned, processed records for a specific calendar month and year from either an uploaded dataset or master."""
    df = _load_cleaned_dataset_df(dataset_id)

    # Detect date column
    date_col = None
    for candidate in ["date", "order_date", "timestamp", "transaction_date"]:
        if candidate in df.columns:
            date_col = candidate
            break

    if not date_col:
        raise HTTPException(status_code=400, detail="Dataset does not contain a recognizable date column for monthly export.")

    # Parse dates safely
    df_dates = pd.to_datetime(df[date_col], errors="coerce")

    # Filter by year and month
    mask = (df_dates.dt.year == year) & (df_dates.dt.month == month)
    monthly_df = df[mask].copy()

    if monthly_df.empty:
        raise HTTPException(
            status_code=404,
            detail=f"No records found for {year}-{month:02d} in dataset '{dataset_id}'."
        )

    # Generate CSV response
    csv_buffer = io.StringIO()
    monthly_df.to_csv(csv_buffer, index=False)
    csv_bytes = csv_buffer.getvalue().encode("utf-8")

    prefix = "master_dataset" if dataset_id in ["sample_sales", "master"] else f"cleaned_{dataset_id}"
    filename = f"{prefix}_{year}_{month:02d}.csv"

    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.delete("/datasets/{dataset_id}")
async def delete_dataset(dataset_id: str):
    """Safely and permanently deletes an uploaded dataset or sample_sales.
    Cleans up associated business records and files, and marks active models as requiring retraining.
    """
    deleted_rows = 0
    dataset_name = dataset_id

    # 1. Database Transaction Deletion
    try:
        from app.db.session import get_db_context
        from app.db.repository import DatabaseRepository
        with get_db_context() as db:
            res = DatabaseRepository.delete_dataset(db, dataset_id)
            if not res.get("found"):
                # If not found in DB, check if files exist on disk before 404
                pass
            else:
                deleted_rows = res.get("deleted_rows", 0)
                dataset_name = res.get("name") or res.get("filename") or dataset_id
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        import logging
        logging.getLogger(__name__).error(f"Error during DB deletion of dataset {dataset_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to delete dataset from database: {str(e)}")

    # 2. File Storage Cleanup
    from app.core.config import settings
    cleaned_files = []
    file_patterns = [
        (settings.DATA_RAW_DIR, f"{dataset_id}_raw*"),
        (settings.DATA_RAW_DIR, f"{dataset_id}.*"),
        (settings.DATA_PROCESSED_DIR, f"{dataset_id}_processed*"),
        (settings.DATA_PROCESSED_DIR, f"{dataset_id}_meta*"),
    ]
    if dataset_id == "sample_sales":
        file_patterns.append((settings.DATA_RAW_DIR, "sales_data_sample.csv"))

    for folder, pattern in file_patterns:
        p = Path(folder)
        if p.exists():
            for f in p.glob(pattern):
                try:
                    f.unlink()
                    cleaned_files.append(f.name)
                except Exception as file_err:
                    import logging
                    logging.getLogger(__name__).warning(f"Could not remove file {f}: {file_err}")

    if deleted_rows == 0 and len(cleaned_files) == 0:
        # Check if dataset existed at all
        raise HTTPException(status_code=404, detail=f"Dataset '{dataset_id}' not found.")

    return {
        "status": "success",
        "message": f"Dataset '{dataset_name}' ({dataset_id}) was successfully deleted.",
        "dataset_id": dataset_id,
        "deleted_records": deleted_rows,
        "cleaned_files": cleaned_files,
        "model_retrain_recommended": True,
    }


@router.get("/datasets/{dataset_id}")
async def get_dataset_details(dataset_id: str):
    """Fetches details, schema, and preview of a specific processed dataset from database."""
    try:
        from app.db.session import get_db_context
        from app.db.repository import DatabaseRepository
        with get_db_context() as db:
            ds = DatabaseRepository.get_dataset(db, dataset_id)
            df = DatabaseRepository.get_dataset_dataframe(db, dataset_id)
            if ds is not None and not df.empty:
                return {
                    "metadata": {
                        "dataset_id": ds.id,
                        "name": ds.name,
                        "filename": ds.filename,
                        "row_count": ds.row_count,
                        "min_date": str(ds.min_date) if ds.min_date else None,
                        "max_date": str(ds.max_date) if ds.max_date else None,
                        "is_master": ds.is_master,
                    },
                    "sample_rows": df.head(10).to_dict(orient="records"),
                    "total_rows": len(df),
                    "columns": list(df.columns),
                }
    except Exception:
        pass

    # Disk file fallback
    processed_file = orchestrator.processed_dir / f"{dataset_id}_processed.csv"
    meta_file = orchestrator.processed_dir / f"{dataset_id}_meta.json"

    if not processed_file.exists():
        raise HTTPException(status_code=404, detail="Dataset not found.")

    df = pd.read_csv(processed_file)
    meta = {}
    if meta_file.exists():
        import json
        with open(meta_file, "r", encoding="utf-8") as f:
            meta = json.load(f)

    return {
        "metadata": meta,
        "sample_rows": df.head(10).to_dict(orient="records"),
        "total_rows": len(df),
        "columns": list(df.columns),
    }
