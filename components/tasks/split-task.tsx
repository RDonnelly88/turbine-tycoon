"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Go, Verdict } from "@/components/ui";
import { misplaced, type Answer } from "@/lib/marking";
import type { TaskOf } from "@/lib/tasks";
import { num } from "@/lib/units";

const WHOLE = 100;
const STEP = 5;
const pounds = (n: number) => `£${num(n, Number.isInteger(n) ? 0 : 2)}`;

/** What it really is, with a mark where the player put it. */
function Real({
  name,
  share,
  what,
  guess,
  most,
}: {
  name: string;
  share: number;
  what: string;
  guess: number;
  most: number;
}) {
  const along = (n: number) => `${(n / most) * 100}%`;
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{name}</span>
        <span className="whitespace-nowrap tabular-nums">
          <strong className="text-lg">{pounds(share)}</strong>{" "}
          <span className="text-[15px] text-muted">you said {pounds(guess)}</span>
        </span>
      </div>
      <div className="relative mt-1 h-4 rounded bg-soft" aria-hidden>
        <div className="h-full rounded bg-chart" style={{ width: along(share) }} />
        <span
          className="absolute -top-1 h-6 w-1 -translate-x-1/2 rounded-full bg-text ring-2 ring-card"
          style={{ left: along(guess) }}
        />
      </div>
      <p className="mt-1 text-[15px]">
        <Rich>{what}</Rich>
      </p>
    </li>
  );
}

/** £100 to share out between the things it goes on. */
export function SplitTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"split">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [guess, setGuess] = useState<number[]>(() => task.parts.map(() => 0));
  const said = answer?.picks;
  if (said) {
    const out = misplaced(task, said);
    const most = Math.max(...said, ...task.parts.map((p) => p.share));
    return (
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-4">
          {task.parts.map((p, i) => (
            <Real key={p.name} {...p} guess={said[i] ?? 0} most={most} />
          ))}
        </ul>
        <Verdict
          tone={out <= 10 ? "good" : "fair"}
          title={out <= 10 ? "Very close" : `${pounds(Math.round(out))} in the wrong place`}
        >
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        </Verdict>
      </div>
    );
  }
  const left = WHOLE - guess.reduce((a, b) => a + b, 0);
  // There's only £100, so a slider stops where the money runs out
  const put = (i: number, n: number) =>
    setGuess(guess.map((g, j) => (j === i ? Math.min(n, g + left) : g)));
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1">
        {task.parts.map((p, i) => (
          <li key={p.name}>
            <div>
              <span className="flex justify-between gap-3">
                <span className="font-semibold">{p.name}</span>
                <span className="text-lg font-bold tabular-nums">£{guess[i]}</span>
              </span>
              <input
                type="range"
                aria-label={p.name}
                min={0}
                max={WHOLE}
                step={STEP}
                value={guess[i]}
                aria-valuetext={`£${guess[i]}`}
                onChange={(e) => put(i, Number(e.target.value))}
                className="h-9 w-full cursor-pointer accent-chart"
              />
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Go disabled={left > 0} onClick={() => onAnswer({ picks: guess })}>
          Show me the bill
        </Go>
        <p aria-live="polite" className="font-semibold">
          {left ? `£${left} left to share out` : "All £100 shared out"}
        </p>
      </div>
    </div>
  );
}
