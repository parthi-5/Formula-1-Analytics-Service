'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Activity,
  AlertCircle,
  Gauge,
  GitCompare,
  Loader2,
  Timer,
  Trophy,
} from 'lucide-react';
import { ChatWidget } from '@/components/ChatWidget';
import { FilterBar } from '@/components/FilterBar';
import { TelemetryChart } from '@/components/TelemetryChart';
import {
  ApiCalendarRound,
  ApiError,
  ApiRaceDriver,
  ApiResultsResponse,
  ApiTelemetryCompareResponse,
  compareTelemetry,
  fetchCalendar,
  fetchRaceDrivers,
  fetchResultsAndStandings,
  fetchSeasons,
} from '@/lib/api';

function normalizeRoundParam(raw: string | null): string {
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.startsWith('r') && /^\d+$/.test(cleaned.slice(1))) {
    return String(Number(cleaned.slice(1)));
  }
  return cleaned;
}

export function DriverAnalyticsView() {
  const searchParams = useSearchParams();
  const initialYearParam = Number(searchParams.get('year'));
  const initialYear =
    Number.isFinite(initialYearParam) &&
    initialYearParam >= 1950 &&
    initialYearParam <= 2026
      ? initialYearParam
      : 2025;
  const initialRoundParam = normalizeRoundParam(searchParams.get('gp'));
  const initialDriverParam = (searchParams.get('driver') || '').trim();

  const appliedInitialRound = useRef(false);
  const appliedInitialDriver = useRef(false);

  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [calendar, setCalendar] = useState<ApiCalendarRound[]>([]);
  const [selectedRound, setSelectedRound] = useState<string>('');

  const [drivers, setDrivers] = useState<ApiRaceDriver[]>([]);
  const [driver1Id, setDriver1Id] = useState<string>('');
  const [driver2Id, setDriver2Id] = useState<string>('');

  const [resultsData, setResultsData] = useState<ApiResultsResponse | null>(null);
  const [comparison, setComparison] =
    useState<ApiTelemetryCompareResponse | null>(null);

  const [loadingSeasons, setLoadingSeasons] = useState(true);
  const [loadingCalendar, setLoadingCalendar] = useState(false);
  const [loadingRoundData, setLoadingRoundData] = useState(false);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);

  const [seasonsError, setSeasonsError] = useState<string | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);
  const [roundError, setRoundError] = useState<string | null>(null);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);

  const [activeTableTab, setActiveTableTab] = useState<'classification' | 'standings'>(
    'classification'
  );

  // 1. Fetch supported seasons (2026 down to 1950) on mount
  useEffect(() => {
    let active = true;
    setLoadingSeasons(true);
    setSeasonsError(null);

    fetchSeasons()
      .then((list) => {
        if (!active) return;
        setSeasons(list);
        if (list.length > 0 && !list.includes(selectedYear)) {
          setSelectedYear(list.includes(2025) ? 2025 : list[0]);
        }
      })
      .catch((err) => {
        if (!active) return;
        setSeasonsError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load seasons from backend.'
        );
        // Fallback dropdown range so UI remains usable even if backend starts late
        setSeasons(Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i));
      })
      .finally(() => {
        if (active) setLoadingSeasons(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Fetch calendar whenever selectedYear changes
  useEffect(() => {
    let active = true;
    setLoadingCalendar(true);
    setCalendarError(null);
    setRoundError(null);
    setTelemetryError(null);
    setCalendar([]);
    setDrivers([]);
    setDriver1Id('');
    setDriver2Id('');
    setResultsData(null);
    setComparison(null);

    fetchCalendar(selectedYear)
      .then((rounds) => {
        if (!active) return;
        setCalendar(rounds);
        if (rounds.length === 0) {
          setSelectedRound('');
          return;
        }
        if (
          !appliedInitialRound.current &&
          initialRoundParam &&
          rounds.some((r) => r.round === initialRoundParam)
        ) {
          appliedInitialRound.current = true;
          setSelectedRound(initialRoundParam);
        } else {
          appliedInitialRound.current = true;
          setSelectedRound(rounds[0].round);
        }
      })
      .catch((err) => {
        if (!active) return;
        setCalendarError(
          err instanceof ApiError
            ? err.message
            : `Unable to load ${selectedYear} calendar.`
        );
        setSelectedRound('');
      })
      .finally(() => {
        if (active) setLoadingCalendar(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear, initialRoundParam]);

  // 3. Fetch race drivers + classification & standings when year/round changes
  useEffect(() => {
    if (!selectedRound) return;
    let active = true;
    setLoadingRoundData(true);
    setRoundError(null);
    setTelemetryError(null);
    setComparison(null);
    setDrivers([]);
    setResultsData(null);

    Promise.all([
      fetchRaceDrivers(selectedYear, selectedRound),
      fetchResultsAndStandings(selectedYear, selectedRound),
    ])
      .then(([raceDrivers, results]) => {
        if (!active) return;
        setDrivers(raceDrivers);
        setResultsData(results);

        if (raceDrivers.length > 0) {
          let first = raceDrivers[0].driver_id;
          if (!appliedInitialDriver.current && initialDriverParam) {
            const matched = raceDrivers.find(
              (d) =>
                d.driver_id.toLowerCase() === initialDriverParam.toLowerCase() ||
                (d.code && d.code.toLowerCase() === initialDriverParam.toLowerCase())
            );
            if (matched) {
              first = matched.driver_id;
            }
          }
          appliedInitialDriver.current = true;
          setDriver1Id(first);
          const second =
            raceDrivers.find((d) => d.driver_id !== first)?.driver_id ?? first;
          setDriver2Id(second);
        } else {
          setDriver1Id('');
          setDriver2Id('');
        }
      })
      .catch((err) => {
        if (!active) return;
        setRoundError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load race classification and driver list.'
        );
      })
      .finally(() => {
        if (active) setLoadingRoundData(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear, selectedRound, initialDriverParam]);

  // 4. Compare lap telemetry handler
  const handleCompareTelemetry = useCallback(async () => {
    if (!selectedRound || !driver1Id || !driver2Id) return;
    setLoadingTelemetry(true);
    setTelemetryError(null);
    try {
      const data = await compareTelemetry(
        selectedYear,
        selectedRound,
        driver1Id,
        driver2Id
      );
      setComparison(data);
    } catch (err) {
      setComparison(null);
      setTelemetryError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load lap telemetry comparison.'
      );
    } finally {
      setLoadingTelemetry(false);
    }
  }, [selectedYear, selectedRound, driver1Id, driver2Id]);

  const currentRoundMeta = useMemo(
    () => calendar.find((r) => r.round === selectedRound) ?? null,
    [calendar, selectedRound]
  );

  const selectedResult = useMemo(() => {
    if (!resultsData || !driver1Id) return null;
    return (
      resultsData.results.find((r) => r.driver_id === driver1Id) ?? null
    );
  }, [resultsData, driver1Id]);

  const selectedDriverMeta = useMemo(
    () => drivers.find((d) => d.driver_id === driver1Id) ?? null,
    [drivers, driver1Id]
  );

  const speedTrapDisplay = useMemo(() => {
    if (comparison && comparison.driver1.driver_id === driver1Id) {
      const speeds = comparison.driver1.speed_kph;
      if (speeds.length > 0) {
        return `${Math.round(Math.max(...speeds))} km/h`;
      }
    }
    if (comparison && comparison.driver2.driver_id === driver1Id) {
      const speeds = comparison.driver2.speed_kph;
      if (speeds.length > 0) {
        return `${Math.round(Math.max(...speeds))} km/h`;
      }
    }
    return '—';
  }, [comparison, driver1Id]);

  const bestLapDisplay = useMemo(() => {
    if (selectedResult?.fastest_lap_time) {
      return selectedResult.fastest_lap_time;
    }
    if (comparison && comparison.driver1.driver_id === driver1Id) {
      return comparison.driver1.lap_time;
    }
    if (comparison && comparison.driver2.driver_id === driver1Id) {
      return comparison.driver2.lap_time;
    }
    return '—';
  }, [selectedResult, comparison, driver1Id]);

  const noRaceDataYet =
    !loadingRoundData &&
    !roundError &&
    selectedRound !== '' &&
    resultsData !== null &&
    resultsData.results.length === 0;

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      <FilterBar
        id="driver-analytics-heading"
        eyebrow={
          currentRoundMeta
            ? `${selectedYear} • R${currentRoundMeta.round} — ${currentRoundMeta.event_name}`
            : `${selectedYear} Season • Weekend Report`
        }
        title={
          selectedDriverMeta
            ? `${selectedDriverMeta.number ? `#${selectedDriverMeta.number} ` : ''}${selectedDriverMeta.name} — Weekend Report`
            : 'Driver Analytics & Telemetry'
        }
        subtitle={
          selectedResult
            ? `${selectedResult.constructor} • Grid P${selectedResult.grid || '—'} → Finish ${selectedResult.position_text || selectedResult.position || '—'}`
            : currentRoundMeta?.circuit ||
              'Explore 1950–2026 race classifications, standings, and Speed vs. Distance lap telemetry.'
        }
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Season"
            value={selectedYear}
            disabled={loadingSeasons}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0 disabled:opacity-60"
          >
            {(seasons.length > 0 ? seasons : [selectedYear]).map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            aria-label="Grand Prix"
            value={selectedRound}
            disabled={loadingCalendar || calendar.length === 0}
            onChange={(e) => setSelectedRound(e.target.value)}
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0 disabled:opacity-60 max-w-[260px]"
          >
            {loadingCalendar ? (
              <option value="">Loading calendar...</option>
            ) : calendar.length === 0 ? (
              <option value="">No rounds available</option>
            ) : (
              calendar.map((round) => (
                <option key={round.round} value={round.round}>
                  R{round.round} — {round.event_name}
                </option>
              ))
            )}
          </select>
        </div>
      </FilterBar>

      {/* Inline Connection / Data Notices */}
      {seasonsError || calendarError || roundError ? (
        <div className="bg-surface border border-status-negative/40 rounded-lg px-4 py-3 flex items-start gap-3">
          <AlertCircle
            className="w-4 h-4 text-status-negative shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="font-body text-body-sm text-text-secondary">
            {seasonsError || calendarError || roundError}
          </p>
        </div>
      ) : null}

      {noRaceDataYet ? (
        <div className="bg-surface border border-border-subtle rounded-lg px-4 py-3 flex items-start gap-3">
          <Trophy
            className="w-4 h-4 text-podium-gold shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="font-body text-body-sm text-text-secondary">
            No official classification data is available yet for{' '}
            <span className="text-text-primary font-label">
              {selectedYear} R{selectedRound}
              {currentRoundMeta ? ` — ${currentRoundMeta.event_name}` : ''}
            </span>
            . This event may be upcoming or awaiting FIA publication.
          </p>
        </div>
      ) : null}

      {/* Driver Comparison Controls */}
      <section className="bg-surface border border-border-subtle rounded-lg p-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="driver1-select"
              className="font-label text-label-sm text-text-secondary uppercase tracking-wider"
            >
              Driver 1 (KPIs &amp; Cyan Trace)
            </label>
            <select
              id="driver1-select"
              value={driver1Id}
              disabled={loadingRoundData || drivers.length === 0}
              onChange={(e) => setDriver1Id(e.target.value)}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0 disabled:opacity-60"
            >
              {drivers.length === 0 ? (
                <option value="">
                  {loadingRoundData ? 'Loading drivers...' : 'No race drivers'}
                </option>
              ) : (
                drivers.map((d) => (
                  <option key={d.driver_id} value={d.driver_id}>
                    {d.name} ({d.constructor || d.driver_id})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="driver2-select"
              className="font-label text-label-sm text-text-secondary uppercase tracking-wider"
            >
              Driver 2 (Red Trace)
            </label>
            <select
              id="driver2-select"
              value={driver2Id}
              disabled={loadingRoundData || drivers.length === 0}
              onChange={(e) => setDriver2Id(e.target.value)}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0 disabled:opacity-60"
            >
              {drivers.length === 0 ? (
                <option value="">
                  {loadingRoundData ? 'Loading drivers...' : 'No race drivers'}
                </option>
              ) : (
                drivers.map((d) => (
                  <option key={d.driver_id} value={d.driver_id}>
                    {d.name} ({d.constructor || d.driver_id})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleCompareTelemetry()}
          disabled={
            loadingTelemetry ||
            loadingRoundData ||
            !selectedRound ||
            !driver1Id ||
            !driver2Id
          }
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity duration-state-change shrink-0"
        >
          {loadingTelemetry ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <GitCompare className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{loadingTelemetry ? 'Pulling Telemetry...' : 'Compare Telemetry'}</span>
        </button>
      </section>

      {/* 4 Driver KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Finish / Grid
            </span>
            <Activity className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>
          {loadingRoundData ? (
            <div className="h-7 w-28 rounded bg-surface-elevated animate-pulse" />
          ) : (
            <p className="font-mono text-mono-lg text-podium-gold tabular-nums">
              {selectedResult
                ? `P${selectedResult.position_text || selectedResult.position}`
                : '—'}{' '}
              <span className="text-mono-md text-text-secondary">
                / {selectedResult ? `P${selectedResult.grid || '—'}` : '—'}
              </span>
            </p>
          )}
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Best Race Lap
            </span>
            <Timer className="w-4 h-4 text-status-positive" aria-hidden="true" />
          </div>
          {loadingRoundData ? (
            <div className="h-7 w-28 rounded bg-surface-elevated animate-pulse" />
          ) : (
            <p className="font-mono text-mono-lg text-text-primary tabular-nums">
              {bestLapDisplay}
            </p>
          )}
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Speed Trap
            </span>
            <Gauge className="w-4 h-4 text-team-mercedes" aria-hidden="true" />
          </div>
          {loadingTelemetry ? (
            <div className="h-7 w-28 rounded bg-surface-elevated animate-pulse" />
          ) : (
            <p className="font-mono text-mono-lg text-text-primary tabular-nums">
              {speedTrapDisplay}
            </p>
          )}
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
            Weekend Points
          </span>
          {loadingRoundData ? (
            <div className="h-7 w-24 rounded bg-surface-elevated animate-pulse" />
          ) : (
            <p className="font-mono text-mono-lg text-text-primary tabular-nums">
              {selectedResult ? `+${selectedResult.points} PTS` : '—'}
            </p>
          )}
          {selectedResult ? (
            <span className="font-body text-body-sm text-text-secondary">
              {selectedResult.time_or_status}
            </span>
          ) : null}
        </article>
      </section>

      {/* Plotly Telemetry Comparison */}
      <TelemetryChart
        comparison={comparison}
        loading={loadingTelemetry}
        error={telemetryError}
      />

      {/* Race Classification / Standings + AI Race Strategist */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-surface border border-border-subtle rounded-lg overflow-hidden">
          <header className="px-5 py-3.5 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline text-headline-sm text-text-primary">
              {activeTableTab === 'classification'
                ? 'Race Classification'
                : 'Driver Championship Standings'}
            </h2>
            <div className="inline-flex p-1 rounded-lg bg-background border border-border-subtle">
              <button
                type="button"
                onClick={() => setActiveTableTab('classification')}
                className={
                  activeTableTab === 'classification'
                    ? 'px-3 py-1 rounded bg-surface-elevated text-text-primary font-label text-label-sm'
                    : 'px-3 py-1 rounded text-text-secondary hover:text-text-primary font-label text-label-sm'
                }
              >
                Classification
              </button>
              <button
                type="button"
                onClick={() => setActiveTableTab('standings')}
                className={
                  activeTableTab === 'standings'
                    ? 'px-3 py-1 rounded bg-surface-elevated text-text-primary font-label text-label-sm'
                    : 'px-3 py-1 rounded text-text-secondary hover:text-text-primary font-label text-label-sm'
                }
              >
                Standings
              </button>
            </div>
          </header>

          {loadingRoundData ? (
            <div className="p-5 flex flex-col gap-3 animate-pulse">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-8 rounded bg-surface-elevated" />
              ))}
            </div>
          ) : activeTableTab === 'classification' ? (
            <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-surface-elevated border-b border-border-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Pos
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Driver
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Constructor
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Grid
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Laps
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Time / Status
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary text-right">
                      Pts
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle font-mono text-mono-sm tabular-nums">
                  {resultsData && resultsData.results.length > 0 ? (
                    resultsData.results.map((row) => {
                      const isD1 = row.driver_id === driver1Id;
                      const isD2 = row.driver_id === driver2Id;
                      return (
                        <tr
                          key={row.driver_id}
                          onClick={() => setDriver1Id(row.driver_id)}
                          className={
                            isD1
                              ? 'bg-team-mercedes/10 cursor-pointer'
                              : isD2
                                ? 'bg-primary/10 cursor-pointer'
                                : 'hover:bg-surface-elevated/50 cursor-pointer'
                          }
                        >
                          <td
                            className={`px-4 py-2.5 ${row.position === '1' ? 'text-podium-gold' : 'text-text-primary'}`}
                          >
                            {row.position_text || row.position}
                          </td>
                          <td className="px-4 py-2.5 font-body text-text-primary whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="px-4 py-2.5 font-body text-text-secondary whitespace-nowrap">
                            {row.constructor}
                          </td>
                          <td className="px-4 py-2.5 text-text-secondary">
                            {row.grid || '—'}
                          </td>
                          <td className="px-4 py-2.5 text-text-secondary">
                            {row.laps}
                          </td>
                          <td className="px-4 py-2.5 text-text-secondary whitespace-nowrap">
                            {row.time_or_status}
                          </td>
                          <td className="px-4 py-2.5 text-text-primary text-right">
                            {row.points}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center font-body text-body-sm text-text-secondary"
                      >
                        No race classification available for this round yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-surface-elevated border-b border-border-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Pos
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Driver
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                      Constructor
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary text-right">
                      Wins
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary text-right">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle font-mono text-mono-sm tabular-nums">
                  {resultsData && resultsData.driver_standings.length > 0 ? (
                    resultsData.driver_standings.map((row) => (
                      <tr
                        key={row.driver_id}
                        className={
                          row.driver_id === driver1Id
                            ? 'bg-team-mercedes/10'
                            : 'hover:bg-surface-elevated/50'
                        }
                      >
                        <td
                          className={`px-4 py-2.5 ${row.position === 1 ? 'text-podium-gold' : 'text-text-primary'}`}
                        >
                          P{row.position}
                        </td>
                        <td className="px-4 py-2.5 font-body text-text-primary whitespace-nowrap">
                          {row.name}
                        </td>
                        <td className="px-4 py-2.5 font-body text-text-secondary whitespace-nowrap">
                          {row.constructor}
                        </td>
                        <td className="px-4 py-2.5 text-text-secondary text-right">
                          {row.wins}
                        </td>
                        <td className="px-4 py-2.5 text-text-primary text-right">
                          {row.points}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center font-body text-body-sm text-text-secondary"
                      >
                        No championship standings available for this round yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <ChatWidget
            year={selectedYear}
            roundNum={selectedRound || undefined}
            driver1={driver1Id || undefined}
            driver2={driver2Id || undefined}
            eventLabel={
              currentRoundMeta
                ? `${selectedYear} R${currentRoundMeta.round} • ${currentRoundMeta.event_name}`
                : `${selectedYear}`
            }
          />
        </div>
      </section>
    </main>
  );
}
