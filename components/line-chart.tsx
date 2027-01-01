"use client";

import { useState } from "react";

import { num, signed } from "@/lib/units";

const W = 300;
const H = 72;
const PAD = 8;

/** One price over time. Point along it to read off any step; the number at the top follows. */
export function LineChart({
  name,
  unit,
  values,
  steps,
  stepName,
}: {
  name: string;
  unit: string;
  values: number[];
  steps: number;
  stepName: string;
}) {
  const [at, setAt] = useState<number | null>(null);
  const low = Math.min(...values);
  const high = Math.max(...values);
  // Never so close in that a quiet market looks like a wild one
  const span = Math.max(high - low, Math.abs(values[0]) * 0.08, 2);
  const mid = (high + low) / 2;
  const x = (i: number) => PAD + (i / steps) * (W - 2 * PAD);
  const y = (v: number) => H / 2 - ((v - mid) / span) * (H - 2 * PAD);
  const shown = Math.min(at ?? values.length - 1, values.length - 1);
  const move = shown > 0 ? values[shown] - values[shown - 1] : 0;
  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-1">
        <span className="text-[15px] font-semibold">{name}</span>
        <span className="text-[13px] text-muted">
          {at === null ? unit : `${stepName} ${shown}`}
        </span>
      </figcaption>
      <p className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
        <span className="text-xl font-bold">{num(values[shown], 2)}</span>
        <span className="text-[13px] text-muted">{signed(move)}</span>
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${name}: from ${num(values[0], 2)} to ${num(values[values.length - 1], 2)}`}
        className="h-18 w-full touch-pan-y"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setAt(
            Math.max(
              0,
              Math.min(
                values.length - 1,
                Math.round(
                  (((e.clientX - box.left) / box.width) * W - PAD) / ((W - 2 * PAD) / steps),
                ),
              ),
            ),
          );
        }}
        onPointerLeave={() => setAt(null)}
      >
        <line
          x1={PAD}
          x2={W - PAD}
          y1={y(values[0])}
          y2={y(values[0])}
          className="stroke-edge"
          vectorEffect="non-scaling-stroke"
        />
        {at !== null && (
          <line
            x1={x(shown)}
            x2={x(shown)}
            y1="0"
            y2={H}
            className="stroke-muted"
            vectorEffect="non-scaling-stroke"
          />
        )}
        <polyline
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          fill="none"
          className="stroke-chart"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* A dot that stays round however the chart's stretched: a line of no length with round ends */}
        <line
          x1={x(shown)}
          x2={x(shown)}
          y1={y(values[shown])}
          y2={y(values[shown])}
          className="stroke-chart"
          strokeWidth="9"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </figure>
  );
}
