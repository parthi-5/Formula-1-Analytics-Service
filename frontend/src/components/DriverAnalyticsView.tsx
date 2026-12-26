'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Activity, AlertTriangle, Brain, Gauge, Timer } from 'lucide-react';
import { FilterBar } from '@/components/FilterBar';
import { TelemetryChart } from '@/components/TelemetryChart';
import { DRIVER_OPTIONS, DRIVER_PROFILES } from '@/data/drivers';
import { CALENDAR_2026 } from '@/data/teams';
import { TireCompound } from '@/types/f1';

const COMPOUND_META: Record<
  TireCompound,
  { label: string; badgeClass: string; barClass: string }
> = {
  S: {
    label: 'SOFT',
    badgeClass: 'text-tire-soft border-tire-soft/40 bg-tire-soft/15',
    barClass: 'bg-tire-soft',
  },
  M: {
    label: 'MEDIUM',
    badgeClass: 'text-tire-medium border-tire-medium/40 bg-tire-medium/15',
    barClass: 'bg-tire-medium',
  },
  H: {
    label: 'HARD',
    badgeClass: 'text-tire-hard border-tire-hard/40 bg-tire-hard/15',
    barClass: 'bg-tire-hard',
  },
  I: {
    label: 'INTER',
    badgeClass: 'text-tire-inter border-tire-inter/40 bg-tire-inter/15',
    barClass: 'bg-tire-inter',
  },
  W: {
    label: 'WET',
    badgeClass: 'text-tire-wet border-tire-wet/40 bg-tire-wet/15',
    barClass: 'bg-tire-wet',
  },
};

