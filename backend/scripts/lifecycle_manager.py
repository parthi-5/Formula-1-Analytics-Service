import os
import sys
import argparse
import datetime
from pathlib import Path
from typing import Dict, Any, Optional, Tuple
import pandas as pd
from sqlalchemy import text
from sqlalchemy.orm import Session

# Ensure backend directory is in sys.path
SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
PROJECT_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import engine, SessionLocal
from app.models.f1_models import Race, Driver, LapTelemetrySummary
from app.services.f1_service import get_season_calendar

HISTORICAL_DATA_DIR = PROJECT_ROOT / "data" / "historical"


def ensure_historical_dir():
    """Ensure data/historical directory exists."""
    os.makedirs(HISTORICAL_DATA_DIR, exist_ok=True)


def get_current_season_year(db: Session) -> int:
    """Dynamically detects the current season year from the MySQL races table.
    Defaults to 2026 if table is empty.
    """
    max_year = db.execute(text("SELECT MAX(year) FROM races")).scalar()
    if max_year is not None:
        return int(max_year)
    return datetime.date.today().year


def seed_season_calendar(year: int, db: Session, dry_run: bool = False) -> int:
    """Fetches fastf1 event schedule and seeds championship rounds into MySQL races table.

    Returns the number of seeded rounds.
    """
    calendar_events = get_season_calendar(year)
    rounds_seeded = 0

    if dry_run:
        print(f"[DRY RUN] Would seed {len(calendar_events)} rounds for season {year} into MySQL races table.")
        return len(calendar_events)

    for event in calendar_events:
        round_num = event.get("round_number", 0)
        # Skip testing events with round 0 if desired, or include them
        if round_num <= 0 and "Testing" in event.get("event_name", ""):
            continue

        event_name = event.get("event_name") or event.get("official_event_name", f"Round {round_num}")
        circuit = event.get("location") or event.get("country", "Unknown")
        event_date_str = event.get("event_date")
        event_date = None
        if event_date_str:
            try:
                event_date = datetime.date.fromisoformat(event_date_str[:10])
            except Exception:
                event_date = None

        # Check if already exists in DB
        existing = (
            db.query(Race)
            .filter(Race.year == year, Race.round == round_num)
            .first()
        )
        if not existing:
            new_race = Race(
                year=year,
                round=round_num,
                name=event_name,
                circuit=circuit,
                date=event_date,
                is_archived=False,
            )
            db.add(new_race)
            rounds_seeded += 1
        else:
            existing.name = event_name
            existing.circuit = circuit
            existing.date = event_date
            existing.is_archived = False

    db.commit()
    return rounds_seeded


def verify_season_completion(current_year: int, db: Session, force: bool = False) -> Tuple[bool, str]:
    """Checks whether all rounds for current_year have completed."""
    today = datetime.date.today()
    races = db.query(Race).filter(Race.year == current_year, Race.is_archived == False).all()

    if not races:
        return True, f"No active races found in MySQL for season {current_year}."

    upcoming = [r for r in races if r.date and r.date >= today]
    if upcoming and not force:
        msg = (
            f"Verification Check: Season {current_year} still has {len(upcoming)} uncompleted rounds. "
            f"Next: {upcoming[0].name} on {upcoming[0].date}. Rollover blocked unless force=True."
        )
        return False, msg

    return True, f"Season {current_year} verification passed ({len(races)} rounds finished or forced)."


def archive_season_data(current_year: int, db: Session, dry_run: bool = False) -> Dict[str, int]:
    """Extracts finished races, drivers, and results for current_year,
    appends to data/historical/*.csv, and deduplicates by primary keys.
    """
    ensure_historical_dir()

    # 1. Races
    races = db.query(Race).filter(Race.year == current_year).all()
    races_data = [
        {
            "id": r.id,
            "year": r.year,
            "round": r.round,
            "name": r.name,
            "circuit": r.circuit,
            "date": str(r.date) if r.date else "",
        }
        for r in races
    ]
    races_df = pd.DataFrame(races_data)

    # 2. Drivers
    drivers = db.query(Driver).all()
    drivers_data = [
        {
            "id": d.id,
            "code": d.code,
            "permanent_number": d.permanent_number,
            "full_name": d.full_name,
            "nationality": d.nationality,
            "team": d.team,
        }
        for d in drivers
    ]
    drivers_df = pd.DataFrame(drivers_data)

    # 3. Results (Lap telemetry summaries)
    race_ids = [r.id for r in races]
    results = db.query(LapTelemetrySummary).filter(LapTelemetrySummary.race_id.in_(race_ids)).all() if race_ids else []
    results_data = [
        {
            "id": res.id,
            "race_id": res.race_id,
            "driver_id": res.driver_id,
            "lap_number": res.lap_number,
            "lap_time_sec": res.lap_time_sec,
            "s1_time": res.s1_time,
            "s2_time": res.s2_time,
            "s3_time": res.s3_time,
            "top_speed": res.top_speed,
        }
        for res in results
    ]
    results_df = pd.DataFrame(results_data)

    if dry_run:
        print(f"[DRY RUN] Would archive {len(races_df)} races, {len(drivers_df)} drivers, and {len(results_df)} telemetry results to CSV.")
        return {
            "races_archived": len(races_df),
            "drivers_archived": len(drivers_df),
            "results_archived": len(results_df),
        }

    # Save and deduplicate Races CSV
    races_csv = HISTORICAL_DATA_DIR / "races.csv"
    if races_csv.exists() and races_csv.stat().st_size > 0:
        existing_races = pd.read_csv(races_csv)
        combined_races = pd.concat([existing_races, races_df], ignore_index=True)
    else:
        combined_races = races_df
    if not combined_races.empty:
        dedup_keys = ["year", "round"] if {"year", "round"}.issubset(combined_races.columns) else ["id"]
        combined_races = combined_races.drop_duplicates(subset=dedup_keys, keep="last")
        combined_races.to_csv(races_csv, index=False)

    # Save and deduplicate Drivers CSV
    drivers_csv = HISTORICAL_DATA_DIR / "drivers.csv"
    if drivers_csv.exists() and drivers_csv.stat().st_size > 0:
        existing_drivers = pd.read_csv(drivers_csv)
        combined_drivers = pd.concat([existing_drivers, drivers_df], ignore_index=True)
    else:
        combined_drivers = drivers_df
    if not combined_drivers.empty:
        dedup_keys = ["code"] if "code" in combined_drivers.columns else ["id"]
        combined_drivers = combined_drivers.drop_duplicates(subset=dedup_keys, keep="last")
        combined_drivers.to_csv(drivers_csv, index=False)

    # Save and deduplicate Results CSV
    results_csv = HISTORICAL_DATA_DIR / "results.csv"
    if results_csv.exists() and results_csv.stat().st_size > 0:
        existing_results = pd.read_csv(results_csv)
        combined_results = pd.concat([existing_results, results_df], ignore_index=True)
    else:
        combined_results = results_df
    if not combined_results.empty:
        dedup_keys = ["race_id", "driver_id", "lap_number"] if {"race_id", "driver_id", "lap_number"}.issubset(combined_results.columns) else ["id"]
        combined_results = combined_results.drop_duplicates(subset=dedup_keys, keep="last")
        combined_results.to_csv(results_csv, index=False)

    return {
        "races_archived": len(races_df),
        "drivers_archived": len(drivers_df),
        "results_archived": len(results_df),
    }


