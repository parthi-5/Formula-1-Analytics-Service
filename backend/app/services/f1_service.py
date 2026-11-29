import os
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional
import pandas as pd
import numpy as np
import requests
import fastf1
import fastf1.utils
from fastf1.ergast import Ergast
from sqlalchemy import text

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.config import settings
except ImportError:
    from backend.app.config import settings

# Configure FastF1 cache directory
cache_path = Path(settings.FASTF1_CACHE_DIR)
if not cache_path.is_absolute():
    # Resolve relative to project root
    cache_path = Path(__file__).resolve().parent.parent.parent.parent / settings.FASTF1_CACHE_DIR

os.makedirs(cache_path, exist_ok=True)
fastf1.Cache.enable_cache(str(cache_path))


def get_season_calendar(year: int = 2026) -> List[Dict[str, Any]]:
    """Uses fastf1.get_event_schedule(year) to return the full season calendar.

    Args:
        year: Championship season year (default: 2026).

    Returns:
        List of dictionaries with RoundNumber, EventName, Country, Location, EventDate,
        and Session1..Session5 names and dates.
    """
    try:
        schedule = fastf1.get_event_schedule(year)
    except Exception as exc:
        raise ValueError(f"Could not load event schedule for year {year}: {exc}") from exc

    calendar: List[Dict[str, Any]] = []

    def format_date(val: Any) -> Optional[str]:
        if pd.isna(val) or val is None:
            return None
        if hasattr(val, "strftime"):
            return val.strftime("%Y-%m-%d %H:%M:%S")
        return str(val)

    for _, row in schedule.iterrows():
        round_num = row.get("RoundNumber")
        round_val = int(round_num) if pd.notna(round_num) else 0

        event_date = row.get("EventDate")
        event_date_str = (
            event_date.strftime("%Y-%m-%d")
            if pd.notna(event_date) and hasattr(event_date, "strftime")
            else (str(event_date) if pd.notna(event_date) else None)
        )

        item = {
            "round_number": round_val,
            "event_name": str(row.get("EventName", "")),
            "official_event_name": str(row.get("OfficialEventName", "")),
            "country": str(row.get("Country", "")),
            "location": str(row.get("Location", "")),
            "event_date": event_date_str,
            "event_format": str(row.get("EventFormat", "conventional")),
            "session1": str(row.get("Session1", "")) if pd.notna(row.get("Session1")) else None,
            "session1_date": format_date(row.get("Session1DateUtc") or row.get("Session1Date")),
            "session2": str(row.get("Session2", "")) if pd.notna(row.get("Session2")) else None,
            "session2_date": format_date(row.get("Session2DateUtc") or row.get("Session2Date")),
            "session3": str(row.get("Session3", "")) if pd.notna(row.get("Session3")) else None,
            "session3_date": format_date(row.get("Session3DateUtc") or row.get("Session3Date")),
            "session4": str(row.get("Session4", "")) if pd.notna(row.get("Session4")) else None,
            "session4_date": format_date(row.get("Session4DateUtc") or row.get("Session4Date")),
            "session5": str(row.get("Session5", "")) if pd.notna(row.get("Session5")) else None,
            "session5_date": format_date(row.get("Session5DateUtc") or row.get("Session5Date")),
        }
        calendar.append(item)

    return calendar


