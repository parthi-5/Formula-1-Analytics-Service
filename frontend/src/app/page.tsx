'use client';

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Flag,
  Zap,
  Gauge,
  Timer,
  AlertTriangle,
  Trophy,
  Medal,
  Award,
  ListOrdered,
  Users,
} from 'lucide-react';
import TelemetryChart, { DriverTelemetryInfo } from '@/components/TelemetryChart';
import ChatWidget from '@/components/ChatWidget';

interface DriverOption {
  code: string;
  name: string;
}

interface RaceClassificationResult {
  position: number | null;
  driver_number: string;
  driver_name: string;
  code: string;
  constructor: string;
  laps: number | null;
  time_or_status: string;
  points: number;
}

export default function F1Dashboard() {
  // Championship seasons: dynamic from 1950 to 2026
  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(2023);

  // Grand Prix schedule
  const [availableGps, setAvailableGps] = useState<string[]>([]);
  const [selectedGp, setSelectedGp] = useState<string>('Monza');
  const [isLoadingCalendar, setIsLoadingCalendar] = useState<boolean>(false);

  // Drivers roster for selected season
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [driver1, setDriver1] = useState<string>('SAI');
  const [driver2, setDriver2] = useState<string>('VER');
  const [isLoadingDrivers, setIsLoadingDrivers] = useState<boolean>(false);

  // Telemetry comparison state
  const [isLoadingTelemetry, setIsLoadingTelemetry] = useState<boolean>(false);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [d1Data, setD1Data] = useState<DriverTelemetryInfo | null>(null);
  const [d2Data, setD2Data] = useState<DriverTelemetryInfo | null>(null);
  const [lapDeltaSec, setLapDeltaSec] = useState<number | null>(null);
  const [fasterDriver, setFasterDriver] = useState<string | null>(null);
  const [sessionDisplayName, setSessionDisplayName] = useState<string>('Monza 2023 Qualifying');

  // Race Classification Results state
  const [raceResults, setRaceResults] = useState<RaceClassificationResult[]>([]);
  const [isLoadingResults, setIsLoadingResults] = useState<boolean>(false);

  // 1. Initial mount: Load all seasons (1950 through 2026)
  useEffect(() => {
    const fetchSeasons = async () => {
      try {
        const res = await axios.get('http://localhost:8000/api/seasons', { timeout: 8000 });
        if (Array.isArray(res.data) && res.data.length > 0) {
          setSeasons(res.data);
        } else {
          setSeasons(Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i));
        }
      } catch {
        // Fallback array if offline
        setSeasons(Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i));
      }
    };
    fetchSeasons();
  }, []);

  // 2. Whenever selectedYear changes: Fetch calendar & era drivers
  useEffect(() => {
    let isCancelled = false;

    const fetchYearData = async () => {
      setIsLoadingCalendar(true);
      setIsLoadingDrivers(true);

      // A. Fetch calendar
      try {
        const calRes = await axios.get(`http://localhost:8000/api/calendar/${selectedYear}`, {
          timeout: 10000,
        });
        if (!isCancelled && Array.isArray(calRes.data) && calRes.data.length > 0) {
          const names = calRes.data
            .map((r: any) => r.event_name || r.official_event_name)
            .filter(Boolean);
          setAvailableGps(names);
          // Set to 1st event if selectedGp not in this season
          setSelectedGp((prev) => (names.includes(prev) ? prev : names[0] || ''));
        }
      } catch (err) {
        console.error(`Error loading calendar for ${selectedYear}:`, err);
      } finally {
        if (!isCancelled) setIsLoadingCalendar(false);
      }

      // B. Fetch drivers for this era
      try {
        const drvRes = await axios.get(`http://localhost:8000/api/drivers`, {
          params: { year: selectedYear },
          timeout: 12000,
        });
        if (!isCancelled && Array.isArray(drvRes.data) && drvRes.data.length > 0) {
          const fetchedDrivers: DriverOption[] = drvRes.data;
          setDrivers(fetchedDrivers);

          // Default Driver 1 to 1st driver and Driver 2 to 2nd driver
          if (fetchedDrivers.length >= 2) {
            setDriver1(fetchedDrivers[0].code);
            setDriver2(fetchedDrivers[1].code);
          } else if (fetchedDrivers.length === 1) {
            setDriver1(fetchedDrivers[0].code);
            setDriver2(fetchedDrivers[0].code);
          }
        }
      } catch (err) {
        console.error(`Error loading drivers for ${selectedYear}:`, err);
      } finally {
        if (!isCancelled) setIsLoadingDrivers(false);
      }
    };

    fetchYearData();

    return () => {
      isCancelled = true;
    };
  }, [selectedYear]);

  // 3. Whenever [selectedYear, selectedGp] changes: Fetch Race Results classification
  useEffect(() => {
    if (!selectedGp) return;

    let isCancelled = false;
    const fetchResults = async () => {
      setIsLoadingResults(true);
      try {
        const res = await axios.get(
          `http://localhost:8000/api/results/${selectedYear}/${encodeURIComponent(selectedGp)}`,
          { timeout: 30000 }
        );
        if (!isCancelled) {
          const resultsList = Array.isArray(res.data?.results) ? res.data.results : [];
          setRaceResults(resultsList);
        }
      } catch {
        if (!isCancelled) {
          setRaceResults([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingResults(false);
        }
      }
    };

    fetchResults();

    return () => {
      isCancelled = true;
    };
  }, [selectedYear, selectedGp]);

  // 4. Fetch telemetry comparison on demand
  const handleFetchTelemetry = async () => {
    if (!selectedGp || !driver1 || !driver2) return;
    setIsLoadingTelemetry(true);
    setTelemetryError(null);

    try {
      const response = await axios.get(`http://localhost:8000/api/telemetry/compare`, {
        params: {
          year: selectedYear,
          grand_prix: selectedGp,
          session: 'Q',
          driver1: driver1,
          driver2: driver2,
        },
        timeout: 45000,
      });

      const data = response.data;
      setD1Data(data.driver1);
      setD2Data(data.driver2);
      setLapDeltaSec(data.lap_time_delta_sec);
      setFasterDriver(data.faster_driver);
      setSessionDisplayName(`${data.grand_prix} ${data.year} (${data.session_type})`);
    } catch (err: any) {
      const msg =
        err.response?.data?.detail ||
        err.message ||
        'Telemetry data unavailable for this session or drivers.';
      setTelemetryError(msg);
    } finally {
      setIsLoadingTelemetry(false);
    }
  };

  // Initial telemetry fetch on mount
  useEffect(() => {
    handleFetchTelemetry();
  }, []);

  return (
    <div className="min-h-screen bg-[#080B10] text-slate-100 flex flex-col font-sans selection:bg-red-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center font-black text-white text-base tracking-tighter shadow-lg shadow-red-700/40">
            F1
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white flex items-center gap-2">
              TELEMETRY & RACE INTELLIGENCE
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30">
                1950 - 2026
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Live FastF1 Telemetry, Dynamic Historical Archive & Gemini Pit-Wall AI
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium text-slate-400">Backend Status:</span>
            <span className="font-semibold text-emerald-400">Online (:8000)</span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-[1700px] w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* Dynamic Selector Control Bar */}
        <section className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 sm:p-5 backdrop-blur-xl shadow-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 items-end">
            {/* Season Selector (1950 to 2026) */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                Season ({seasons.length > 0 ? `${seasons[seasons.length - 1]}-${seasons[0]}` : 'Years'})
              </label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-red-500 transition-colors"
              >
                {seasons.map((y) => (
                  <option key={y} value={y}>
                    {y} Championship
                  </option>
                ))}
              </select>
            </div>

            {/* Grand Prix Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center justify-between">
                <span>Grand Prix</span>
                {isLoadingCalendar && (
                  <span className="text-[10px] text-red-400 animate-pulse">Updating...</span>
                )}
              </label>
              <select
                value={selectedGp}
                onChange={(e) => setSelectedGp(e.target.value)}
                disabled={isLoadingCalendar || availableGps.length === 0}
                className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50"
              >
                {availableGps.map((gp, i) => (
                  <option key={i} value={gp}>
                    {gp}
                  </option>
                ))}
              </select>
            </div>

            {/* Driver 1 Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-red-400 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  Driver 1 (Ref)
                </span>
                {isLoadingDrivers && (
                  <span className="text-[10px] text-slate-400 animate-pulse">Syncing...</span>
                )}
              </label>
              <select
                value={driver1}
                onChange={(e) => setDriver1(e.target.value)}
                disabled={isLoadingDrivers || drivers.length === 0}
                className="w-full bg-slate-950/80 border border-red-500/40 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-red-500 transition-colors disabled:opacity-50"
              >
                {drivers.map((d, idx) => (
                  <option key={`${d.code}-${idx}`} value={d.code}>
                    {d.code} - {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Driver 2 Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-400 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  Driver 2 (Delta)
                </span>
                {isLoadingDrivers && (
                  <span className="text-[10px] text-slate-400 animate-pulse">Syncing...</span>
                )}
              </label>
              <select
                value={driver2}
                onChange={(e) => setDriver2(e.target.value)}
                disabled={isLoadingDrivers || drivers.length === 0}
                className="w-full bg-slate-950/80 border border-blue-500/40 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
              >
                {drivers.map((d, idx) => (
                  <option key={`${d.code}-${idx}`} value={d.code}>
                    {d.code} - {d.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Submit Action Button */}
            <div>
              <button
                onClick={handleFetchTelemetry}
                disabled={isLoadingTelemetry}
                className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 disabled:opacity-60 text-white font-bold text-sm py-2.5 px-4 rounded-xl shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                {isLoadingTelemetry ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Pulling...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-white" />
                    <span>Pull Telemetry</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Telemetry Error Notification */}
          {telemetryError && (
            <div className="mt-4 p-3 bg-red-950/30 border border-red-800/60 rounded-xl text-xs text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Notice:</span> {telemetryError}
              </div>
            </div>
          )}
        </section>

        {/* Dashboard 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Telemetry, Stats & Classification Table (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Stat Cards Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {/* Driver 1 Card */}
              <div className="bg-slate-900/60 border border-red-900/40 rounded-xl p-3.5 backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-red-600/10 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-bold text-red-400">{d1Data?.code || driver1} Top Speed</span>
                  <Gauge className="w-3.5 h-3.5 text-red-400" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-xl sm:text-2xl font-black font-mono text-slate-100">
                    {d1Data?.top_speed_kmh ? `${d1Data.top_speed_kmh}` : '—'}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">km/h</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 font-mono truncate">
                  Lap: {d1Data?.lap_time ? d1Data.lap_time.split(' ')[2]?.slice(3, -3) || d1Data.lap_time : '—'}
                </div>
              </div>

              {/* Driver 2 Card */}
              <div className="bg-slate-900/60 border border-blue-900/40 rounded-xl p-3.5 backdrop-blur-md relative overflow-hidden">
                <div className="absolute top-0 right-0 w-16 h-16 bg-blue-600/10 rounded-full blur-xl pointer-events-none" />
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-bold text-blue-400">{d2Data?.code || driver2} Top Speed</span>
                  <Gauge className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-xl sm:text-2xl font-black font-mono text-slate-100">
                    {d2Data?.top_speed_kmh ? `${d2Data.top_speed_kmh}` : '—'}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">km/h</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 font-mono truncate">
                  Lap: {d2Data?.lap_time ? d2Data.lap_time.split(' ')[2]?.slice(3, -3) || d2Data.lap_time : '—'}
                </div>
              </div>

              {/* Delta Card */}
              <div className="col-span-2 sm:col-span-1 bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 backdrop-blur-md">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-bold text-slate-300">Fastest Lap Gap</span>
                  <Timer className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span
                    className={`text-xl sm:text-2xl font-black font-mono ${
                      lapDeltaSec !== null && lapDeltaSec !== undefined
                        ? lapDeltaSec < 0
                          ? 'text-red-400'
                          : 'text-blue-400'
                        : 'text-slate-100'
                    }`}
                  >
                    {lapDeltaSec !== null && lapDeltaSec !== undefined
                      ? `${Math.abs(lapDeltaSec).toFixed(3)}s`
                      : '—'}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400 truncate">
                  {fasterDriver ? `${fasterDriver} held advantage` : 'Awaiting slice'}
                </div>
              </div>
            </div>

            {/* Plotly Telemetry Speed Trace */}
            <TelemetryChart
              driver1={d1Data}
              driver2={d2Data}
              lapTimeDeltaSec={lapDeltaSec}
              fasterDriver={fasterDriver}
              sessionName={sessionDisplayName}
              isLoading={isLoadingTelemetry}
            />

            {/* Official Race Classification Table */}
            <section className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-xl shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-red-600 via-amber-500 to-transparent" />

              {/* Table Header & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wide flex items-center gap-2">
                      Official Race Classification
                      {isLoadingResults && (
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                      )}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Standings for {selectedGp} ({selectedYear})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-md bg-slate-800/80 text-slate-300 font-mono text-[11px] border border-slate-700/60">
                    {raceResults.length} Classified Drivers
                  </span>
                </div>
              </div>

              {/* Classification Content */}
              {isLoadingResults ? (
                <div className="h-44 w-full flex flex-col items-center justify-center gap-3 text-slate-400">
                  <div className="w-7 h-7 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs">Loading official race classification data...</span>
                </div>
              ) : raceResults.length === 0 ? (
                <div className="h-36 w-full flex flex-col items-center justify-center gap-2 text-center p-6 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
                  <ListOrdered className="w-6 h-6 text-slate-600" />
                  <p className="text-sm font-medium text-slate-300">
                    No classification recorded yet for this event.
                  </p>
                  <p className="text-xs text-slate-500">
                    This race may be upcoming in the {selectedYear} calendar or session results are still pending.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[460px] no-scrollbar rounded-xl border border-slate-800/80">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800 font-semibold tracking-wider uppercase text-[10px]">
                        <th className="py-2.5 px-3 text-center w-14">POS</th>
                        <th className="py-2.5 px-3">DRIVER</th>
                        <th className="py-2.5 px-3 hidden sm:table-cell">CONSTRUCTOR</th>
                        <th className="py-2.5 px-3 text-center">LAPS</th>
                        <th className="py-2.5 px-3">TIME / STATUS</th>
                        <th className="py-2.5 px-3 text-right">PTS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono">
                      {raceResults.map((item, idx) => {
                        const pos = item.position;
                        const isP1 = pos === 1;
                        const isP2 = pos === 2;
                        const isP3 = pos === 3;
                        const isPodium = isP1 || isP2 || isP3;

                        return (
                          <tr
                            key={idx}
                            className={`transition-colors hover:bg-slate-800/40 ${
                              isP1
                                ? 'bg-amber-500/5'
                                : isP2
                                ? 'bg-slate-400/5'
                                : isP3
                                ? 'bg-amber-700/5'
                                : ''
                            }`}
                          >
                            {/* Position Badge */}
                            <td className="py-2 px-3 text-center">
                              {isP1 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                  1
                                </span>
                              ) : isP2 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-300/20 text-slate-200 border border-slate-400/40 font-bold">
                                  2
                                </span>
                              ) : isP3 ? (
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-800/30 text-amber-500 border border-amber-700/40 font-bold">
                                  3
                                </span>
                              ) : (
                                <span className="text-slate-400 font-medium">
                                  {pos !== null && pos !== undefined ? pos : '—'}
                                </span>
                              )}
                            </td>

                            {/* Driver Name & Code */}
                            <td className="py-2 px-3 font-sans">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-100">
                                  {item.driver_name}
                                </span>
                                {item.code && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                                    {item.code}
                                  </span>
                                )}
                                {item.driver_number && (
                                  <span className="text-[10px] font-mono text-slate-500 hidden sm:inline">
                                    #{item.driver_number}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Constructor */}
                            <td className="py-2 px-3 font-sans text-slate-300 hidden sm:table-cell truncate max-w-[150px]">
                              {item.constructor || '—'}
                            </td>

                            {/* Laps */}
                            <td className="py-2 px-3 text-center text-slate-300">
                              {item.laps !== null && item.laps !== undefined ? item.laps : '—'}
                            </td>

                            {/* Time / Status */}
                            <td className="py-2 px-3 text-slate-300">
                              <span
                                className={`text-[11px] ${
                                  item.time_or_status?.includes('DNF') ||
                                  item.time_or_status?.includes('Collision') ||
                                  item.time_or_status?.includes('Engine') ||
                                  item.time_or_status?.includes('Accident')
                                    ? 'text-red-400 font-semibold'
                                    : isP1
                                    ? 'text-amber-300 font-bold'
                                    : 'text-slate-200'
                                }`}
                              >
                                {item.time_or_status || 'Classified'}
                              </span>
                            </td>

                            {/* Points */}
                            <td className="py-2 px-3 text-right">
                              <span
                                className={`font-bold ${
                                  item.points > 0 ? 'text-emerald-400' : 'text-slate-500'
                                }`}
                              >
                                {item.points > 0 ? `+${item.points}` : '0'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: AI Race Strategist ChatWidget (5 Cols) */}
          <div className="lg:col-span-5 h-full">
            <ChatWidget />
          </div>
        </div>
      </main>
    </div>
  );
}
