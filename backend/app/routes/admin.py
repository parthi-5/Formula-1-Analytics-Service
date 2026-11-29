import sys
from pathlib import Path
from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.database import get_db
    from scripts.lifecycle_manager import rollover_season, get_current_season_year
except ImportError:
    from backend.app.database import get_db
    from backend.scripts.lifecycle_manager import rollover_season, get_current_season_year

router = APIRouter(prefix="/admin", tags=["Admin & Lifecycle"])
admin_router = router


class RolloverRequest(BaseModel):
    target_year: Optional[int] = Field(None, description="Season year to rollover (auto-detected if None)")
    force: bool = Field(False, description="Bypass uncompleted round check")
    dry_run: bool = Field(False, description="Simulate without mutating DB or CSVs")


class RolloverResponse(BaseModel):
    status: str
    current_year: int
    next_year: int
    message: str
    archival_stats: Dict[str, int]
    rounds_seeded: Optional[int] = None


@router.post("/rollover-season", response_model=RolloverResponse)
def trigger_rollover_season(
    req: RolloverRequest = RolloverRequest(),
    db: Session = Depends(get_db),
) -> RolloverResponse:
    """Automated season lifecycle rollover trigger (N -> N+1).
    Detects current season in MySQL, archives completed data to CSV, resets active state,
    and seeds next season calendar.
    """
    try:
        res = rollover_season(
            db=db,
            target_year=req.target_year,
            force=req.force,
            dry_run=req.dry_run,
        )
        return RolloverResponse(**res)
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Season rollover error: {str(exc)}",
        )
