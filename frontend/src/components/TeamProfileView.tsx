'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Calendar, Info } from 'lucide-react';
import { F1CarSvg } from '@/components/F1CarSvg';
import {
  ApiCalendarRound,
  ApiConstructorStandingsResponse,
  ApiDriverStandingsResponse,
  ApiError,
  fetchCalendar,
  fetchSeasons,
  getConstructorStandings,
  getDriverStandings,
} from '@/lib/api';
import {
  getConstructorColor,
  getConstructorMeta,
  normalizeConstructorId,
} from '@/lib/constructors';

interface TeamProfileViewProps {
  initialConstructorId?: string;
}

const LINEAGE_GRID_COLS: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
};

export function TeamProfileView({ initialConstructorId }: TeamProfileViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlYear = Number(searchParams.get('year'));
  const urlConstructor =
    searchParams.get('constructor') ||
    searchParams.get('team') ||
    initialConstructorId ||
    '';

  const initialYear =
    Number.isFinite(urlYear) && urlYear >= 1950 && urlYear <= 2026
      ? urlYear
      : 2024;

  const [seasons, setSeasons] = useState<number[]>([]);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [selectedConstructorId, setSelectedConstructorId] = useState<string>(
    normalizeConstructorId(urlConstructor)
  );

  const [constructorsData, setConstructorsData] =
    useState<ApiConstructorStandingsResponse | null>(null);
  const [driversData, setDriversData] =
    useState<ApiDriverStandingsResponse | null>(null);
  const [calendar, setCalendar] = useState<ApiCalendarRound[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync if user navigates via query params
  useEffect(() => {
    const paramY = Number(searchParams.get('year'));
    if (Number.isFinite(paramY) && paramY >= 1950 && paramY <= 2026) {
      setSelectedYear(paramY);
    }
    const paramC =
      searchParams.get('constructor') ||
      searchParams.get('team') ||
      initialConstructorId ||
      '';
    if (paramC) {
      setSelectedConstructorId(normalizeConstructorId(paramC));
    }
  }, [searchParams, initialConstructorId]);

  useEffect(() => {
    let active = true;
    fetchSeasons()
      .then((list) => {
        if (active) setSeasons(list);
      })
      .catch(() => {
        if (active) {
          setSeasons(Array.from({ length: 2026 - 1950 + 1 }, (_, i) => 2026 - i));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getConstructorStandings(selectedYear),
      getDriverStandings(selectedYear),
      fetchCalendar(selectedYear),
    ])
      .then(([wccRes, wdcRes, calRes]) => {
        if (!active) return;
        setConstructorsData(wccRes);
        setDriversData(wdcRes);
        setCalendar(calRes);

        if (wccRes.standings.length > 0) {
          const exists = wccRes.standings.some(
            (c) => c.constructor_id === selectedConstructorId
          );
          if (!exists) {
            setSelectedConstructorId(wccRes.standings[0].constructor_id);
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : `Failed to load ${selectedYear} constructor profile.`
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear]);

  const activeConstructor = useMemo(() => {
    const list = constructorsData?.standings ?? [];
    if (list.length === 0) return null;
    return (
      list.find((c) => c.constructor_id === selectedConstructorId) ?? list[0]
    );
  }, [constructorsData, selectedConstructorId]);

  const teamDrivers = useMemo(() => {
    if (!activeConstructor || !driversData) return [];
    return driversData.standings.filter(
      (d) =>
        d.constructor_id === activeConstructor.constructor_id ||
        d.constructor.toLowerCase() === activeConstructor.name.toLowerCase()
    );
  }, [activeConstructor, driversData]);

  const styleMeta = activeConstructor
    ? getConstructorMeta(activeConstructor.constructor_id)
    : { color: '#E10600' };
  const accentColor = activeConstructor
    ? getConstructorColor(activeConstructor.constructor_id)
    : '#E10600';

  const lineageList = styleMeta.lineage ?? [];
  const lineageColClass =
    LINEAGE_GRID_COLS[Math.min(Math.max(lineageList.length, 1), 4)] ??
    'md:grid-cols-3';

  function updateRoute(nextYear: number, nextConstructor: string) {
    setSelectedYear(nextYear);
    setSelectedConstructorId(nextConstructor);
    router.replace(
      `/team-profile?constructor=${encodeURIComponent(nextConstructor)}&year=${nextYear}`,
      { scroll: false }
    );
  }

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      {/* Breadcrumb & Selectors */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link
            href={`/teams?year=${selectedYear}`}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-text-secondary hover:text-text-primary self-start"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to {selectedYear} Teams Grid</span>
          </Link>
          <div className="flex items-center gap-3 mt-1">
            <span
              className="w-1.5 h-7 rounded-full inline-block"
              style={{ backgroundColor: accentColor }}
            />
            <h1 className="font-headline text-headline-lg text-text-primary">
              {loading
                ? 'Loading Constructor...'
                : activeConstructor
                  ? activeConstructor.name
                  : `Constructor Profile (${selectedYear})`}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="profile-season"
              className="font-label text-label-md text-text-secondary"
            >
              Season
            </label>
            <select
              id="profile-season"
              value={selectedYear}
              onChange={(e) => {
                const yr = Number(e.target.value);
                setSelectedYear(yr);
                router.replace(
                  `/team-profile?constructor=${encodeURIComponent(selectedConstructorId)}&year=${yr}`,
                  { scroll: false }
                );
              }}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0"
            >
              {(seasons.length > 0 ? seasons : [selectedYear]).map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="profile-team"
              className="font-label text-label-md text-text-secondary"
            >
              Constructor
            </label>
            <select
              id="profile-team"
              value={activeConstructor?.constructor_id ?? ''}
              disabled={
                loading ||
                !constructorsData?.available ||
                constructorsData.standings.length === 0
              }
              onChange={(e) => updateRoute(selectedYear, e.target.value)}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0 disabled:opacity-60"
            >
              {(constructorsData?.standings ?? []).length === 0 ? (
                <option value="">Unavailable</option>
              ) : (
                (constructorsData?.standings ?? []).map((t) => (
                  <option key={t.constructor_id} value={t.constructor_id}>
                    P{t.position} — {t.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>
      </section>

      {error ? (
        <div className="bg-surface border border-status-negative/40 rounded-lg px-4 py-3 flex items-start gap-3">
          <AlertCircle
            className="w-4 h-4 text-status-negative shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="font-body text-body-sm text-text-secondary">{error}</p>
        </div>
      ) : null}

      {!loading && !error && constructorsData && !constructorsData.available ? (
        <div className="bg-surface border border-podium-gold/40 rounded-lg px-5 py-6 flex items-start gap-3">
          <Info
            className="w-5 h-5 text-podium-gold shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-headline text-headline-sm text-text-primary">
              No Constructor Standings for {selectedYear}
            </h2>
            <p className="font-body text-body-md text-text-secondary mt-1">
              {constructorsData.note ||
                "Constructors' Championship standings are unavailable for this season."}
            </p>
          </div>
        </div>
      ) : null}

      {/* Team Summary KPIs */}
      {loading ? (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-surface border border-border-subtle rounded-lg p-5 h-36 animate-pulse"
            />
          ))}
        </section>
      ) : activeConstructor ? (
        <>
          <section
            aria-label="Team Summary KPIs"
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
          >
            <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2 h-full">
              <span className="font-label text-label-md text-text-secondary uppercase tracking-wider">
                {selectedYear} Constructor Standing
              </span>
              <p className="font-mono text-mono-lg text-podium-gold tabular-nums">
                P{activeConstructor.position}
              </p>
              <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                {activeConstructor.points} Pts | {activeConstructor.wins}{' '}
                {activeConstructor.wins === 1 ? 'Win' : 'Wins'} |{' '}
                {activeConstructor.nationality}
              </p>
            </article>

            <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2 h-full">
              <span className="font-label text-label-md text-text-secondary uppercase tracking-wider">
                Constructor Profile
              </span>
              <p className="font-mono text-mono-lg text-text-primary">
                {activeConstructor.constructor_id}
              </p>
              <p className="font-body text-body-sm text-text-secondary">
                Nationality: {activeConstructor.nationality || '—'}
                {styleMeta.base ? ` | Base: ${styleMeta.base}` : ''}
              </p>
            </article>

            <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-3 h-full">
              <span className="font-label text-label-md text-text-secondary uppercase tracking-wider">
                {selectedYear} Driver Lineup &amp; WDC
              </span>
              <div className="flex flex-col gap-2">
                {teamDrivers.length > 0 ? (
                  teamDrivers.map((driver) => (
                    <div
                      key={driver.driver_id}
                      className="flex items-center justify-between gap-2 bg-surface-elevated rounded px-3 py-2 border border-border-subtle"
                    >
                      <div>
                        <p className="font-label text-label-md text-text-primary">
                          {driver.name}
                          {driver.number ? ` #${driver.number}` : ''}
                        </p>
                        <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                          P{driver.position} ({driver.points} pts • {driver.wins}{' '}
                          {driver.wins === 1 ? 'win' : 'wins'})
                        </p>
                      </div>
                      <Link
                        href={`/driver-analytics?year=${selectedYear}&gp=${calendar[0]?.round ?? '1'}&driver=${encodeURIComponent(driver.driver_id)}`}
                        className="font-label text-label-sm text-text-primary underline decoration-primary underline-offset-4 hover:opacity-85 whitespace-nowrap"
                      >
                        Report -&gt;
                      </Link>
                    </div>
                  ))
                ) : (
                  <p className="font-body text-body-sm text-text-secondary">
                    No driver standings recorded for {activeConstructor.name} in{' '}
                    {selectedYear}.
                  </p>
                )}
              </div>
            </article>
          </section>

          {/* Driver Car Showcase */}
          {teamDrivers.length > 0 ? (
            <section
              aria-label="Driver Car Showcase"
              className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch"
            >
              {teamDrivers.slice(0, 2).map((driver, idx) => (
                <article
                  key={driver.driver_id}
                  className="bg-surface border border-border-subtle rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-2">
                    <h2 className="font-headline text-headline-sm text-text-primary">
                      {driver.name}
                      {driver.number ? ` (#${driver.number})` : ''}
                    </h2>
                    <span
                      className={
                        idx === 0
                          ? 'px-2.5 py-0.5 rounded-full bg-surface-elevated border border-border-subtle font-label text-label-sm text-text-secondary'
                          : 'px-2.5 py-0.5 rounded-full bg-podium-gold/15 border border-podium-gold/40 font-label text-label-sm text-podium-gold'
                      }
                    >
                      P{driver.position} WDC
                    </span>
                  </div>
                  <div className="h-44 bg-background flex items-center justify-center p-4">
                    <F1CarSvg
                      color={accentColor}
                      num={driver.number || driver.code || String(idx + 1)}
                      tcamColor={idx === 0 ? '#0B0E14' : '#FACC15'}
                    />
                  </div>
                  <div className="px-5 py-3 bg-surface-elevated border-t border-border-subtle flex items-center justify-between">
                    <span className="font-mono text-mono-md text-text-primary tabular-nums">
                      {driver.wins} {driver.wins === 1 ? 'Win' : 'Wins'} |{' '}
                      {driver.points} Pts
                    </span>
                    <span className="font-label text-label-sm text-text-secondary">
                      {driver.nationality}
                    </span>
                  </div>
                </article>
              ))}
            </section>
          ) : null}

          {/* Historical Lineage (when known) */}
          {lineageList.length > 0 ? (
            <section
              aria-labelledby="lineage-heading"
              className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-4"
            >
              <h2
                id="lineage-heading"
                className="font-headline text-headline-sm text-text-primary"
              >
                Team Lineage &amp; Ownership Timeline
              </h2>
              <div className={`grid grid-cols-1 ${lineageColClass} gap-4`}>
                {lineageList.map((item, idx) => {
                  const [era, ...rest] = item.split(': ');
                  const desc = rest.join(': ');
                  const isLast = idx === lineageList.length - 1;
                  return (
                    <div
                      key={item}
                      className={
                        isLast
                          ? 'bg-surface-elevated border border-primary rounded p-4 flex flex-col gap-1'
                          : 'bg-surface-elevated border border-border-subtle rounded p-4 flex flex-col gap-1'
                      }
                    >
                      <span className="font-mono text-mono-sm text-text-secondary">
                        {era}
                      </span>
                      <span className="font-label text-label-md text-text-primary">
                        {desc}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Season Calendar & Direct Telemetry Links */}
          <section className="bg-surface border border-border-subtle rounded-lg overflow-hidden">
            <header className="px-5 py-4 border-b border-border-subtle bg-surface-elevated flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" aria-hidden="true" />
                <h2 className="font-headline text-headline-sm text-text-primary">
                  {selectedYear} Race Calendar ({calendar.length} Rounds)
                </h2>
              </div>
              <span className="font-mono text-mono-sm text-text-secondary">
                Select round for Driver Analytics
              </span>
            </header>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-border-subtle">
              {calendar.map((round) => (
                <Link
                  key={round.round}
                  href={`/driver-analytics?year=${selectedYear}&gp=${encodeURIComponent(round.round)}&driver=${encodeURIComponent(teamDrivers[0]?.driver_id ?? '')}`}
                  className="bg-surface hover:bg-surface-elevated px-5 py-3.5 flex items-center justify-between gap-3 transition-colors duration-state-change"
                >
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-text-primary truncate">
                      R{round.round} — {round.event_name}
                    </p>
                    <p className="font-body text-body-sm text-text-secondary truncate">
                      {round.circuit}
                    </p>
                  </div>
                  <span className="font-mono text-mono-sm text-text-muted shrink-0 tabular-nums">
                    {round.date}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </main>
  );
}
