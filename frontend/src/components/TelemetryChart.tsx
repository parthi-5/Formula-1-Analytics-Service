'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Gauge, Activity } from 'lucide-react';

// Dynamic import with SSR disabled to prevent 'window is not defined' during Next.js SSR
const Plot = dynamic(() => import('react-plotly.js'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] w-full flex flex-col items-center justify-center gap-3 bg-slate-900/40 rounded-xl border border-slate-800 text-slate-400">
      <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
      <span className="text-sm font-medium tracking-wide">Rendering Telemetry Canvas...</span>
    </div>
  ),
});

export interface TelemetrySeries {
  distance: number[];
  speed: number[];
  throttle?: number[];
}

export interface DriverTelemetryInfo {
  code: string;
  lap_time?: string | null;
  lap_time_sec?: number | null;
  top_speed_kmh?: number | null;
  telemetry: TelemetrySeries;
}

interface TelemetryChartProps {
  driver1: DriverTelemetryInfo | null;
  driver2: DriverTelemetryInfo | null;
  lapTimeDeltaSec?: number | null;
  fasterDriver?: string | null;
  sessionName?: string;
  isLoading?: boolean;
}

export default function TelemetryChart({
  driver1,
  driver2,
  lapTimeDeltaSec,
  fasterDriver,
  sessionName = 'Fastest Lap Speed Trace',
  isLoading = false,
}: TelemetryChartProps) {
  if (isLoading) {
    return (
      <div className="h-[420px] w-full flex flex-col items-center justify-center gap-4 bg-slate-900/50 rounded-2xl border border-slate-800 backdrop-blur-md">
        <div className="relative">
          <div className="w-12 h-12 border-2 border-red-500/20 border-t-red-500 rounded-full animate-spin" />
          <Activity className="w-5 h-5 text-red-500 absolute inset-0 m-auto animate-pulse" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-slate-200">Extracting High-Frequency Telemetry</p>
          <p className="text-xs text-slate-400 mt-1">Streaming car speed, distance, and sector markers...</p>
        </div>
      </div>
    );
  }

  if (!driver1 || !driver2 || !driver1.telemetry?.distance?.length || !driver2.telemetry?.distance?.length) {
    return (
      <div className="h-[420px] w-full flex flex-col items-center justify-center gap-3 bg-slate-900/30 rounded-2xl border border-dashed border-slate-800 text-slate-400 p-8 text-center">
        <Gauge className="w-12 h-12 text-slate-600 mb-1 stroke-1" />
        <h4 className="text-slate-300 font-medium text-base">No Telemetry Slices Loaded</h4>
        <p className="text-xs text-slate-500 max-w-sm">
          Select a season, Grand Prix, and two drivers from the control bar above and click &quot;Pull Telemetry&quot; to compare speed traces.
        </p>
      </div>
    );
  }

  // Plotly data traces
  const traces: any[] = [
    {
      x: driver1.telemetry.distance,
      y: driver1.telemetry.speed,
      type: 'scatter',
      mode: 'lines',
      name: `${driver1.code} (${driver1.top_speed_kmh ? `${driver1.top_speed_kmh} km/h` : 'Lap'})`,
      line: {
        color: '#E80020',
        width: 2.5,
      },
      hoverinfo: 'x+y+name',
    },
    {
      x: driver2.telemetry.distance,
      y: driver2.telemetry.speed,
      type: 'scatter',
      mode: 'lines',
      name: `${driver2.code} (${driver2.top_speed_kmh ? `${driver2.top_speed_kmh} km/h` : 'Lap'})`,
      line: {
        color: '#3671C6',
        width: 2.5,
      },
      hoverinfo: 'x+y+name',
    },
  ];

  const layout: any = {
    autosize: true,
    height: 420,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    margin: { l: 50, r: 20, t: 20, b: 45 },
    xaxis: {
      title: { text: 'Lap Distance (meters)', font: { color: '#94a3b8', size: 11 } },
      gridcolor: '#1e293b',
      zerolinecolor: '#1e293b',
      tickfont: { color: '#94a3b8', size: 10 },
      showline: true,
      linecolor: '#1e293b',
    },
    yaxis: {
      title: { text: 'Speed (km/h)', font: { color: '#94a3b8', size: 11 } },
      gridcolor: '#1e293b',
      zerolinecolor: '#1e293b',
      tickfont: { color: '#94a3b8', size: 10 },
      showline: true,
      linecolor: '#1e293b',
    },
    legend: {
      orientation: 'h',
      x: 0,
      y: 1.12,
      font: { color: '#e2e8f0', size: 11 },
    },
    hovermode: 'x unified',
    hoverlabel: {
      bgcolor: '#0f172a',
      bordercolor: '#334155',
      font: { color: '#f8fafc', size: 12 },
    },
  };

  const config: any = {
    responsive: true,
    displayModeBar: false,
  };

  return (
    <div className="w-full bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-xl shadow-2xl relative overflow-hidden">
      {/* Decorative accent top bar */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-red-600 via-blue-500 to-transparent" />

      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            {sessionName}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Synchronized distance-over-ground speed comparison between {driver1.code} and {driver2.code}
          </p>
        </div>

        {lapTimeDeltaSec !== undefined && lapTimeDeltaSec !== null && (
          <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700/60">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">Lap Delta</span>
            <span
              className={`text-xs font-mono font-bold ${
                lapTimeDeltaSec < 0 ? 'text-red-400' : 'text-blue-400'
              }`}
            >
              {lapTimeDeltaSec > 0 ? `+${lapTimeDeltaSec.toFixed(3)}s` : `${lapTimeDeltaSec.toFixed(3)}s`}
            </span>
            {fasterDriver && (
              <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 bg-slate-700 text-slate-200 rounded">
                {fasterDriver} faster
              </span>
            )}
          </div>
        )}
      </div>

      {/* Plot Canvas */}
      <div className="w-full h-[420px]">
        <Plot data={traces} layout={layout} config={config} style={{ width: '100%', height: '100%' }} />
      </div>
    </div>
  );
}
