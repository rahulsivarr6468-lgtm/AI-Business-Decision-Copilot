"""Schemas for Data Ingestion & Pipeline endpoints."""
from pydantic import BaseModel
from typing import Dict, Any, List, Optional


class IngestionPreviewResponse(BaseModel):
    filename: str
    format: str
    size_kb: float
    estimated_rows: int
    columns: List[str]
    column_types: Dict[str, str]
    preview_sample: List[Dict[str, Any]]


class ProcessDatasetResponse(BaseModel):
    dataset_id: str
    raw_rows: int
    processed_rows: int
    columns: List[str]
    column_mapping: Dict[str, str]
    validation: Dict[str, Any]
    cleaning: Dict[str, Any]
    transformation: Dict[str, Any]
    processed_file_path: str
    db_inserted_rows: Optional[int] = 0
    date_range: Optional[Dict[str, Any]] = None
    kpis: Optional[Dict[str, Any]] = None
    categories: Optional[List[Dict[str, Any]]] = None
    regions: Optional[List[Dict[str, Any]]] = None


class DBConnectRequest(BaseModel):
    connection_url: str
    table_name: str
    dataset_id: Optional[str] = None
    limit: Optional[int] = 5000
