import sys
from pathlib import Path
import pytest
from sqlalchemy import text

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.config import settings
from app.database import get_db, SessionLocal
from app.main import health_check

def test_settings_loaded():
    """Verify that settings are loaded correctly from environment."""
    assert settings.DATABASE_URL is not None
    assert "mysql" in settings.DATABASE_URL
    assert settings.APP_PORT == 8000
    assert settings.FASTF1_CACHE_DIR == ".cache/fastf1"

def test_database_connection_select_one():
    """Verify executing SELECT 1 on the database using a session."""
    db_gen = get_db()
    db = next(db_gen)
    try:
        result = db.execute(text("SELECT 1")).scalar()
        assert result == 1
    finally:
        try:
            next(db_gen)
        except StopIteration:
            pass

def test_health_check_endpoint():
    """Verify the health_check endpoint function directly with a real session."""
    db = SessionLocal()
    try:
        response = health_check(db=db)
        assert response["status"] == "healthy"
        assert response["database"] == "connected"
        assert response["result"] == 1
    finally:
        db.close()
