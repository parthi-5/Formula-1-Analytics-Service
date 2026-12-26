'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { F1CarSvg } from '@/components/F1CarSvg';
import { CALENDAR_2026, TEAMS_DATA, TEAMS_LIST } from '@/data/teams';
import { TeamId } from '@/types/f1';

interface TeamProfileViewProps {
  teamId: TeamId;
}

const LINEAGE_GRID_COLS: Record<number, string> = {
  1: 'md:grid-cols-1',
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-4',
};

export function TeamProfileView({ teamId }: TeamProfileViewProps) {
  const router = useRouter();
  const [season, setSeason] = useState<'2026' | '2025' | '2024'>('2026');
  const [roundIdx, setRoundIdx] = useState(0);

  const team = TEAMS_DATA[teamId];
  const currentRound = CALENDAR_2026[roundIdx] ?? CALENDAR_2026[0];
  const highlight = team.highlights[currentRound.id];
  const lineageColClass =
    LINEAGE_GRID_COLS[Math.min(team.lineage.length, 4)] ?? 'md:grid-cols-3';

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      {/* Breadcrumb & Selectors */}
      <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Link
            href="/teams"
            className="inline-flex items-center gap-1.5 font-label text-label-md text-text-secondary hover:text-text-primary self-start"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to All Teams Grid</span>
          </Link>
          <div className="flex items-center gap-3 mt-1">
            <span
              className="w-1.5 h-7 rounded-full inline-block"
              style={{ backgroundColor: team.color }}
            />
            <h1 className="font-headline text-headline-lg text-text-primary">
              {team.name}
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
              value={season}
              onChange={(e) =>
                setSeason(e.target.value as '2026' | '2025' | '2024')
              }
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0"
            >
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="profile-team"
              className="font-label text-label-md text-text-secondary"
            >
              Team
            </label>
            <select
              id="profile-team"
              value={team.id}
              onChange={(e) => {
                setRoundIdx(0);
                router.push(`/teams/${e.target.value}`);
              }}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0"
            >
              {TEAMS_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Team Summary KPIs (3 Columns) */}
      <section
        aria-label="Team Summary KPIs"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
      >
        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2 h-full">
          <span className="font-label text-label-md text-text-secondary uppercase tracking-wider">
            Constructor Standing
          </span>
          <p className="font-mono text-mono-lg text-podium-gold tabular-nums">
            {team.wcc}
          </p>
          <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
            {team.points} Pts | {team.wins} Wins | PU: {team.pu}
          </p>
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2 h-full">
          <span className="font-label text-label-md text-text-secondary uppercase tracking-wider">
            Leadership &amp; Chassis
          </span>
          <p className="font-mono text-mono-lg text-text-primary tabular-nums">
            {team.chassis}
          </p>
          <p className="font-body text-body-sm text-text-secondary">
            Team Principal: {team.principal} | Base: {team.base}
          </p>
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-3 h-full">
          <span className="font-label text-label-md text-text-secondary uppercase tracking-wider">
            Driver Lineup &amp; WDC Standings
          </span>
          <div className="flex flex-col gap-2">
            {[team.d1, team.d2].map((driver) => (
              <div
                key={driver.code}
                className="flex items-center justify-between gap-2 bg-surface-elevated rounded px-3 py-2 border border-border-subtle"
              >
                <div>
                  <p className="font-label text-label-md text-text-primary">
                    {driver.name} #{driver.num}
                  </p>
                  <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                    {driver.wdc}
                  </p>
                </div>
                <Link
                  href={`/driver-analytics?year=${season}&gp=r01&driver=${driver.code}`}
                  className="font-label text-label-sm text-text-primary underline decoration-primary underline-offset-4 hover:opacity-85 whitespace-nowrap"
                >
                  View P4 Report -&gt;
                </Link>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* Dual Car Showcase */}
      <section
        aria-label="Dual Car Showcase"
        className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch"
      >
        <article className="bg-surface border border-border-subtle rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-text-primary">
              Car #{team.d1.num} ({team.d1.name})
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-elevated border border-border-subtle font-label text-label-sm text-text-secondary">
              Black T-Cam
            </span>
          </div>
          <div className="h-44 bg-background flex items-center justify-center p-4">
            <F1CarSvg color={team.color} num={team.d1.num} tcamColor="#0B0E14" />
          </div>
          <div className="px-5 py-3 bg-surface-elevated border-t border-border-subtle flex items-center justify-between">
            <span className="font-mono text-mono-md text-text-primary tabular-nums">
              {team.d1.stats}
            </span>
            <span className="font-label text-label-sm text-text-secondary">
              {team.chassis}-01
            </span>
          </div>
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-text-primary">
              Car #{team.d2.num} ({team.d2.name})
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-podium-gold/15 border border-podium-gold/40 font-label text-label-sm text-podium-gold">
              Yellow T-Cam
            </span>
          </div>
          <div className="h-44 bg-background flex items-center justify-center p-4">
            <F1CarSvg color={team.color} num={team.d2.num} tcamColor="#FACC15" />
          </div>
          <div className="px-5 py-3 bg-surface-elevated border-t border-border-subtle flex items-center justify-between">
            <span className="font-mono text-mono-md text-text-primary tabular-nums">
              {team.d2.stats}
            </span>
            <span className="font-label text-label-sm text-text-secondary">
              {team.chassis}-02
            </span>
          </div>
        </article>
      </section>

      {/* Team Lineage & Ownership Timeline */}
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
          {team.lineage.map((item, idx) => {
            const [era, ...rest] = item.split(': ');
            const desc = rest.join(': ');
            const isLast = idx === team.lineage.length - 1;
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

      {/* Master-Detail Race Engineering Log (35% / 65%) */}
      <section
        aria-labelledby="race-log-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        <div className="lg:col-span-5 bg-surface border border-border-subtle rounded-lg overflow-hidden">
          <header className="px-5 py-4 border-b border-border-subtle bg-surface-elevated">
            <h2
              id="race-log-heading"
              className="font-headline text-headline-sm text-text-primary"
            >
              {season} Season Race Schedule &amp; Results (23 Rounds)
            </h2>
          </header>
          <div className="divide-y divide-border-subtle max-h-[520px] overflow-y-auto">
            {CALENDAR_2026.map((round, idx) => {
              const hl = team.highlights[round.id];
              const resText = hl
                ? hl.res
                : `${team.d1.code} ${team.baseFinish[0]} • ${team.d2.code} ${team.baseFinish[1]}`;
              const active = idx === roundIdx;
              return (
                <button
                  key={round.id}
                  type="button"
                  onClick={() => setRoundIdx(idx)}
                  className={
                    active
                      ? 'w-full text-left px-5 py-3 bg-surface-elevated border-l-2 border-primary flex items-center justify-between gap-3 transition-colors duration-state-change'
                      : 'w-full text-left px-5 py-3 hover:bg-surface-elevated/60 flex items-center justify-between gap-3 transition-colors duration-state-change'
                  }
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                      {round.id.toUpperCase()}
                    </span>
                    <span className="font-label text-label-md text-text-primary">
                      {round.name}
                    </span>
                  </div>
                  <span
                    className={
                      hl
                        ? 'font-mono text-mono-sm text-podium-gold tabular-nums'
                        : 'font-mono text-mono-sm text-text-secondary tabular-nums'
                    }
                  >
                    {resText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface border border-border-subtle rounded-lg p-6 flex flex-col gap-5">
          <header className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
            <div>
              <span className="font-mono text-mono-sm text-text-secondary">
                SELECTED GP ENGINEERING DRAWER
              </span>
              <h3 className="font-headline text-headline-md text-text-primary mt-0.5">
                {currentRound.id.toUpperCase()} — {currentRound.name}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setRoundIdx(
                    (prev) =>
                      (prev - 1 + CALENDAR_2026.length) % CALENDAR_2026.length
                  )
                }
                className="px-3 py-1.5 rounded bg-surface-elevated border border-border-subtle hover:border-primary font-label text-label-sm text-text-primary transition-colors duration-state-change"
              >
                &lt; Prev GP
              </button>
              <button
                type="button"
                onClick={() =>
                  setRoundIdx((prev) => (prev + 1) % CALENDAR_2026.length)
                }
                className="px-3 py-1.5 rounded bg-surface-elevated border border-border-subtle hover:border-primary font-label text-label-sm text-text-primary transition-colors duration-state-change"
              >
                Next GP &gt;
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-4">
            <div className="bg-surface-elevated border border-border-subtle rounded p-4">
              <h4 className="font-label text-label-md text-text-primary mb-1">
                Car Upgrades &amp; Technical Changes
              </h4>
              <p className="font-body text-body-sm text-text-secondary">
                {team.chassis} aero package tuned for {currentRound.name}{' '}
                downforce &amp; cooling requirements ({team.pu} PU mapping).
              </p>
            </div>
            <div className="bg-surface-elevated border border-border-subtle rounded p-4">
              <h4 className="font-label text-label-md text-text-primary mb-1">
                Race Strategy &amp; Pit Stops
              </h4>
              <p className="font-body text-body-sm text-text-secondary">
                2-stop / 1-stop race execution for {team.d1.name} &amp;{' '}
                {team.d2.name}; pit crew target &lt;2.4s.
              </p>
            </div>
            <div className="bg-surface-elevated border border-border-subtle rounded p-4">
              <h4 className="font-label text-label-md text-text-primary mb-1">
                Incidents &amp; Controversies
              </h4>
              <p className="font-body text-body-sm text-text-secondary">
                {highlight
                  ? 'Key championship milestone recorded — see AI summary below.'
                  : 'Clean race execution; zero FIA sporting penalties.'}
              </p>
            </div>
            <div className="bg-background border border-primary rounded-lg p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="w-4 h-4 text-primary shrink-0"
                  aria-hidden="true"
                />
                <h4 className="font-label text-label-md text-text-primary">
                  AI Friendly Explanation
                </h4>
              </div>
              <p className="font-body text-body-sm text-text-secondary">
                {highlight
                  ? highlight.ai
                  : `${team.name} executed a disciplined ${currentRound.name} weekend with ${team.chassis}, optimizing X-Mode deployment and tire thermal management.`}
              </p>
              <Link
                href={`/driver-analytics?year=${season}&gp=${currentRound.id}&driver=${team.d1.code}`}
                className="self-start font-label text-label-md text-text-primary underline decoration-primary underline-offset-4 hover:opacity-85"
              >
                Open Full Driver Telemetry in Page 4 -&gt;
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
