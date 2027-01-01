"use client";

import { Rich } from "@/components/rich";
import { Verdict } from "@/components/ui";
import { cn } from "@/lib/cn";
import { marginal, type Answer } from "@/lib/marking";
import type { TaskOf } from "@/lib/tasks";

const W = 360;
const H = 190;
const TOP = 12;
const FLOOR = 164;
const HIGH = 240;

/** Britain's plants side by side: as wide as they are big, as tall as they are dear. */
function Stack({ task, done }: { task: TaskOf<"stack">; done: boolean }) {
  const total = task.plants.reduce((s, p) => s + p.gw, 0);
  const x = (gw: number) => (gw / total) * W;
  const y = (cost: number) => FLOOR - Math.max(4, (cost / HIGH) * (FLOOR - TOP));
  const last = marginal(task);
  const at = x(task.demand);
  const right = at > W * 0.7;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Plants from cheapest to dearest, with demand at ${task.demand} GW`}
      className="mb-4 w-full"
    >
      {task.plants.map((p, i) => {
        const from = x(task.plants.slice(0, i).reduce((s, q) => s + q.gw, 0));
        const wide = Math.max(3, x(p.gw) - 2);
        return (
          <g key={p.name}>
            <rect
              x={from + 1}
              y={y(p.cost)}
              width={wide}
              height={FLOOR - y(p.cost)}
              rx="2"
              className={cn(
                done && i === last ? "fill-sun" : done && i > last ? "fill-edge" : "fill-chart",
              )}
            />
            <text
              x={from + 1 + wide / 2}
              y={FLOOR + 17}
              textAnchor="middle"
              className="fill-text text-[13px] font-bold"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      {done && (
        <line
          x1="0"
          x2={at}
          y1={y(task.plants[last].cost)}
          y2={y(task.plants[last].cost)}
          className="stroke-text"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      )}
      <line x1={at} x2={at} y1="0" y2={FLOOR} className="stroke-text" strokeWidth="2" />
      <text
        x={right ? at - 5 : at + 5}
        y="11"
        textAnchor={right ? "end" : "start"}
        className="fill-text text-[13px] font-bold"
      >
        Demand {task.demand} GW
      </text>
    </svg>
  );
}

export function StackTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"stack">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const picked = answer?.picks?.[0];
  const last = marginal(task);
  return (
    <>
      <Stack task={task} done={picked !== undefined} />
      <div className="grid gap-2 sm:grid-cols-2">
        {task.plants.map((p, i) => (
          <button
            key={p.name}
            type="button"
            disabled={picked !== undefined}
            onClick={() => onAnswer({ picks: [i] })}
            className={cn(
              "flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left",
              picked === undefined
                ? "border-edge hover:border-chart hover:bg-soft"
                : i === last
                  ? "border-good bg-good-soft"
                  : i === picked
                    ? "border-bad bg-bad-soft"
                    : "border-edge",
            )}
          >
            <span className="w-4 text-center font-bold">{i + 1}</span>
            <span className="mr-auto font-semibold">{p.name}</span>
            <span className="text-[15px] text-muted tabular-nums">
              {p.gw} GW, £{p.cost}
            </span>
          </button>
        ))}
      </div>
      {picked !== undefined && (
        <div className="mt-4">
          <Verdict
            tone={picked === last ? "good" : "bad"}
            title={
              picked === last
                ? "That’s the one"
                : `No, it’s ${task.plants[last].name.toLowerCase()}`
            }
          >
            <p className="max-w-[66ch]">
              <Rich>{task.so}</Rich>
            </p>
          </Verdict>
        </div>
      )}
    </>
  );
}
