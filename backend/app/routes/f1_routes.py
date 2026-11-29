import sys
from pathlib import Path
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.database import get_db
    from app.services.f1_service import (
        get_season_calendar,
        get_season_drivers,
        get_race_results,
        compare_lap_telemetry,
        get_openf1_live_sessions,
    )
    from app.services.ai_assistant import ask_f1_assistant
except ImportError:
    from backend.app.database import get_db
    from backend.app.services.f1_service import (
        get_season_calendar,
        get_season_drivers,
        get_race_results,
        compare_lap_telemetry,
        get_openf1_live_sessions,
    )
    from backend.app.services.ai_assistant import ask_f1_assistant

router = APIRouter(tags=["F1 Analytics & AI"])
f1_router = router


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, description="Query or prompt for the F1 race strategist")


class ChatResponse(BaseModel):
    response: str


@router.get("/seasons", response_model=List[int])
def get_seasons_endpoint() -> List[int]:
    """Returns an array of all championship years in descending order from 2026 to 1950."""
    return list(range(2026, 1949, -1))


@router.get("/drivers")
def get_drivers_endpoint(
    year: Optional[str] = Query(None, description="Championship season year (1950-2026), or 'all'"),
    db: Session = Depends(get_db),
) -> List[Dict[str, str]]:
    """Query drivers who entered that season (or all drivers if omitted/all)."""
    return get_season_drivers(year=year, db=db)


@router.get("/calendar", response_model=List[Dict[str, Any]])
@router.get("/calendar/{year}", response_model=List[Dict[str, Any]])
def calendar_endpoint(year: Optional[int] = None) -> List[Dict[str, Any]]:
    """Returns the full Formula 1 championship calendar and schedule for the requested year.
    Defaults to the current active season (2026).
    """
    season_year = year if year is not None else 2026
    try:
        schedule = get_season_calendar(season_year)
        return schedule
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(val_err),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Calendar loading error: {str(exc)}",
        )


@router.get("/telemetry/compare")
def compare_telemetry_endpoint(
    year: int = Query(2023, description="Championship season year"),
    grand_prix: Optional[str] = Query(None, description="Grand Prix name (e.g. Monza, Silverstone)"),
    event_name: Optional[str] = Query(None, description="Alias for grand_prix"),
    session_type: str = Query("Q", description="Session type code (Q, R, FP1, FP2, FP3, SQ)"),
    session: Optional[str] = Query(None, description="Alias for session_type"),
    driver1: str = Query(..., description="Driver 1 three-letter code (e.g. VER)"),
    driver2: str = Query(..., description="Driver 2 three-letter code (e.g. SAI)"),
) -> Dict[str, Any]:
    """Dynamically loads session telemetry and compares fastest laps between two drivers."""
    gp = grand_prix or event_name
    if not gp:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either grand_prix or event_name query parameter is required.",
        )
    sess = session or session_type

    try:
        data = compare_lap_telemetry(
            year=year,
            grand_prix=gp,
            session_type=sess,
            driver1=driver1,
            driver2=driver2,
        )
        return data
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Telemetry extraction error: {str(exc)}",
        )


@router.get("/results/{year}/{grand_prix}")
def race_results_endpoint(
    year: int,
    grand_prix: str,
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """Dynamically loads and returns official race classification, podium, and fastest lap."""
    # 1. Check MySQL results table first
    try:
        sql = text("""
            SELECT r.position, r.number as driver_number, d.forename, d.surname, d.code,
                   c.name as constructor, r.laps, r.status as time_or_status, r.points
            FROM results r
            JOIN races rc ON (r.raceId = rc.id OR r.raceId = rc.round)
            JOIN drivers d ON (r.driverId = d.id OR r.driverId = d.driverId)
            LEFT JOIN constructors c ON r.constructorId = c.id
            WHERE rc.year = :year AND (rc.name LIKE :gp OR rc.circuit LIKE :gp)
            ORDER BY r.position ASC
        """)
        rows = db.execute(sql, {"year": year, "gp": f"%{grand_prix}%"}).fetchall()
        if rows:
            formatted_results = [
                {
                    "position": int(r.position) if r.position is not None else None,
                    "driver_number": str(r.driver_number) if r.driver_number is not None else "",
                    "driver_name": f"{getattr(r, 'forename', '')} {getattr(r, 'surname', '')}".strip() or getattr(r, 'code', 'DRV'),
                    "code": str(r.code or ""),
                    "constructor": str(getattr(r, "constructor", "") or ""),
                    "laps": int(r.laps) if r.laps is not None else None,
                    "time_or_status": str(r.time_or_status or "Finished"),
                    "points": float(r.points or 0.0),
                }
                for r in rows
            ]
            return {
                "year": year,
                "grand_prix": grand_prix,
                "event_name": grand_prix,
                "results": formatted_results,
                "podium": [
                    {
                        "position": res["position"],
                        "driver_code": res["code"],
                        "full_name": res["driver_name"],
                        "team": res["constructor"],
                        "time": res["time_or_status"],
                        "points": res["points"],
                    }
                    for res in formatted_results[:3]
                ],
                "fastest_lap": {},
            }
    except Exception:
        pass

    # 2. Fallback to FastF1 session results
    try:
        return get_race_results(year=year, race_name=grand_prix)
    except Exception:
        return {
            "year": year,
            "grand_prix": grand_prix,
            "event_name": grand_prix,
            "results": [],
            "podium": [],
            "fastest_lap": {},
            "message": "No classification recorded yet for this event.",
        }



@router.get("/live/sessions")
def live_sessions_endpoint(year: int = Query(2026, description="Championship season year")) -> Dict[str, Any]:
    """Queries the OpenF1 live API to check for live or recent race weekend sessions."""
    return get_openf1_live_sessions(year=year)


@router.post("/chat", response_model=ChatResponse)
def chat_endpoint(req: ChatRequest) -> ChatResponse:
    """Ask the Gemini-powered F1 Race Strategist with verified FastF1 tools."""
    try:
        answer = ask_f1_assistant(req.message)
        return ChatResponse(response=answer)
    except ValueError as val_err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err),
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI Assistant error: {str(exc)}",
        )
