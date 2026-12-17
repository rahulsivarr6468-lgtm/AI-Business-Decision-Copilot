"""API endpoints for Layer 6: SHAP & Explainable AI."""
from fastapi import APIRouter, HTTPException
from pathlib import Path
import pandas as pd

from app.modules.explainability.shap_explainer import ShapExplainer
from app.core.config import settings

router = APIRouter()
_explainer = ShapExplainer(settings.MODEL_ARTIFACTS_DIR)


def _load_df(dataset_id: str) -> pd.DataFrame:
    proc_path = Path(settings.DATA_PROCESSED_DIR) / f"{dataset_id}_processed.csv"
    if not proc_path.exists():
        raise HTTPException(status_code=404, detail=f"Dataset '{dataset_id}' not found.")
    return pd.read_csv(proc_path, parse_dates=["date"] if "date" in pd.read_csv(proc_path, nrows=0).columns else [])


@router.get("/drivers/{dataset_id}")
async def get_model_drivers(dataset_id: str):
    """Returns top SHAP features and segment-level driver attributions."""
    df = _load_df(dataset_id)
    return _explainer.explain_drivers(df)
