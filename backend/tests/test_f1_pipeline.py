import sys
from pathlib import Path
from unittest.mock import MagicMock, patch
import pytest

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.models.f1_models import Race, Driver, LapTelemetrySummary
from app.services.f1_service import get_race_results, compare_lap_telemetry, get_season_calendar
from app.services.ai_assistant import ask_f1_assistant, get_calendar
from app.routes.f1_routes import calendar_endpoint, compare_telemetry_endpoint, chat_endpoint, ChatRequest


def test_models_instantiation():
    """Verify SQLAlchemy models can be instantiated with appropriate attributes."""
    race = Race(year=2023, round=14, name="Italian Grand Prix", circuit="Monza")
    driver = Driver(code="VER", permanent_number=1, full_name="Max Verstappen", team="Red Bull Racing")
    telemetry = LapTelemetrySummary(
        lap_number=1,
        lap_time_sec=84.23,
        s1_time=27.1,
        s2_time=27.3,
        s3_time=29.8,
        top_speed=345.5,
    )
    assert race.name == "Italian Grand Prix"
    assert driver.code == "VER"
    assert telemetry.top_speed == 345.5


@patch("app.services.f1_service.fastf1.get_session")
def test_get_race_results_mocked(mock_get_session):
    """Test get_race_results with a mocked session to verify response structure."""
    import pandas as pd
    mock_session = MagicMock()
    mock_session.event = {"EventName": "Italian Grand Prix"}
    mock_session.results = pd.DataFrame([
        {"Position": 1, "Abbreviation": "VER", "FullName": "Max Verstappen", "TeamName": "Red Bull Racing", "Time": "1:13:41", "Points": 25.0},
        {"Position": 2, "Abbreviation": "PER", "FullName": "Sergio Perez", "TeamName": "Red Bull Racing", "Time": "+6.064", "Points": 18.0},
        {"Position": 3, "Abbreviation": "SAI", "FullName": "Carlos Sainz", "TeamName": "Ferrari", "Time": "+11.193", "Points": 15.0},
    ])
    mock_lap = pd.Series({
        "Driver": "PIA",
        "LapNumber": 53,
        "LapTime": pd.Timedelta(seconds=85.072),
    })
    mock_session.laps.pick_fastest.return_value = mock_lap
    mock_get_session.return_value = mock_session

    data = get_race_results(2023, "Monza")
    assert data["year"] == 2023
    assert data["event_name"] == "Italian Grand Prix"
    assert len(data["podium"]) == 3
    assert data["podium"][0]["driver_code"] == "VER"
    assert data["fastest_lap"]["driver"] == "PIA"


def test_calendar_endpoint_structure():
    """Verify that calendar_endpoint returns valid list for 2026."""
    cal = calendar_endpoint(2026)
    assert isinstance(cal, list)
    assert len(cal) > 0
    # Check fields of round 1
    round1 = next((r for r in cal if r["round_number"] == 1), None)
    assert round1 is not None
    assert "event_name" in round1
    assert "country" in round1
    assert "location" in round1
    assert "event_date" in round1


@patch("app.services.ai_assistant.client.models.generate_content")
def test_ask_f1_assistant_mocked(mock_generate):
    """Test ask_f1_assistant with mocked Gemini response."""
    mock_resp = MagicMock()
    mock_resp.text = "Max Verstappen won the 2023 Italian Grand Prix ahead of Sergio Perez and Carlos Sainz."
    mock_generate.return_value = mock_resp

    answer = ask_f1_assistant("Who won Monza 2023?")
    assert "Verstappen" in answer
    assert "Monza 2023" in answer or "Italian Grand Prix" in answer


@patch("app.routes.f1_routes.ask_f1_assistant")
def test_chat_endpoint(mock_ask):
    """Test POST /api/chat endpoint."""
    mock_ask.return_value = "Sainz took pole position at Monza 2023."
    resp = chat_endpoint(ChatRequest(message="Who took pole at Monza 2023?"))
    assert resp.response == "Sainz took pole position at Monza 2023."


def test_seasons_endpoint():
    """Verify seasons endpoint returns years 1950-2026 in descending order."""
    from app.routes.f1_routes import get_seasons_endpoint
    seasons = get_seasons_endpoint()
    assert isinstance(seasons, list)
    assert len(seasons) == 77
    assert seasons[0] == 2026
    assert seasons[-1] == 1950


def test_drivers_endpoint():
    """Verify drivers endpoint returns driver list with code and name."""
    from app.routes.f1_routes import get_drivers_endpoint
    mock_db = MagicMock()
    mock_db.execute.side_effect = Exception("No MySQL results table")
    drivers = get_drivers_endpoint(year="2023", db=mock_db)
    assert isinstance(drivers, list)
    assert len(drivers) > 0
    assert "code" in drivers[0]
    assert "name" in drivers[0]


def test_race_results_endpoint_mocked():
    """Verify race results endpoint returns full results classification."""
    from app.routes.f1_routes import race_results_endpoint
    mock_db = MagicMock()
    mock_db.execute.side_effect = Exception("No MySQL table")
    with patch("app.routes.f1_routes.get_race_results") as mock_grr:
        mock_grr.return_value = {
            "year": 2023,
            "grand_prix": "Monza",
            "event_name": "Italian Grand Prix",
            "results": [
                {
                    "position": 1,
                    "driver_number": "1",
                    "driver_name": "Max Verstappen",
                    "code": "VER",
                    "constructor": "Red Bull Racing",
                    "laps": 51,
                    "time_or_status": "1:13:41.143",
                    "points": 25.0,
                }
            ],
            "podium": [],
            "fastest_lap": {},
        }
        res = race_results_endpoint(year=2023, grand_prix="Monza", db=mock_db)
        assert res["year"] == 2023
        assert len(res["results"]) == 1
        assert res["results"][0]["code"] == "VER"
        assert res["results"][0]["points"] == 25.0
