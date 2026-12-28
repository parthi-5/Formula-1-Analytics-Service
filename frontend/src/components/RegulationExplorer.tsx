'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Brain,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Gauge,
  History,
  Info,
  Leaf,
  Trophy,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ERA_ORDER, GLOSSARY_ITEMS, REGULATION_ERAS } from '@/data/regulations';
import {
  ApiConstructorStandingsResponse,
  ApiDriverStandingsResponse,
  ApiError,
  fetchSeasons,
  getConstructorStandings,
  getDriverStandings,
} from '@/lib/api';
import { getConstructorColor } from '@/lib/constructors';
import { EraKey, GlossaryItem } from '@/types/f1';

export function RegulationExplorer() {
  const [selectedEra, setSelectedEra] = useState<EraKey>('2026');
  const [activeGlossary, setActiveGlossary] = useState<GlossaryItem | null>(
    null
  );

  // Live Championship Standings Snapshot
  const [seasons, setSeasons] = useState<number[]>([]);
  const [standingsYear, setStandingsYear] = useState<number>(2024);
  const [constructorStandings, setConstructorStandings] =
    useState<ApiConstructorStandingsResponse | null>(null);
  const [driverStandings, setDriverStandings] =
    useState<ApiDriverStandingsResponse | null>(null);
  const [loadingStandings, setLoadingStandings] = useState(true);
  const [standingsError, setStandingsError] = useState<string | null>(null);

  const era = REGULATION_ERAS[selectedEra];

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
    setLoadingStandings(true);
    setStandingsError(null);

    Promise.all([
      getConstructorStandings(standingsYear),
      getDriverStandings(standingsYear),
    ])
      .then(([wcc, wdc]) => {
        if (!active) return;
        setConstructorStandings(wcc);
        setDriverStandings(wdc);
      })
      .catch((err) => {
        if (!active) return;
        setStandingsError(
          err instanceof ApiError
            ? err.message
            : `Unable to load ${standingsYear} championship standings.`
        );
      })
      .finally(() => {
        if (active) setLoadingStandings(false);
      });

    return () => {
      active = false;
    };
  }, [standingsYear]);

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-8">
      {/* Section 1: Hero Banner */}
      <section
        aria-labelledby="hero-title"
        className="bg-surface border border-border-subtle rounded-xl p-6 md:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
      >
        <div className="flex flex-col gap-4 max-w-3xl">
          <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-surface-elevated border border-border-subtle">
            <Gauge className="w-4 h-4 text-primary" aria-hidden="true" />
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Formula 1 Analytics &amp; Engineering Platform
            </span>
          </div>
          <h1
            id="hero-title"
            className="font-display text-display-lg-mobile lg:text-display-lg text-text-primary text-balance"
          >
            What is Formula 1?
          </h1>
          <ul className="flex flex-col gap-2.5 text-text-secondary font-body text-body-md">
            <li className="flex items-start gap-2.5">
              <ChevronRight
                className="w-4 h-4 text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                The pinnacle of international motorsport featuring constructors
                and drivers competing across global Grand Prix weekends since
                1950.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ChevronRight
                className="w-4 h-4 text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                A high-speed engineering and strategy championship where titles
                are decided by thousandths of a second.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ChevronRight
                className="w-4 h-4 text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Points are awarded to the top 10 finishers in each Grand Prix
                (25-18-15-12-10-8-6-4-2-1) plus Sprint race points.
              </span>
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-stretch gap-3 shrink-0">
          <a
            href="https://www.formula1.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-colors duration-state-change"
          >
            <span>Formula1.com</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
          <a
            href="https://www.fia.com/regulation/category/110"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-surface-elevated border border-border-subtle text-text-primary font-label text-label-lg hover:border-primary transition-colors duration-state-change"
          >
            <span>FIA.com Regulations</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Section 2: Live Championship Standings Snapshot (1950–2026) */}
      <section aria-labelledby="standings-heading" className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-podium-gold shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="standings-heading"
                className="font-headline text-headline-md text-text-primary"
              >
                Championship Standings Snapshot ({standingsYear})
              </h2>
              <p className="font-body text-body-sm text-text-secondary mt-0.5">
                Official historical and active standings fetched live from Jolpica (1950–2026).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label
              htmlFor="overview-standings-year"
              className="font-label text-label-md text-text-secondary"
            >
              Season
            </label>
            <select
              id="overview-standings-year"
              value={standingsYear}
              onChange={(e) => setStandingsYear(Number(e.target.value))}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0"
            >
              {(seasons.length > 0 ? seasons : [standingsYear]).map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {standingsError ? (
          <div className="bg-surface border border-status-negative/40 rounded-lg px-4 py-3 flex items-start gap-3">
            <AlertCircle
              className="w-4 h-4 text-status-negative shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="font-body text-body-sm text-text-secondary">
              {standingsError}
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Constructors' Standings */}
          <div className="bg-surface border border-border-subtle rounded-lg overflow-hidden flex flex-col">
            <header className="px-5 py-3.5 border-b border-border-subtle bg-surface-elevated flex items-center justify-between gap-2">
              <h3 className="font-headline text-headline-sm text-text-primary">
                Constructors&apos; Championship
              </h3>
              <Link
                href={`/teams?year=${standingsYear}`}
                className="font-label text-label-sm text-text-primary underline decoration-primary underline-offset-4 hover:opacity-85"
              >
                All Teams -&gt;
              </Link>
            </header>

            {loadingStandings ? (
              <div className="p-5 flex flex-col gap-2.5 animate-pulse">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="h-8 rounded bg-surface-elevated" />
                ))}
              </div>
            ) : constructorStandings && !constructorStandings.available ? (
              <div className="p-6 flex items-start gap-3">
                <Info
                  className="w-5 h-5 text-podium-gold shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="font-body text-body-sm text-text-secondary">
                  {constructorStandings.note ||
                    "Constructors' Championship standings are unavailable for this season."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border-subtle bg-background/50">
                      <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                        Pos
                      </th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary">
                        Constructor
                      </th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary text-right">
                        Wins
                      </th>
                      <th className="px-4 py-2.5 font-label text-label-sm text-text-secondary text-right">
                        Pts
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle font-mono text-mono-sm tabular-nums">
                    {(constructorStandings?.standings ?? [])
                      .slice(0, 10)
                      .map((row) => (
                        <tr
                          key={row.constructor_id}
                          className="hover:bg-surface-elevated/40"
                        >
                          <td
                            className={`px-4 py-2.5 ${row.position === 1 ? 'text-podium-gold' : 'text-text-primary'}`}
                          >
                            P{row.position}
                          </td>
                          <td className="px-4 py-2.5 font-body">
                            <Link
                              href={`/team-profile?constructor=${encodeURIComponent(row.constructor_id)}&year=${standingsYear}`}
                              className="inline-flex items-center gap-2 text-text-primary hover:underline"
                            >
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{
                                  backgroundColor: getConstructorColor(
                                    row.constructor_id
                                  ),
                                }}
                              />
                              {row.name}
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 text-text-secondary text-right">
                            {row.wins}
                          </td>
                          <td className="px-4 py-2.5 text-text-primary text-right">
                            {row.points}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Drivers' Standings */}
          <div className="bg-surface border border-border-subtle rounded-lg overflow-hidden flex flex-col">
            <header className="px-5 py-3.5 border-b border-border-subtle bg-surface-elevated flex items-center justify-between gap-2">
              <h3 className="font-headline text-headline-sm text-text-primary">
                Drivers&apos; Championship
              </h3>
              <Link
                href={`/driver-analytics?year=${standingsYear}`}
                className="font-label text-label-sm text-text-primary underline decoration-primary underline-offset-4 hover:opacity-85"
              >
                Driver Analytics -&gt;
              </Link>
            </header>

            {loadingStandings ? (
              <div className="p-5 flex flex-col gap-2.5 animate-pulse">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="h-8 rounded bg-surface-elevated" />
                ))}
              </div>
            ) : driverStandings && !driverStandings.available ? (
              <div className="p-6 flex items-start gap-3">
                <Info
                  className="w-5 h-5 text-podium-gold shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="font-body text-body-sm text-text-secondary">
                  {driverStandings.note ||
                    "Drivers' Championship standings are unavailable for this season."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border-subtle bg-background/50">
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
                        Pts
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle font-mono text-mono-sm tabular-nums">
                    {(driverStandings?.standings ?? [])
                      .slice(0, 10)
                      .map((row) => (
                        <tr
                          key={row.driver_id}
                          className="hover:bg-surface-elevated/40"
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
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Engine & Technical Regulations Explorer */}
      <section aria-labelledby="regulations-heading" className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2
              id="regulations-heading"
              className="font-headline text-headline-md text-text-primary"
            >
              Engine &amp; Technical Regulations Explorer
            </h2>
            <p className="font-body text-body-sm text-text-secondary mt-1">
              Compare FIA chassis, power unit, and aerodynamic rules across
              regulation eras.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label
              htmlFor="season-selector"
              className="font-label text-label-md text-text-secondary"
            >
              Select Era
            </label>
            <select
              id="season-selector"
              value={selectedEra}
              onChange={(e) => setSelectedEra(e.target.value as EraKey)}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0"
            >
              {ERA_ORDER.map((key) => (
                <option key={key} value={key}>
                  {REGULATION_ERAS[key].optionLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <article className="bg-surface border border-border-subtle hover:border-primary rounded-lg p-5 flex flex-col gap-3 h-full transition-colors duration-state-change">
            <header className="flex items-center justify-between gap-2">
              <h3 className="font-label text-label-md text-text-secondary uppercase tracking-wider">
                Power Unit Split
              </h3>
              <Zap className="w-5 h-5 text-primary" aria-hidden="true" />
            </header>
            <div className="flex flex-col gap-1.5">
              <p className="font-headline text-headline-md text-text-primary">
                {era.powerUnitHeadline}
              </p>
              <p className="font-body text-body-sm text-text-secondary text-pretty">
                {era.powerUnitSubtext}
              </p>
            </div>
          </article>

          <article className="bg-surface border border-border-subtle hover:border-primary rounded-lg p-5 flex flex-col gap-3 h-full transition-colors duration-state-change">
            <header className="flex items-center justify-between gap-2">
              <h3 className="font-label text-label-md text-text-secondary uppercase tracking-wider">
                100% Sustainable Fuel
              </h3>
              <Leaf className="w-5 h-5 text-status-positive" aria-hidden="true" />
            </header>
            <div className="flex flex-col gap-1.5">
              <p className="font-headline text-headline-md text-text-primary">
                {era.fuelHeadline}
              </p>
              <p className="font-body text-body-sm text-text-secondary text-pretty">
                {era.fuelSubtext}
              </p>
            </div>
          </article>

          <article className="bg-surface border border-border-subtle hover:border-primary rounded-lg p-5 flex flex-col gap-3 h-full transition-colors duration-state-change">
            <header className="flex items-center justify-between gap-2">
              <h3 className="font-label text-label-md text-text-secondary uppercase tracking-wider">
                Active Aerodynamics
              </h3>
              <Wind className="w-5 h-5 text-podium-gold" aria-hidden="true" />
            </header>
            <div className="flex flex-col gap-1.5">
              <p className="font-headline text-headline-md text-text-primary">
                {era.aeroHeadline}
              </p>
              <p className="font-body text-body-sm text-text-secondary text-pretty">
                {era.aeroSubtext}
              </p>
            </div>
          </article>
        </div>

        {/* Historical Archive Accordion */}
        <details className="bg-surface border border-border-subtle rounded-lg group">
          <summary className="px-5 py-4 cursor-pointer flex items-center justify-between gap-4 list-none">
            <div className="flex items-center gap-3">
              <History className="w-5 h-5 text-primary" aria-hidden="true" />
              <span className="font-label text-label-lg text-text-primary">
                View Year-by-Year Historical Regulation Archive (FIA - F1 Era
                Comparison)
              </span>
            </div>
            <ChevronDown
              className="w-5 h-5 text-text-secondary group-open:rotate-180 transition-transform duration-state-change"
              aria-hidden="true"
            />
          </summary>
          <div className="px-5 pb-5 pt-2 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ERA_ORDER.map((key) => {
              const item = REGULATION_ERAS[key];
              const isActive = key === selectedEra;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedEra(key)}
                  className={
                    isActive
                      ? 'text-left p-3.5 rounded bg-surface-elevated border border-primary flex flex-col gap-1 transition-colors duration-state-change'
                      : 'text-left p-3.5 rounded bg-surface-elevated border border-border-subtle hover:border-primary flex flex-col gap-1 transition-colors duration-state-change'
                  }
                >
                  <span
                    className={
                      isActive
                        ? 'font-mono text-mono-sm text-podium-gold'
                        : 'font-mono text-mono-sm text-text-secondary'
                    }
                  >
                    {item.pillRange}
                  </span>
                  <span className="font-label text-label-md text-text-primary">
                    {item.pillSummary}
                  </span>
                </button>
              );
            })}
          </div>
        </details>
      </section>

      {/* Section 4: AI Beginner-Friendly Breakdown */}
      <section
        aria-labelledby="ai-breakdown-heading"
        className="bg-surface border border-border-subtle rounded-xl p-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Brain className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
            <h2
              id="ai-breakdown-heading"
              className="font-headline text-headline-md text-text-primary"
            >
              AI Beginner-Friendly Breakdown: What This Means On Track
            </h2>
          </div>
          <span className="font-mono text-mono-sm text-text-secondary hidden sm:inline">
            GEMINI RACE BRIEF
          </span>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {era.aiBreakdown.map((item) => (
            <li
              key={item.title}
              className="bg-surface-elevated border border-border-subtle rounded-lg p-4 flex flex-col gap-2"
            >
              <h3 className="font-label text-label-lg text-text-primary">
                {item.title}
              </h3>
              <p className="font-body text-body-sm text-text-secondary">
                {item.body}
              </p>
            </li>
          ))}
        </ul>

        {/* Interactive Glossary Chips */}
        <div className="flex flex-col gap-3 pt-2 border-t border-border-subtle">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider mr-1">
              Quick Glossary:
            </span>
            {GLOSSARY_ITEMS.map((item) => {
              const selected = activeGlossary?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveGlossary(item)}
                  className={
                    selected
                      ? 'px-3 py-1.5 rounded-full bg-surface-elevated border border-primary font-label text-label-md text-text-primary transition-colors duration-state-change'
                      : 'px-3 py-1.5 rounded-full bg-surface-elevated border border-border-subtle hover:border-primary font-label text-label-md text-text-primary transition-colors duration-state-change'
                  }
                >
                  <span>{item.chipLabel}</span>
                </button>
              );
            })}
          </div>

          {activeGlossary ? (
            <div className="bg-background border border-primary rounded-lg p-4 flex items-start justify-between gap-4">
              <div>
                <h4 className="font-label text-label-lg text-text-primary">
                  {activeGlossary.title}
                </h4>
                <p className="font-body text-body-sm text-text-secondary mt-1">
                  {activeGlossary.body}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close definition"
                onClick={() => setActiveGlossary(null)}
                className="text-text-secondary hover:text-text-primary"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
