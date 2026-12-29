"use client";

import { useState, type PointerEvent } from "react";

export type Series = { name: string; color: string; points: readonly (readonly [number, number])[] };

type LineChartProps = {
  label: string;
  series: readonly Series[];
  xTicks: readonly number[];
  yTicks: readonly number[];
  xLabel: string;
  yLabel: string;
  formatX: (value: number) => string;
  formatY: (value: number) => string;
  diagonal?: boolean;
};

const WIDTH = 460;
const HEIGHT = 340;
const PAD = { top: 12, right: 22, bottom: 48, left: 56 };

/** The height of the drawn line at `x`. Where the line is vertical, its top end. */
function valueAt(points: Series["points"], x: number): number {
  const after = points.findIndex(([px]) => px > x);
  if (after === -1) return points[points.length - 1]?.[1] ?? 0;
  if (after === 0) return points[0][1];
  const [ax, ay] = points[after - 1];
  const [bx, by] = points[after];
  return ay + ((x - ax) / (bx - ax)) * (by - ay);
}

export function LineChart(props: LineChartProps) {
  const { label, series, xTicks, yTicks, xLabel, yLabel, formatX, formatY, diagonal } = props;
  const [hover, setHover] = useState<number | null>(null);
  const [x0, x1] = [xTicks[0], xTicks[xTicks.length - 1]];
  const [y0, y1] = [yTicks[0], yTicks[yTicks.length - 1]];
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const sx = (x: number) => PAD.left + ((x - x0) / (x1 - x0)) * plotWidth;
  const sy = (y: number) => PAD.top + (1 - (y - y0) / (y1 - y0)) * plotHeight;
  const known = series.flatMap(({ points }) => points.map(([x]) => x));

  function onMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (((event.clientX - box.left) / box.width) * WIDTH - PAD.left) / plotWidth;
    const x = x0 + Math.min(1, Math.max(0, ratio)) * (x1 - x0);
    setHover(known.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a), known[0]));
  }

  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-base">
        {series.map(({ name, color, points }) => (
          <span key={name} className="flex items-center gap-2">
            <span aria-hidden className="h-1 w-4" style={{ background: color }} />
            {name}
            {hover === null ? null : (
              <strong className="tabular-nums">{formatY(valueAt(points, hover))}</strong>
            )}
          </span>
        ))}
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
        className="w-full touch-pan-y fill-ink-soft text-[13px]"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={sy(tick)} y2={sy(tick)} stroke="var(--line)" strokeWidth={0.75} />
            <text x={PAD.left - 8} y={sy(tick) + 4} textAnchor="end">
              {formatY(tick)}
            </text>
          </g>
        ))}
        {xTicks.map((tick) => (
          <text key={tick} x={sx(tick)} y={HEIGHT - PAD.bottom + 18} textAnchor="middle">
            {formatX(tick)}
          </text>
        ))}
        <text x={PAD.left + plotWidth / 2} y={HEIGHT - 6} textAnchor="middle">
          {xLabel}
        </text>
        <text transform={`translate(13 ${PAD.top + plotHeight / 2}) rotate(-90)`} textAnchor="middle">
          {yLabel}
        </text>
        {diagonal ? (
          <line x1={sx(x0)} y1={sy(y0)} x2={sx(x1)} y2={sy(y1)} stroke="var(--ink-soft)" strokeDasharray="4 5" />
        ) : null}
        {series.map(({ name, color, points }) => (
          <polyline
            key={name}
            points={points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ))}
        {hover === null ? null : (
          <>
            <line x1={sx(hover)} x2={sx(hover)} y1={PAD.top} y2={PAD.top + plotHeight} stroke="var(--ink)" strokeWidth={1} />
            {series.map(({ name, color, points }) => (
              <circle key={name} cx={sx(hover)} cy={sy(valueAt(points, hover))} r={4.5} fill={color} stroke="var(--surface)" strokeWidth={2} />
            ))}
          </>
        )}
      </svg>
      <p className="min-h-6 text-base text-ink-soft">
        {hover === null ? "Point at the chart to read values." : `${xLabel}: ${formatX(hover)}`}
      </p>
    </figure>
  );
}
