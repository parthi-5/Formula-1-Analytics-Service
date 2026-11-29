import sys
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.config import settings
    from app.database import engine, Base, get_db
    import app.models.f1_models  # Register models with Base.metadata
    from app.routes.f1_routes import f1_router
    from app.routes.admin import admin_router
except ImportError:
    from backend.app.config import settings
    from backend.app.database import engine, Base, get_db
    import backend.app.models.f1_models
    from backend.app.routes.f1_routes import f1_router
    from backend.app.routes.admin import admin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager that initializes database tables on startup."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Formula 1 Analytics Service",
    description="F1 telemetry and statistics service powered by FastAPI, SQLAlchemy, FastF1, and Gemini",
    version="1.0.0",
    lifespan=lifespan,
)

origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(f1_router, prefix="/api")
app.include_router(admin_router, prefix="/api")


@app.get("/")
def root():
    return {
        "service": "Formula 1 Analytics Service",
        "status": "online",
        "docs_url": "/docs",
        "api_endpoints": {
            "calendar": "/api/calendar/2026",
            "telemetry_compare": "/api/telemetry/compare?year=2023&grand_prix=Monza&session_type=Q&driver1=SAI&driver2=VER",
            "live_sessions": "/api/live/sessions?year=2026",
            "chat": "/api/chat",
            "health": "/health",
        },
    }


@app.get("/health", status_code=status.HTTP_200_OK)
def health_check(db: Session = Depends(get_db)):
    """Health check endpoint to verify service and database connectivity."""
    try:
        result = db.execute(text("SELECT 1")).scalar()
        if result == 1:
            return {
                "status": "healthy",
                "database": "connected",
                "check": "SELECT 1",
                "result": result,
            }
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unexpected response from database query",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database connectivity failed: {str(exc)}",
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.APP_PORT, reload=True)
