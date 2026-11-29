import sys
import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional
from google import genai
from google.genai import types
from sqlalchemy import text

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.config import settings
    from app.database import SessionLocal
    from app.models.f1_models import Race
    from app.services.f1_service import (
        get_season_calendar as _f1_get_season_calendar,
        get_race_results as _f1_get_race_results,
        compare_lap_telemetry as _f1_compare_lap_telemetry,
        get_openf1_live_sessions as _f1_get_openf1_live_sessions,
    )
except ImportError:
    from backend.app.config import settings
    from backend.app.database import SessionLocal
    from backend.app.models.f1_models import Race
    from backend.app.services.f1_service import (
        get_season_calendar as _f1_get_season_calendar,
        get_race_results as _f1_get_race_results,
        compare_lap_telemetry as _f1_compare_lap_telemetry,
        get_openf1_live_sessions as _f1_get_openf1_live_sessions,
    )

# Initialize Gemini Client with API key from settings
try:
    client = genai.Client(api_key=settings.GEMINI_API_KEY)
except Exception:
    client = None


def get_active_season() -> Dict[str, Any]:
    """Query MySQL database to return the active championship season year and the next upcoming Grand Prix.

    Returns:
        Dictionary containing current active year, total rounds, and next upcoming race details (round, name, circuit, date).
    """
    db = SessionLocal()
    try:
        today = datetime.date.today()
        # Find active year from races table
        max_year = db.execute(text("SELECT MAX(year) FROM races WHERE is_archived = FALSE")).scalar()
        if not max_year:
            max_year = db.execute(text("SELECT MAX(year) FROM races")).scalar() or datetime.date.today().year

        active_year = int(max_year)
        total_rounds = db.query(Race).filter(Race.year == active_year).count()

        # Find next upcoming race
        upcoming = (
            db.query(Race)
            .filter(Race.year == active_year, Race.date >= today, Race.is_archived == False)
            .order_by(Race.round.asc())
            .first()
        )

        upcoming_info = None
        if upcoming:
            upcoming_info = {
                "round": upcoming.round,
                "name": upcoming.name,
                "circuit": upcoming.circuit,
                "date": str(upcoming.date) if upcoming.date else None,
            }

        return {
            "active_season_year": active_year,
            "total_rounds": total_rounds,
            "upcoming_grand_prix": upcoming_info,
        }
    finally:
        db.close()


def get_calendar(year: int = 2026) -> List[Dict[str, Any]]:
    """Retrieve the official Formula 1 championship calendar and schedule for any season up to 2026.

    Args:
        year: Championship season year (e.g., 2023, 2024, 2025, 2026). Defaults to 2026.

    Returns:
        List of Grand Prix rounds with round_number, event_name, country, location, and event_date.
    """
    full_calendar = _f1_get_season_calendar(year=year)
    return [
        {
            "round_number": r.get("round_number"),
            "event_name": r.get("event_name"),
            "country": r.get("country"),
            "location": r.get("location"),
            "event_date": r.get("event_date"),
        }
        for r in full_calendar
    ]


def get_race_results(year: int, event_name: str) -> Dict[str, Any]:
    """Fetch official Formula 1 race results including podium finishers (P1, P2, P3) and fastest lap.

    Args:
        year: Championship season year (e.g., 2023, 2024, 2026).
        event_name: Name of the Grand Prix, circuit, or round (e.g., 'Monza', 'Melbourne', 'Silverstone', 'Bahrain').

    Returns:
        Dictionary containing event info, podium finishers (1st, 2nd, 3rd with driver, team, time, points), and fastest lap.
    """
    return _f1_get_race_results(year=year, race_name=event_name)


def compare_lap_telemetry(
    year: int, event_name: str, session: str, driver1: str, driver2: str
) -> Dict[str, Any]:
    """Compare fastest lap telemetry between two Formula 1 drivers, extracting speed, throttle, distance, and lap time deltas.

    Args:
        year: Championship season year (e.g., 2023, 2024, 2026).
        event_name: Grand Prix name or round (e.g., 'Monza', 'Silverstone', 'Spa', 'Bahrain').
        session: Session type code: 'Q' for Qualifying, 'R' for Race, 'FP1', 'FP2', 'FP3', or 'SQ'.
        driver1: Three-letter driver abbreviation (e.g., 'VER', 'HAM', 'LEC', 'SAI', 'NOR', 'PIA').
        driver2: Three-letter driver abbreviation for comparison.

    Returns:
        Summary dictionary containing individual lap times, top speeds, lap time delta, and faster driver.
    """
    res = _f1_compare_lap_telemetry(
        year=year,
        event_name=event_name,
        session=session,
        driver1=driver1,
        driver2=driver2,
    )
    return {
        "year": res.get("year"),
        "grand_prix": res.get("grand_prix"),
        "session_type": res.get("session_type"),
        "faster_driver": res.get("faster_driver"),
        "lap_time_delta_sec": res.get("lap_time_delta_sec"),
        "driver1": {
            "code": res.get("driver1", {}).get("code"),
            "lap_time": res.get("driver1", {}).get("lap_time"),
            "lap_time_sec": res.get("driver1", {}).get("lap_time_sec"),
            "top_speed_kmh": res.get("driver1", {}).get("top_speed_kmh"),
        },
        "driver2": {
            "code": res.get("driver2", {}).get("code"),
            "lap_time": res.get("driver2", {}).get("lap_time"),
            "lap_time_sec": res.get("driver2", {}).get("lap_time_sec"),
            "top_speed_kmh": res.get("driver2", {}).get("top_speed_kmh"),
        },
    }


def ask_f1_assistant(prompt: str) -> str:
    """Answers F1 telemetry, race, calendar, and active season queries using Gemini 2.5 Flash and verified tools.

    Args:
        prompt: User's question or instruction regarding F1 telemetry, race results, calendar, or driver comparisons.

    Returns:
        Text response generated by Gemini incorporating tool call results.
    """
    global client
    if client is None:
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is not configured in settings or .env file.")
        client = genai.Client(api_key=settings.GEMINI_API_KEY)

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                tools=[get_active_season, get_calendar, get_race_results, compare_lap_telemetry],
                system_instruction=(
                    "You are an expert F1 Race Strategist. Always call the provided tools to query "
                    "verified active season details, FastF1 calendar schedules, telemetry, and race results before answering. "
                    "Never guess lap times or race outcomes."
                ),
            ),
        )
        return response.text or "No response generated."
    except Exception as exc:
        try:
            fallback = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction="You are an expert F1 Race Strategist. Assist the user with Formula 1 analysis."
                ),
            )
            return fallback.text or str(exc)
        except Exception:
            raise exc
