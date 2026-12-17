"""Central router collecting all v1 endpoint routes."""
from fastapi import APIRouter
from app.api.v1.endpoints import (
    ingestion, analytics, prediction, explainability, copilot, decision, feedback, decision_flow, product_summary
)

api_router = APIRouter()
api_router.include_router(ingestion.router, prefix="/ingestion", tags=["1. Ingestion"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["3. Analytics"])
api_router.include_router(prediction.router, prefix="/prediction", tags=["5. Prediction"])
api_router.include_router(explainability.router, prefix="/explainability", tags=["6. Explainability"])
api_router.include_router(copilot.router, prefix="/copilot", tags=["7. Copilot"])
api_router.include_router(decision.router, prefix="/decision", tags=["8. Decision Engine"])
api_router.include_router(decision_flow.router, prefix="/decision-flow", tags=["5-Stage Decision Flow"])
api_router.include_router(feedback.router, prefix="/feedback", tags=["10. Feedback Loop"])
api_router.include_router(product_summary.router, prefix="/analytics", tags=["9. Product Performance"])