export function DriverAnalyticsView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const year = searchParams.get('year') || '2026';
  const gpId = searchParams.get('gp') || 'r01';
  const driverParam = (searchParams.get('driver') || 'ANT').toUpperCase();

  const profile =
    DRIVER_PROFILES[driverParam] ?? DRIVER_PROFILES.ANT ?? Object.values(DRIVER_PROFILES)[0];
  const round =
    CALENDAR_2026.find((r) => r.id === gpId) ?? CALENDAR_2026[0];

  function updateQuery(next: { year?: string; gp?: string; driver?: string }) {
    const params = new URLSearchParams();
    params.set('year', next.year ?? year);
    params.set('gp', next.gp ?? round.id);
    params.set('driver', next.driver ?? profile.code);
    router.push(`/driver-analytics?${params.toString()}`);
  }

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      {/* Subtle notice since Driver_Analytics.html in design-export matched Cadillac Team Profile */}
      <div className="bg-surface border border-status-warning/40 rounded-lg px-4 py-3 flex items-start gap-3">
        <AlertTriangle
          className="w-4 h-4 text-status-warning shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="font-body text-body-sm text-text-secondary">
          <span className="font-label text-text-primary">Preview layout:</span>{' '}
          The exported <code className="font-mono text-mono-sm text-text-primary">design-export/Driver_Analytics.html</code>{' '}
          file was an identical copy of <code className="font-mono text-mono-sm text-text-primary">Teamprofile_Cadillac.html</code>.
          This view uses matching F1 Analytics Hub design tokens and mock telemetry data until the original screen is re-exported.
        </p>
      </div>

      <FilterBar
        id="driver-analytics-heading"
        eyebrow={`${year} • ${round.id.toUpperCase()} — ${round.name}`}
        title={`#${profile.number} ${profile.name} — Weekend Report`}
        subtitle={`${profile.teamName} • Qualifying ${profile.qualifyingPos} → Race ${profile.finishPos}`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Season"
            value={year}
            onChange={(e) => updateQuery({ year: e.target.value })}
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-mono text-mono-md text-text-primary focus:border-primary focus:ring-0"
          >
            <option value="2026">2026</option>
            <option value="2025">2025</option>
            <option value="2024">2024</option>
          </select>

          <select
            aria-label="Grand Prix"
            value={round.id}
            onChange={(e) => updateQuery({ gp: e.target.value })}
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0"
          >
            {CALENDAR_2026.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id.toUpperCase()} — {r.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Driver"
            value={profile.code}
            onChange={(e) => updateQuery({ driver: e.target.value })}
            className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0"
          >
            {DRIVER_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </FilterBar>

      {/* Driver KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Finish / Grid
            </span>
            <Activity className="w-4 h-4 text-primary" aria-hidden="true" />
          </div>
          <p className="font-mono text-mono-lg text-podium-gold tabular-nums">
            {profile.finishPos}{' '}
            <span className="text-mono-md text-text-secondary">
              / {profile.qualifyingPos}
            </span>
          </p>
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Best Race Lap
            </span>
            <Timer className="w-4 h-4 text-status-positive" aria-hidden="true" />
          </div>
          <p className="font-mono text-mono-lg text-text-primary tabular-nums">
            {profile.bestLap}
          </p>
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
              Speed Trap
            </span>
            <Gauge className="w-4 h-4 text-team-mercedes" aria-hidden="true" />
          </div>
          <p className="font-mono text-mono-lg text-text-primary tabular-nums">
            {profile.topSpeedKph} km/h
          </p>
        </article>

        <article className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-2">
          <span className="font-label text-label-sm text-text-secondary uppercase tracking-wider">
            Weekend Points
          </span>
          <p className="font-mono text-mono-lg text-text-primary tabular-nums">
            +{profile.pointsEarned} PTS
          </p>
          <Link
            href={`/teams/${profile.teamId}`}
            className="font-label text-label-sm text-text-primary underline decoration-primary underline-offset-4 hover:opacity-85 self-start"
          >
            Inspect {profile.teamName} -&gt;
          </Link>
        </article>
      </section>

      {/* Telemetry Chart + Sector Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <TelemetryChart
            data={profile.telemetry}
            accentColor={profile.teamColor}
            driverLabel={`#${profile.number} ${profile.name}`}
          />
        </div>

        <div className="lg:col-span-4 bg-surface border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-4">
          <h2 className="font-headline text-headline-sm text-text-primary">
            Sector Pace Breakdown
          </h2>
          <div className="flex flex-col gap-3 flex-1 justify-center">
            {profile.sectors.map((s) => {
              const deltaClass =
                s.status === 'positive'
                  ? 'text-status-positive'
                  : s.status === 'negative'
                    ? 'text-status-negative'
                    : 'text-text-secondary';
              return (
                <div
                  key={s.label}
                  className="bg-surface-elevated border border-border-subtle rounded px-4 py-3 flex items-center justify-between"
                >
                  <span className="font-label text-label-md text-text-primary">
                    {s.label}
                  </span>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-mono-md text-text-primary">{s.time}</p>
                    <p className={`text-mono-sm ${deltaClass}`}>{s.delta}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tire Stints + AI Engineer Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
          <h2 className="font-headline text-headline-sm text-text-primary">
            Tire Strategy &amp; Stint Summary (58 Laps)
          </h2>
          <div className="flex flex-col gap-3">
            {profile.stints.map((stint, idx) => {
              const meta = COMPOUND_META[stint.compound];
              const laps = stint.endLap - stint.startLap + 1;
              const widthPct = Math.round((laps / 58) * 100);
              return (
                <div key={`${stint.compound}-${idx}`} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-mono-sm font-mono tabular-nums">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full border font-label text-label-sm ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-text-secondary">
                        Laps {stint.startLap}–{stint.endLap} ({laps} laps)
                      </span>
                    </div>
                    <span className="text-text-primary">Avg {stint.avgPace}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className={`h-full ${meta.barClass}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface border border-primary rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-text-primary">
              AI Weekend Brief
            </h2>
          </div>
          <p className="font-body text-body-md text-text-secondary">
            {profile.aiSummary}
          </p>
        </div>
      </section>
    </main>
  );
}
