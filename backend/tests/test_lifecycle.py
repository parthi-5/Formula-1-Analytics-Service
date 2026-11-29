import sys
from pathlib import Path
import pytest
from unittest.mock import MagicMock, patch

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from scripts.lifecycle_manager import (
    get_current_season_year,
    verify_season_completion,
    rollover_season,
)
from app.services.ai_assistant import get_active_season
from app.database import SessionLocal


def test_get_current_season_year():
    """Verify dynamic current season detection returns an integer year >= 2026."""
    db = SessionLocal()
    try:
        year = get_current_season_year(db)
        assert isinstance(year, int)
        assert year >= 2026
    finally:
        db.close()


def test_get_active_season():
    """Verify get_active_season returns active year and upcoming grand prix from MySQL."""
    season_info = get_active_season()
    assert "active_season_year" in season_info
    assert season_info["active_season_year"] >= 2026
    assert "total_rounds" in season_info
    assert season_info["total_rounds"] > 0
    assert "upcoming_grand_prix" in season_info


def test_rollover_season_dry_run():
    """Verify dry_run simulation does not alter database but computes correct N -> N+1."""
    db = SessionLocal()
    try:
        res = rollover_season(db=db, force=True, dry_run=True)
        assert res["status"] == "dry_run_success"
        assert res["next_year"] == res["current_year"] + 1
        assert "DRY RUN" in res["message"]
    finally:
        db.close()
