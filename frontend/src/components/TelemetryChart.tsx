'use client';

import { useMemo } from 'react';
import { DriverTelemetryPoint } from '@/types/f1';

interface TelemetryChartProps {
  data: DriverTelemetryPoint[];
  accentColor: string;
  driverLabel: string;
}

export function TelemetryChart({
  data,
  accentColor,
  driverLabel,
}: TelemetryChartProps) {
  const width = 640;
  const height = 220;
  const padX = 44;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const { speedPath, throttlePath, minSpeed, maxSpeed } = useMemo(() => {
    const speeds = data.map((d) => d.speedKph);
    const minS = Math.min(...speeds) - 8;
    const maxS = Math.max(...speeds) + 8;
    const rangeS = Math.max(1, maxS - minS);

    const toX = (i: number) =>
      padX + (i / Math.max(1, data.length - 1)) * innerW;
    const toSpeedY = (v: number) => padY + innerH - ((v - minS) / rangeS) * innerH;
    const toThrottleY = (v: number) => padY + innerH - (v / 100) * innerH;

    const sPath = data
      .map(
        (d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toSpeedY(d.speedKph).toFixed(1)}`
      )
      .join(' ');
    const tPath = data
      .map(
        (d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toThrottleY(d.throttlePct).toFixed(1)}`
      )
      .join(' ');

    return { speedPath: sPath, throttlePath: tPath, minSpeed: minS, maxSpeed: maxS };
  }, [data, innerH, innerW]);

  return (
    <div className="bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-headline text-headline-sm text-text-primary">
            Telemetry Trace — Speed &amp; Throttle
          </h2>
          <p className="font-body text-body-sm text-text-secondary">
            Representative stint telemetry sample for {driverLabel}
          </p>
        </div>
        <div className="flex items-center gap-4 font-mono text-mono-sm">
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: accentColor }}
            />
            Speed (km/h)
          </span>
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span className="w-2.5 h-2.5 rounded-full bg-status-positive inline-block" />
            Throttle (%)
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto"
          role="img"
          aria-label={`Speed and throttle telemetry chart for ${driverLabel}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((step) => {
            const y = padY + step * innerH;
            const speedLabel = Math.round(maxSpeed - step * (maxSpeed - minSpeed));
            return (
              <g key={step}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#1E2532"
                  strokeWidth="1"
                />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="var(--font-jetbrains-mono), JetBrains Mono, monospace"
                >
                  {speedLabel}
                </text>
              </g>
            );
          })}

          <path
            d={throttlePath}
            fill="none"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="4 4"
            opacity="0.85"
          />
          <path
            d={speedPath}
            fill="none"
            stroke={accentColor}
            strokeWidth="2.5"
          />

          {data.map((d, i) => {
            const x = padX + (i / Math.max(1, data.length - 1)) * innerW;
            return (
              <text
                key={d.lap}
                x={x}
                y={height - 6}
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontFamily="var(--font-jetbrains-mono), JetBrains Mono, monospace"
              >
                L{d.lap}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