def get_season_drivers(year: Optional[Any] = None, db: Any = None) -> List[Dict[str, str]]:
    """Returns all drivers for the given championship season (1950-2026) or all drivers.

    1. Checks MySQL drivers & results for the requested year.
    2. Falls back to fastf1 Ergast database for complete multi-era driver rosters.
    """
    season_val = str(year).strip() if year is not None else ""
    is_all = not season_val or season_val.lower() == "all"
    season_int = int(season_val) if season_val.isdigit() else 2026

    # 1. Try MySQL database first
    if db is not None:
        try:
            if not is_all:
                sql = text("""
                    SELECT DISTINCT d.code, d.forename, d.surname, d.full_name, d.driverId, d.id
                    FROM drivers d
                    JOIN results res ON (d.id = res.driverId OR d.driverId = res.driverId)
                    JOIN races r ON res.raceId = r.id
                    WHERE r.year = :year
                    ORDER BY d.surname ASC, d.full_name ASC
                """)
                rows = db.execute(sql, {"year": season_int}).fetchall()
            else:
                sql = text("SELECT DISTINCT code, forename, surname, driverId FROM drivers ORDER BY surname ASC")
                rows = db.execute(sql).fetchall()

            if rows:
                drivers: List[Dict[str, str]] = []
                for r in rows:
                    code = getattr(r, "code", None)
                    fname = getattr(r, "forename", "") or ""
                    sname = getattr(r, "surname", "") or ""
                    fullname = getattr(r, "full_name", "") or f"{fname} {sname}".strip()
                    final_code = code or (sname[:3].upper() if sname else fullname[:3].upper())
                    drivers.append({"code": final_code, "name": fullname or final_code})
                if drivers:
                    return drivers
        except Exception:
            pass

    # 2. Query Ergast API for the requested season
    try:
        ergast = Ergast()
        df = ergast.get_driver_info(season=season_int)
        if df is not None and not df.empty:
            drivers_list: List[Dict[str, str]] = []
            for _, row in df.iterrows():
                fname = str(row.get("givenName") or "").strip()
                sname = str(row.get("familyName") or "").strip()
                name = f"{fname} {sname}".strip()
                code = row.get("driverCode")
                if pd.isna(code) or not code:
                    code = sname[:3].upper() if sname else (name[:3].upper() if name else "DRV")
                drivers_list.append({"code": str(code), "name": name or str(code)})

            # Deduplicate by code
            seen = set()
            deduped = []
            for d in drivers_list:
                if d["code"] not in seen:
                    seen.add(d["code"])
                    deduped.append(d)
            if deduped:
                return deduped
    except Exception:
        pass

    # 3. Fallback popular drivers list if offline or unavailable
    return [
        {"code": "VER", "name": "Max Verstappen"},
        {"code": "SAI", "name": "Carlos Sainz"},
        {"code": "LEC", "name": "Charles Leclerc"},
        {"code": "HAM", "name": "Lewis Hamilton"},
        {"code": "NOR", "name": "Lando Norris"},
        {"code": "PIA", "name": "Oscar Piastri"},
        {"code": "RUS", "name": "George Russell"},
        {"code": "ALO", "name": "Fernando Alonso"},
    ]


