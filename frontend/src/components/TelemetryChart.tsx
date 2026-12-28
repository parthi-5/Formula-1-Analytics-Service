'use client';

import { useEffect, useRef, useState } from 'react';
import { Activity, AlertCircle, Sparkles } from 'lucide-react';
import type { PlotlyConfig, PlotlyLayout, PlotlyTrace } from 'plotly.js-dist-min';
import type { ApiTelemetryCompareResponse } from '@/lib/api';

interface TelemetryChartProps {
  comparison: ApiTelemetryCompareResponse | null;
  loading?: boolean;
  error?: string | null;
  driver1Color?: string;
  driver2Color?: string;
}

export function TelemetryChart({
  comparison,
  loading = false,
  error = null,
  driver1Color = '#27F4D2',
  driver2Color = '#E10600',
}: TelemetryChartProps) {
  const plotRef = useRef<HTMLDivElement | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const container = plotRef.current;
    if (!container || !comparison) return;

    let cancelled = false;
    let observer: ResizeObserver | null = null;
    let plotlyModule: typeof import('plotly.js-dist-min').default | null = null;

    async function renderPlot() {
      try {
        setRenderError(null);
        const mod = await import('plotly.js-dist-min');
        const Plotly = mod.default;
        plotlyModule = Plotly;
        if (cancelled || !plotRef.current || !comparison) return;

        const traces: PlotlyTrace[] = [
          {
            x: comparison.distance_m,
            y: comparison.driver1.speed_kph,
            type: 'scatter',
            mode: 'lines',
            name: `${comparison.driver1.name} (${comparison.driver1.lap_time})`,
            line: { color: driver1Color, width: 2.2 },
            hovertemplate:
              '<b>%{fullData.name}</b><br>Dist: %{x:.0f} m<br>Speed: %{y:.1f} km/h<extra></extra>',
            yaxis: 'y',
          },
          {
            x: comparison.distance_m,
            y: comparison.driver2.speed_kph,
            type: 'scatter',
            mode: 'lines',
            name: `${comparison.driver2.name} (${comparison.driver2.lap_time})`,
            line: { color: driver2Color, width: 2.2 },
            hovertemplate:
              '<b>%{fullData.name}</b><br>Dist: %{x:.0f} m<br>Speed: %{y:.1f} km/h<extra></extra>',
            yaxis: 'y',
          },
          {
            x: comparison.distance_m,
            y: comparison.delta_s,
            type: 'scatter',
            mode: 'lines',
            name: `Delta (${comparison.driver2.driver_id} - ${comparison.driver1.driver_id})`,
            line: { color: '#FACC15', width: 1.5, dash: 'dot' },
            hovertemplate:
              '<b>Delta</b><br>Dist: %{x:.0f} m<br>Gap: %{y:+.3f} s<extra></extra>',
            yaxis: 'y2',
          },
        ];

        const layout: PlotlyLayout = {
          paper_bgcolor: '#141923',
          plot_bgcolor: '#0B0E14',
          autosize: true,
          font: {
            family: 'JetBrains Mono, Inter, sans-serif',
            color: '#94A3B8',
            size: 11,
          },
          margin: { l: 56, r: 58, t: 20, b: 48 },
          hovermode: 'x unified',
          showlegend: true,
          legend: {
            orientation: 'h',
            x: 0,
            y: 1.13,
            xanchor: 'left',
            yanchor: 'bottom',
            font: { color: '#F8FAFC', size: 11 },
          },
          xaxis: {
            title: { text: 'Distance (m)', font: { color: '#94A3B8', size: 11 } },
            gridcolor: '#1E2532',
            zerolinecolor: '#1E2532',
            linecolor: '#1E2532',
          },
          yaxis: {
            title: { text: 'Speed (km/h)', font: { color: '#94A3B8', size: 11 } },
            gridcolor: '#1E2532',
            zerolinecolor: '#1E2532',
            linecolor: '#1E2532',
          },
          yaxis2: {
            title: { text: 'Delta (s)', font: { color: '#FACC15', size: 11 } },
            overlaying: 'y',
            side: 'right',
            showgrid: false,
            zerolinecolor: '#334155',
            tickfont: { color: '#FACC15', size: 10 },
          },
        };

        const config: PlotlyConfig = {
          responsive: true,
          displaylogo: false,
          modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
        };

        await Plotly.react(plotRef.current, traces, layout, config);

        observer = new ResizeObserver(() => {
          if (plotRef.current && plotlyModule) {
            plotlyModule.Plots.resize(plotRef.current);
          }
        });
        observer.observe(plotRef.current);
      } catch (err) {
        if (!cancelled) {
          setRenderError(
            err instanceof Error ? err.message : 'Unable to render Plotly chart.'
          );
        }
      }
    }

    void renderPlot();

    return () => {
      cancelled = true;
      if (observer) observer.disconnect();
      if (container && plotlyModule) {
        plotlyModule.purge(container);
      }
    };
  }, [comparison, driver1Color, driver2Color]);

  return (
    <div className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-sm text-text-primary">
            Speed vs. Distance Telemetry Comparison
          </h2>
          <p className="font-body text-body-sm text-text-secondary mt-0.5">
            {comparison
              ? `${comparison.year} R${comparison.round} — ${comparison.event_name} (${comparison.circuit})`
              : 'Select two race drivers and pull telemetry to compare fastest-lap speed traces.'}
          </p>
        </div>

        {comparison ? (
          comparison.is_reconstructed ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-podium-gold/15 border border-podium-gold/40 font-label text-label-sm text-podium-gold whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Kinematic Era Reconstruction
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-status-positive/15 border border-status-positive/40 font-label text-label-sm text-status-positive whitespace-nowrap">
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              OpenF1 Live Telemetry
            </span>
          )
        ) : null}
      </div>

      {loading ? (
        <div className="h-[340px] rounded-lg bg-background border border-border-subtle p-6 flex flex-col justify-between animate-pulse">
          <div className="flex gap-4">
            <div className="h-3 w-40 rounded bg-surface-elevated" />
            <div className="h-3 w-40 rounded bg-surface-elevated" />
          </div>
          <div className="flex-1 my-4 rounded bg-surface-elevated/60" />
          <div className="h-3 w-56 rounded bg-surface-elevated self-center" />
        </div>
      ) : error || renderError ? (
        <div className="h-[240px] rounded-lg bg-background border border-status-negative/40 p-6 flex flex-col items-center justify-center text-center gap-2">
          <AlertCircle className="w-6 h-6 text-status-negative" aria-hidden="true" />
          <p className="font-label text-label-md text-text-primary">
            Telemetry Unavailable
          </p>
          <p className="font-body text-body-sm text-text-secondary max-w-lg">
            {error || renderError}
          </p>
        </div>
      ) : comparison ? (
        <>
          <div className="w-full h-[360px] rounded-lg overflow-hidden border border-border-subtle bg-surface">
            <div ref={plotRef} className="w-full h-full" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm font-body text-text-secondary">
            <span>{comparison.source_note}</span>
            <span className="font-mono text-mono-sm text-text-primary tabular-nums">
              Final Delta:{' '}
              {comparison.delta_s.length > 0
                ? `${comparison.delta_s[comparison.delta_s.length - 1] >= 0 ? '+' : ''}${comparison.delta_s[comparison.delta_s.length - 1].toFixed(3)}s`
                : 'N/A'}
            </span>
          </div>
        </>
      ) : (
        <div className="h-[300px] rounded-lg bg-background border border-dashed border-border-subtle p-6 flex flex-col items-center justify-center text-center gap-2">
          <Activity className="w-6 h-6 text-text-muted" aria-hidden="true" />
          <p className="font-label text-label-md text-text-primary">
            Ready to compare laps
          </p>
          <p className="font-body text-body-sm text-text-secondary max-w-md">
            Choose Driver 1 and Driver 2 above, then click{' '}
            <span className="text-text-primary font-label">Compare Telemetry</span>{' '}
            to load Speed vs. Distance traces.
          </p>
        </div>
      )}
    </div>
  );
}
