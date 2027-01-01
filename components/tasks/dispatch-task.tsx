"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Go, Verdict } from "@/components/ui";
import { cn } from "@/lib/cn";
import { BLOCKS, BLOCK_HOURS, NONE, allowed, best, margins, profit } from "@/lib/dispatch";
import type { Answer } from "@/lib/marking";
import type { TaskOf } from "@/lib/tasks";
import { money, num, price } from "@/lib/units";

/** A day at the gas plant: which four-hour blocks to run. */
export function DispatchTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"dispatch">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [plan, setPlan] = useState(NONE);
  const on = answer?.on ?? plan;
  const done = !!answer;
  const made = margins(task);
  const top = best(task);
  const yours = profit(task, on);
  const most = profit(task, top);
  const matched = yours >= most - 1;
  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-xl bg-soft px-4 py-3 tabular-nums">
        Costs <strong>{price(task.cost)}</strong> a MWh to run, and{" "}
        <strong>{money(task.start)}</strong> for each start. Eight hours at least.
        <br />
        Each block is {BLOCK_HOURS} hours × {num(task.mw)} MW ={" "}
        <strong>{num(BLOCK_HOURS * task.mw)} MWh</strong>, so every £10 a block pays above the
        running cost makes <strong>{money(10 * BLOCK_HOURS * task.mw)}</strong>.
      </p>
      <ul className="flex flex-col gap-1.5">
        {BLOCKS.map((b, i) => (
          <li key={b}>
            <button
              type="button"
              aria-pressed={on[i]}
              disabled={done}
              onClick={() => setPlan(plan.map((x, j) => (j === i ? !x : x)))}
              className={cn(
                "flex min-h-13 w-full items-center gap-3 rounded-xl border-2 px-3 text-left tabular-nums",
                on[i] ? "border-chart bg-chart text-card" : "border-edge",
                !done && !on[i] && "hover:border-chart hover:bg-soft",
              )}
            >
              <span className="mr-auto">{b}</span>
              <span className="text-lg font-bold">£{task.prices[i]}</span>
              <span className={cn("text-right font-semibold", done ? "w-20" : "w-9")}>
                {done
                  ? on[i]
                    ? money(made[i], true)
                    : top[i]
                      ? "missed"
                      : "–"
                  : on[i]
                    ? "Run"
                    : "Off"}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {done ? (
        <Verdict
          tone={matched ? "good" : yours > most / 2 ? "fair" : "bad"}
          title={
            matched
              ? "The best there was"
              : yours > 0
                ? "It made money, but there was more"
                : on.some(Boolean)
                  ? "That lost money"
                  : "Nothing ventured"
          }
        >
          <p className="tabular-nums">
            After the start, you made <strong>{money(yours, true)}</strong>.
            {!matched && (
              <>
                {" "}
                The best plan made <strong>{money(most, true)}</strong>:{" "}
                {BLOCKS.filter((_, i) => top[i])[0].split("–")[0]} to{" "}
                {
                  BLOCKS.filter((_, i) => top[i])
                    .at(-1)
                    ?.split("–")[1]
                }
                .
              </>
            )}
          </p>
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        </Verdict>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Go disabled={!allowed(plan)} onClick={() => onAnswer({ on: plan })}>
            {plan.some(Boolean) ? "Run it like this" : "Leave it off all day"}
          </Go>
          {!allowed(plan) && (
            <p className="text-[15px] font-semibold text-bad">
              Each run has to be two blocks or more.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
