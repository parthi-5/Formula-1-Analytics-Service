'use client';

import { useMemo, useState } from 'react';
import { Brain } from 'lucide-react';
import { RaceResultsTable } from '@/components/RaceResultsTable';
import { CONTENDERS } from '@/data/predictor';
import {
  ContenderResult,
  GridOverride,
  PredictorMode,
  WeatherCondition,
} from '@/types/f1';

export function RacePodiumPredictor() {
  const [activeMode, setActiveMode] = useState<PredictorMode>('pre');
  const [weather, setWeather] = useState<WeatherCondition>('dry');
  const [scProb, setScProb] = useState(35);
  const [rainProb, setRainProb] = useState(10);
  const [override, setOverride] = useState<GridOverride>('default');

  const { results, featureImportance, aiOutlook } = useMemo(() => {
    const weatherMult =
      weather === 'wet' ? 1.0 : weather === 'mixed' ? 0.55 : 0.0;
    const effectiveWet = Math.min(1, rainProb / 100 + weatherMult * 0.5);
    const chaos = (scProb - 35) / 100;

    const scored = CONTENDERS.map((c, idx) => {
      let score = c.baseScore;
      if (activeMode === 'post') {
        if (c.id === 'VER') score += 9;
        if (c.id === 'PIA') score += 7;
      }
      score *= 1 + (c.wetSkill - 1) * effectiveWet * 2.2;
      score *= 1 + (c.chaosFactor - 1) * chaos * 1.8;

      if (override === 'swap') {
        if (idx === 0) score -= 11;
        if (idx === 1) score += 11;
      } else if (override === 'penalty' && idx === 0) {
        score -= 22;
      }
      return { ...c, score: Math.max(4, score) };
    });

    scored.sort((a, b) => b.score - a.score);
    const totalExp = scored.reduce(
      (sum, c) => sum + Math.pow(c.score / 20, 2.3),
      0
    );

    const computed: ContenderResult[] = scored.map((c, idx) => {
      const winPct = Math.max(
        1,
        Math.round((Math.pow(c.score / 20, 2.3) / totalExp) * 100)
      );
      const podPct = Math.min(
        92,
        Math.max(
          winPct + 4,
          Math.round(winPct * 1.7 + Math.max(0, 28 - idx * 4))
        )
      );
      return { ...c, winPct, podPct };
    });

    const fi =
      activeMode === 'post'
        ? [
            { label: 'Recent 5-Race Momentum', pct: 20, barClass: 'bg-primary' },
            {
              label: 'Circuit Archetype Match',
              pct: 25,
              barClass: 'bg-podium-gold',
            },
            {
              label: 'Projected Grid Pace',
              pct: 45,
              barClass: 'bg-status-positive',
            },
            {
              label: 'Constructor Reliability',
              pct: 10,
              barClass: 'bg-team-mercedes',
            },
          ]
        : [
            { label: 'Recent 5-Race Momentum', pct: 35, barClass: 'bg-primary' },
            {
              label: 'Circuit Archetype Match',
              pct: 30,
              barClass: 'bg-podium-gold',
            },
            {
              label: 'Projected Grid Pace',
              pct: 25,
              barClass: 'bg-status-positive',
            },
            {
              label: 'Constructor Reliability',
              pct: 10,
              barClass: 'bg-team-mercedes',
            },
          ];

    const [p1, p2] = computed;
    const modeLabel =
      activeMode === 'post'
        ? 'Post-Qualifying Live grid pace'
        : 'Pre-Weekend long-run telemetry';
    const scNote =
      scProb >= 60
        ? 'Elevated Safety Car probability compresses pit windows and boosts undercut variance for midfield runners.'
        : 'Low-to-moderate Safety Car risk favors clean-air track position and 1-stop Medium-Hard execution.';
    const rainNote =
      effectiveWet > 0.45
        ? ` Wet/mixed conditions significantly elevate ${p1.driver} and ${p2.driver} on Intermediate crossover laps.`
        : '';

    return {
      results: computed,
      featureImportance: fi,
      aiOutlook: `Based on ${modeLabel}, ${p1.driver} (${p1.team}) leads the Yas Marina simulation at ${p1.winPct}% win probability ahead of ${p2.driver} (${p2.winPct}%). ${scNote}${rainNote}`,
    };
  }, [activeMode, override, rainProb, scProb, weather]);

  const [p1, p2, p3] = results;

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6">
      {/* Predictor Control Banner */}
      <section className="bg-surface border border-border-subtle rounded-xl p-6 flex flex-col gap-4">
        <div>
          <span className="font-mono text-mono-sm text-status-positive uppercase">
            ML RACE SIMULATOR • XGBOOST + FASTF1
          </span>
          <h1 className="font-headline text-headline-lg text-text-primary mt-1">
            Upcoming: 2026 Abu Dhabi Grand Prix - Yas Marina Circuit
          </h1>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
          <div
            role="group"
            aria-label="Prediction Model Mode"
            className="inline-flex flex-wrap p-1 rounded-lg bg-background border border-border-subtle"
          >
            <button
              type="button"
              onClick={() => setActiveMode('pre')}
              className={
                activeMode === 'pre'
                  ? 'px-3 py-1.5 rounded bg-surface-elevated text-text-primary font-label text-label-sm whitespace-nowrap'
                  : 'px-3 py-1.5 rounded text-text-secondary hover:text-text-primary font-label text-label-sm whitespace-nowrap'
              }
            >
              Mode A: Pre-Weekend (&lt;50 KB)
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('post')}
              className={
                activeMode === 'post'
                  ? 'px-3 py-1.5 rounded bg-surface-elevated text-text-primary font-label text-label-sm whitespace-nowrap'
                  : 'px-3 py-1.5 rounded text-text-secondary hover:text-text-primary font-label text-label-sm whitespace-nowrap'
              }
            >
              Mode B: Post-Qualifying Live
            </button>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="weather-condition"
              className="font-label text-label-md text-text-secondary"
            >
              Weather
            </label>
            <select
              id="weather-condition"
              value={weather}
              onChange={(e) => setWeather(e.target.value as WeatherCondition)}
              className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0"
            >
              <option value="dry">Dry / Clear</option>
              <option value="mixed">Mixed</option>
              <option value="wet">Wet</option>
            </select>
          </div>
        </div>
      </section>

      {/* Predicted Podium Stage */}
      <section
        aria-labelledby="podium-stage-heading"
        className="flex flex-col gap-4"
      >
        <h2
          id="podium-stage-heading"
          className="font-headline text-headline-md text-text-primary"
        >
          Predicted Podium Stage
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          {/* P2 */}
          <article className="order-2 md:order-1 bg-surface border border-border-subtle rounded-lg overflow-hidden">
            <div
              className="h-1 w-full"
              style={{ backgroundColor: p2.color }}
            />
            <div className="p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-mono-lg text-text-secondary tabular-nums">
                  P2
                </span>
                <span className="font-label text-label-sm text-text-secondary">
                  {p2.team}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm text-text-primary">
                {p2.driver}
              </h3>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
                <div>
                  <span className="font-label text-label-sm text-text-secondary">
                    Podium %
                  </span>
                  <p className="font-mono text-mono-md text-text-primary tabular-nums">
                    {p2.podPct}%
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-text-secondary">
                    Win %
                  </span>
                  <p className="font-mono text-mono-md text-text-primary tabular-nums">
                    {p2.winPct}%
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* P1 Elevated */}
          <article className="order-1 md:order-2 bg-surface border-2 border-podium-gold rounded-lg overflow-hidden md:-translate-y-2">
            <div className="h-1.5 w-full bg-podium-gold" />
            <div className="p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-mono-lg text-podium-gold tabular-nums">
                  P1
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-podium-gold/15 border border-podium-gold/40 font-label text-label-sm text-podium-gold">
                  FAVORITE • {p1.team}
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-text-primary">
                {p1.driver}
              </h3>
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border-subtle">
                <div>
                  <span className="font-label text-label-sm text-text-secondary">
                    Podium %
                  </span>
                  <p className="font-mono text-mono-lg text-podium-gold tabular-nums">
                    {p1.podPct}%
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-text-secondary">
                    Win %
                  </span>
                  <p className="font-mono text-mono-lg text-text-primary tabular-nums">
                    {p1.winPct}%
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* P3 */}
          <article className="order-3 bg-surface border border-border-subtle rounded-lg overflow-hidden">
            <div
              className="h-1 w-full"
              style={{ backgroundColor: p3.color }}
            />
            <div className="p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-mono-lg text-text-secondary tabular-nums">
                  P3
                </span>
                <span className="font-label text-label-sm text-text-secondary">
                  {p3.team}
                </span>
              </div>
              <h3 className="font-headline text-headline-sm text-text-primary">
                {p3.driver}
              </h3>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-subtle">
                <div>
                  <span className="font-label text-label-sm text-text-secondary">
                    Podium %
                  </span>
                  <p className="font-mono text-mono-md text-text-primary tabular-nums">
                    {p3.podPct}%
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-text-secondary">
                    Win %
                  </span>
                  <p className="font-mono text-mono-md text-text-primary tabular-nums">
                    {p3.winPct}%
                  </p>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* Bottom Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 flex flex-col gap-5">
          <RaceResultsTable
            title="Full Grid Probability Table (Top 10 Contenders)"
            results={results}
          />

          {/* What-If Scenario Sandbox */}
          <div className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <h3 className="font-headline text-headline-sm text-text-primary">
              What-If Scenario Sandbox
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="sc-slider"
                    className="font-label text-label-sm text-text-secondary"
                  >
                    Safety Car Probability
                  </label>
                  <span className="font-mono text-mono-sm text-text-primary tabular-nums">
                    {scProb}%
                  </span>
                </div>
                <input
                  id="sc-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={scProb}
                  onChange={(e) => setScProb(Number(e.target.value))}
                  className="accent-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="rain-slider"
                    className="font-label text-label-sm text-text-secondary"
                  >
                    Rain Risk
                  </label>
                  <span className="font-mono text-mono-sm text-text-primary tabular-nums">
                    {rainProb}%
                  </span>
                </div>
                <input
                  id="rain-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={rainProb}
                  onChange={(e) => setRainProb(Number(e.target.value))}
                  className="accent-primary"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="grid-override"
                className="font-label text-label-sm text-text-secondary"
              >
                Projected Grid Override
              </label>
              <select
                id="grid-override"
                value={override}
                onChange={(e) => setOverride(e.target.value as GridOverride)}
                className="bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-md text-text-primary focus:border-primary focus:ring-0"
              >
                <option value="default">Model Default</option>
                <option value="swap">Swap P1/P2</option>
                <option value="penalty">Top Contender +5 Grid Penalty</option>
              </select>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Model Feature Importance */}
          <div className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <h3 className="font-headline text-headline-sm text-text-primary">
              Model Feature Importance
            </h3>
            <div className="flex flex-col gap-3">
              {featureImportance.map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between font-label text-label-sm mb-1">
                    <span className="text-text-primary">{item.label}</span>
                    <span className="font-mono text-text-secondary tabular-nums">
                      {item.pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className={`h-full transition-all duration-surface-enter ${item.barClass}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Race Outlook */}
          <div className="bg-surface border border-primary rounded-lg p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Brain
                className="w-5 h-5 text-primary shrink-0"
                aria-hidden="true"
              />
              <h3 className="font-headline text-headline-sm text-text-primary">
                AI Race Outlook
              </h3>
            </div>
            <p className="font-body text-body-md text-text-secondary">
              {aiOutlook}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
