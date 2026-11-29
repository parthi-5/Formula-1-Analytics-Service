import sys
from pathlib import Path
from sqlalchemy import Column, Integer, String, Float, Date, ForeignKey, Boolean
from sqlalchemy.orm import relationship

# Ensure backend directory is in sys.path
backend_dir = str(Path(__file__).resolve().parent.parent.parent)
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

try:
    from app.database import Base
except ImportError:
    from backend.app.database import Base

class Race(Base):
    __tablename__ = "races"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    year = Column(Integer, nullable=False, index=True)
    round = Column(Integer, nullable=False)
    name = Column(String(100), nullable=False)
    circuit = Column(String(100), nullable=False)
    date = Column(Date, nullable=True)
    is_archived = Column(Boolean, default=False, nullable=False)

    # Relationship to telemetry summaries
    telemetry_summaries = relationship("LapTelemetrySummary", back_populates="race", cascade="all, delete-orphan")

class Driver(Base):
    __tablename__ = "drivers"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    code = Column(String(10), unique=True, index=True, nullable=False)
    permanent_number = Column(Integer, nullable=True)
    full_name = Column(String(100), nullable=False)
    nationality = Column(String(50), nullable=True)
    team = Column(String(100), nullable=True)

    # Relationship to telemetry summaries
    telemetry_summaries = relationship("LapTelemetrySummary", back_populates="driver", cascade="all, delete-orphan")

class LapTelemetrySummary(Base):
    __tablename__ = "lap_telemetry_summaries"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    race_id = Column(Integer, ForeignKey("races.id", ondelete="CASCADE"), nullable=False, index=True)
    driver_id = Column(Integer, ForeignKey("drivers.id", ondelete="CASCADE"), nullable=False, index=True)
    lap_number = Column(Integer, nullable=False)
    lap_time_sec = Column(Float, nullable=True)
    s1_time = Column(Float, nullable=True)
    s2_time = Column(Float, nullable=True)
    s3_time = Column(Float, nullable=True)
    top_speed = Column(Float, nullable=True)

    # Relationships
    race = relationship("Race", back_populates="telemetry_summaries")
    driver = relationship("Driver", back_populates="telemetry_summaries")
