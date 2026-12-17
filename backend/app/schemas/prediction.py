"""Prediction schemas."""
from pydantic import BaseModel
from typing import List

class ForecastRequest(BaseModel):
    target_metric: str
    horizon_days: int = 30
