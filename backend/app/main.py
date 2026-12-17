"""FastAPI application entry point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.api import api_router

from contextlib import asynccontextmanager
from app.db.init_db import init_database

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        init_database(seed_existing=True)
    except Exception as e:
        import logging
        logging.getLogger(__name__).warning(f"Database auto-init notice: {e}")
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health")
def health_check():
    db_ok = False
    try:
        from app.db.session import engine
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        pass
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "database": "connected" if db_ok else "disconnected",
        "database_url": settings.get_database_url().split("@")[-1] if "@" in settings.get_database_url() else settings.get_database_url(),
    }
