"""Copilot request & response models."""
from pydantic import BaseModel
from typing import Optional, Dict, Any

class ChatRequest(BaseModel):
    query: str
    session_id: Optional[str] = "default"

class ChatResponse(BaseModel):
    answer: str
    key_metrics: Optional[Dict[str, Any]] = None
    recommended_action: Optional[str] = None
