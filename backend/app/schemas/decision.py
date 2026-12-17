"""Decision engine request & response models."""
from pydantic import BaseModel
from typing import List, Dict, Any

class DecisionOption(BaseModel):
    name: str
    expected_roi: float
    risk_level: float
    feasibility: float
    metadata: Dict[str, Any] = {}

class DecisionEvaluationResponse(BaseModel):
    ranked_options: List[Dict[str, Any]]
    best_recommendation: str
    confidence_score: float