def rollover_season(
    db: Session,
    target_year: Optional[int] = None,
    force: bool = False,
    dry_run: bool = False,
) -> Dict[str, Any]:
    """Orchestrates dynamic season detection, verification, archival, and N -> N+1 rollover."""
    # 1. Dynamic Current Season Detection
    current_year = target_year if target_year is not None else get_current_season_year(db)
    next_year = current_year + 1

    # Check if current season has any seeded races in MySQL; if not, seed them first
    race_count = db.query(Race).filter(Race.year == current_year).count()
    if race_count == 0 and not dry_run:
        print(f"No races found for season {current_year}. Seeding initial calendar...")
        seed_season_calendar(current_year, db)

    # 2. Verification Check
    is_completed, msg = verify_season_completion(current_year, db, force=force)
    if not is_completed:
        raise ValueError(msg)

    # 3. Archival Step
    archival_stats = archive_season_data(current_year, db, dry_run=dry_run)

    # 4. Database Reset & Rollover
    if dry_run:
        log_message = (
            f"[DRY RUN] Successfully verified season {current_year} -> {next_year} rollover. "
            f"Would archive {archival_stats['races_archived']} races to historical CSVs and seed {next_year} calendar into MySQL."
        )
        print(log_message)
        return {
            "status": "dry_run_success",
            "current_year": current_year,
            "next_year": next_year,
            "archival_stats": archival_stats,
            "message": log_message,
        }

    # Mark current_year completed races as archived
    db.execute(
        text("UPDATE races SET is_archived = TRUE WHERE year = :current_year"),
        {"current_year": current_year},
    )
    # Remove completed session rows from active summaries
    race_ids = [r.id for r in db.query(Race.id).filter(Race.year == current_year).all()]
    if race_ids:
        db.query(LapTelemetrySummary).filter(LapTelemetrySummary.race_id.in_(race_ids)).delete(synchronize_session=False)

    db.commit()

    # Seed next_year calendar into MySQL races
    rounds_seeded = seed_season_calendar(next_year, db)

    log_message = f"Successfully archived season {current_year} to historical CSVs and seeded {next_year} calendar into MySQL."
    print(log_message)

    return {
        "status": "success",
        "current_year": current_year,
        "next_year": next_year,
        "rounds_seeded": rounds_seeded,
        "archival_stats": archival_stats,
        "message": log_message,
    }


def main():
    parser = argparse.ArgumentParser(description="F1 Season Lifecycle Manager (N -> N+1)")
    parser.add_argument("--target-year", type=int, default=None, help="Target season year to rollover (e.g. 2026)")
    parser.add_argument("--force", action="store_true", help="Bypass round completion check")
    parser.add_argument("--dry-run", action="store_true", help="Perform simulated dry-run without writing to DB or CSVs")
    parser.add_argument("--seed-initial", action="store_true", help="Seed active season calendar into MySQL without rolling over")
    args = parser.parse_args()

    db = SessionLocal()
    try:
        if args.seed_initial:
            year = args.target_year or get_current_season_year(db)
            print(f"Seeding season {year} calendar into MySQL...")
            count = seed_season_calendar(year, db, dry_run=args.dry_run)
            print(f"Seeded {count} rounds for {year}.")
            return

        result = rollover_season(
            db=db,
            target_year=args.target_year,
            force=args.force,
            dry_run=args.dry_run,
        )
        print("Result:", result)
    finally:
        db.close()


if __name__ == "__main__":
    main()