def get_race_results(year: int, race_name: str) -> Dict[str, Any]:
    """Dynamically loads the FastF1 session on-demand and returns podium finishers, classification, and fastest lap.

    Args:
        year: Championship season year (e.g., 2023, 2024, 2026).
        race_name: Grand Prix name, round number, or location (e.g., 'Monza', 'Melbourne', 'Silverstone').

    Returns:
        Dictionary containing race event info, full classification results, top 3 podium finishers, and fastest lap data.
    """
    try:
        session = fastf1.get_session(year, race_name, "R")
        session.load(telemetry=False, weather=False, messages=False)
    except Exception as exc:
        raise ValueError(
            f"Could not load race session for {year} '{race_name}'. "
            f"If this race is in the future or in progress, session results may not yet be available: {exc}"
        ) from exc

    # Extract full race classification results
    classification: List[Dict[str, Any]] = []
    podium: List[Dict[str, Any]] = []

    if hasattr(session, "results") and not session.results.empty:
        results_df = session.results.sort_values(by="Position")
        for _, row in results_df.iterrows():
            pos = row.get("Position")
            pos_val = int(pos) if pd.notna(pos) else None

            num = row.get("DriverNumber")
            driver_num_str = str(int(num)) if pd.notna(num) and str(num).replace(".0", "").isdigit() else str(num or "")

            fname = str(row.get("FullName") or row.get("BroadcastName") or "").strip()
            code = str(row.get("Abbreviation") or "").strip()
            if not code and fname:
                parts = fname.split()
                code = parts[-1][:3].upper() if parts else "DRV"

            team = str(row.get("TeamName") or "").strip()
            laps = row.get("Laps")
            laps_val = int(laps) if pd.notna(laps) else None

            status_val = str(row.get("Status") or "").strip()
            time_val = row.get("Time")
            time_str = str(time_val) if pd.notna(time_val) else None

            # Format time_or_status (standard F1 gap / status format)
            if status_val and status_val != "Finished":
                time_or_status = status_val
            elif time_val is not None and pd.notna(time_val):
                try:
                    if hasattr(time_val, "total_seconds"):
                        tot_sec = time_val.total_seconds()
                        if pos_val == 1 or tot_sec > 600:
                            h = int(tot_sec // 3600)
                            m = int((tot_sec % 3600) // 60)
                            s = tot_sec % 60
                            time_or_status = f"{h}:{m:02d}:{s:06.3f}" if h > 0 else f"{m}:{s:06.3f}"
                        else:
                            time_or_status = f"+{tot_sec:.3f}s"
                    else:
                        time_or_status = str(time_val)
                except Exception:
                    time_or_status = str(time_val)
            else:
                time_or_status = status_val or "Finished"

            points = row.get("Points")
            points_val = float(points) if pd.notna(points) else 0.0

            driver_entry = {
                "position": pos_val,
                "driver_number": driver_num_str,
                "driver_name": fname or code,
                "code": code,
                "constructor": team,
                "laps": laps_val,
                "time_or_status": time_or_status,
                "points": points_val,
            }
            classification.append(driver_entry)

        # Top 3 podium finishers
        for entry in classification[:3]:
            podium.append({
                "position": entry["position"],
                "driver_code": entry["code"],
                "full_name": entry["driver_name"],
                "team": entry["constructor"],
                "time": entry["time_or_status"],
                "points": entry["points"],
            })

    # Extract fastest lap of the race
    fastest_lap_info: Dict[str, Any] = {}
    if hasattr(session, "laps") and session.laps is not None:
        try:
            fastest_lap = session.laps.pick_fastest()
            if fastest_lap is not None:
                lap_time = fastest_lap.get("LapTime")
                lap_sec = (
                    lap_time.total_seconds()
                    if pd.notna(lap_time) and hasattr(lap_time, "total_seconds")
                    else None
                )

                fastest_lap_info = {
                    "driver": str(fastest_lap.get("Driver", "")),
                    "lap_number": (
                        int(fastest_lap.get("LapNumber", 0))
                        if pd.notna(fastest_lap.get("LapNumber"))
                        else None
                    ),
                    "lap_time": str(lap_time) if pd.notna(lap_time) else None,
                    "lap_time_sec": round(lap_sec, 3) if lap_sec is not None else None,
                }
        except Exception:
            fastest_lap_info = {}

    event_name = str(session.event.get("EventName", race_name)) if hasattr(session, "event") else race_name
    return {
        "event_name": event_name,
        "grand_prix": event_name,
        "year": year,
        "session_type": "Race",
        "results": classification,
        "podium": podium,
        "fastest_lap": fastest_lap_info,
    }



def compare_lap_telemetry(
    year: int,
    grand_prix: Optional[str] = None,
    session_type: str = "Q",
    driver1: str = "VER",
    driver2: str = "SAI",
    event_name: Optional[str] = None,
    session: Optional[str] = None,
) -> Dict[str, Any]:
    """Dynamically extracts distance, speed, throttle, and lap time deltas for both drivers' fastest laps.

    Args:
        year: Championship season year (e.g., 2023, 2024, 2026).
        grand_prix: Grand Prix name or round (e.g., 'Monza', 'Silverstone', 'Bahrain').
        session_type: Session type code ('Q' for Qualifying, 'R' for Race, 'FP1', 'FP2', 'FP3', 'SQ').
        driver1: Three-letter driver abbreviation (e.g., 'VER', 'HAM', 'LEC', 'SAI', 'NOR').
        driver2: Three-letter driver abbreviation for comparison.
        event_name: Alias for grand_prix.
        session: Alias for session_type.

    Returns:
        Dictionary containing telemetry profiles (distance, speed, throttle), top speeds,
        individual lap times, and delta comparisons between both drivers.
    """
    gp = grand_prix or event_name
    if not gp:
        raise ValueError("grand_prix (or event_name) must be provided.")

    sess = session or session_type or "Q"
    d1 = driver1.strip().upper()
    d2 = driver2.strip().upper()

    try:
        f1_session = fastf1.get_session(year, gp, sess)
        f1_session.load(telemetry=True, weather=False, messages=False)
    except Exception as exc:
        raise ValueError(
            f"Could not load session for {year} '{gp}' ({sess}). "
            f"If this session has not yet occurred, telemetry is unavailable: {exc}"
        ) from exc

    # Pick fastest lap for each driver
    laps_d1 = f1_session.laps.pick_drivers(d1)
    laps_d2 = f1_session.laps.pick_drivers(d2)

    if laps_d1.empty:
        raise ValueError(f"No laps found for driver '{d1}' in {year} {gp} ({sess})")
    if laps_d2.empty:
        raise ValueError(f"No laps found for driver '{d2}' in {year} {gp} ({sess})")

    fastest_d1 = laps_d1.pick_fastest()
    fastest_d2 = laps_d2.pick_fastest()

    if fastest_d1 is None or fastest_d1.empty:
        raise ValueError(f"Could not find valid fastest lap for driver '{d1}'")
    if fastest_d2 is None or fastest_d2.empty:
        raise ValueError(f"Could not find valid fastest lap for driver '{d2}'")

    # Lap times
    lap_time1 = fastest_d1.get("LapTime")
    lap_time2 = fastest_d2.get("LapTime")
    sec1 = lap_time1.total_seconds() if pd.notna(lap_time1) and hasattr(lap_time1, "total_seconds") else None
    sec2 = lap_time2.total_seconds() if pd.notna(lap_time2) and hasattr(lap_time2, "total_seconds") else None
    lap_delta = round(sec1 - sec2, 3) if sec1 is not None and sec2 is not None else None

    # Get telemetry data
    tel1 = fastest_d1.get_telemetry()
    tel2 = fastest_d2.get_telemetry()

    # Downsample telemetry points to a clean sample size (~150-200 points) for fast API serialization
    step1 = max(1, len(tel1) // 180)
    step2 = max(1, len(tel2) // 180)

    def clean_floats(series: pd.Series, step: int) -> List[float]:
        subset = series.iloc[::step].replace([np.inf, -np.inf], np.nan).fillna(0.0)
        return [round(float(v), 2) for v in subset]

    d1_telemetry = {
        "distance": clean_floats(tel1["Distance"], step1),
        "speed": clean_floats(tel1["Speed"], step1),
        "throttle": clean_floats(tel1["Throttle"], step1),
    }

    d2_telemetry = {
        "distance": clean_floats(tel2["Distance"], step2),
        "speed": clean_floats(tel2["Speed"], step2),
        "throttle": clean_floats(tel2["Throttle"], step2),
    }

    top_speed1 = round(float(tel1["Speed"].max()), 1) if not tel1.empty and pd.notna(tel1["Speed"].max()) else None
    top_speed2 = round(float(tel2["Speed"].max()), 1) if not tel2.empty and pd.notna(tel2["Speed"].max()) else None

    # Calculate time delta along the lap distance
    telemetry_delta_pts: List[Dict[str, float]] = []
    try:
        delta_series, ref_tel, _ = fastf1.utils.delta_time(fastest_d1, fastest_d2)
        step_delta = max(1, len(delta_series) // 180)
        dist_slice = ref_tel["Distance"].iloc[::step_delta]
        dt_slice = delta_series.iloc[::step_delta]
        for dist, dt in zip(dist_slice, dt_slice):
            if pd.notna(dist) and pd.notna(dt) and not np.isinf(dt):
                telemetry_delta_pts.append({
                    "distance": round(float(dist), 1),
                    "delta_sec": round(float(dt), 3),
                })
    except Exception:
        telemetry_delta_pts = []

    faster_driver = d1 if (sec1 is not None and sec2 is not None and sec1 < sec2) else d2

    return {
        "year": year,
        "grand_prix": str(f1_session.event.get("EventName", gp)),
        "session_type": sess,
        "driver1": {
            "code": d1,
            "lap_time": str(lap_time1) if pd.notna(lap_time1) else None,
            "lap_time_sec": round(sec1, 3) if sec1 is not None else None,
            "top_speed_kmh": top_speed1,
            "telemetry": d1_telemetry,
        },
        "driver2": {
            "code": d2,
            "lap_time": str(lap_time2) if pd.notna(lap_time2) else None,
            "lap_time_sec": round(sec2, 3) if sec2 is not None else None,
            "top_speed_kmh": top_speed2,
            "telemetry": d2_telemetry,
        },
        "lap_time_delta_sec": lap_delta,
        "faster_driver": faster_driver,
        "telemetry_delta": telemetry_delta_pts,
    }


def get_openf1_live_sessions(year: int = 2026) -> Dict[str, Any]:
    """Queries the OpenF1 live API to retrieve live or recent session data for ongoing race weekends.

    Args:
        year: Championship season year (default: 2026).

    Returns:
        Dictionary containing live/recent sessions or status details if restricted/unavailable.
    """
    url = "https://api.openf1.org/v1/sessions"
    try:
        response = requests.get(url, params={"year": year}, timeout=6)
        if response.status_code == 200:
            data = response.json()
            return {
                "source": "OpenF1",
                "year": year,
                "status": "online",
                "sessions": data,
            }
        else:
            return {
                "source": "OpenF1",
                "year": year,
                "status": f"HTTP {response.status_code}",
                "detail": response.text,
                "sessions": [],
            }
    except Exception as exc:
        return {
            "source": "OpenF1",
            "year": year,
            "status": "error",
            "detail": str(exc),
            "sessions": [],
        }
