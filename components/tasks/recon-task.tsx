"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Badge, Go, Pick, Verdict } from "@/components/ui";
import { cn } from "@/lib/cn";
import { markDeals, type Answer } from "@/lib/marking";
import { CAUSES, type Cause, type Deal, type DealRow, type TaskOf } from "@/lib/tasks";

function Side({ title, row, none }: { title: string; row: DealRow | null; none: string }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted">{title}</p>
      {row ? (
        <p className="tabular-nums">
          <span className="block font-semibold">
            {row.side} {row.size}
          </span>
          <span className="block">{row.what}</span>
          <span className="block">{row.price}</span>
          <span className="block">{row.party}</span>
        </p>
      ) : (
        <p className="font-semibold">{none}</p>
      )}
    </div>
  );
}

function outcome(d: Deal, said?: Cause) {
  if (d.fault) {
    if (said === d.fault.cause) return { tone: "good", text: "Found" } as const;
    return said
      ? ({ tone: "fair", text: `Spotted, but it’s: ${d.fault.cause.toLowerCase()}` } as const)
      : ({ tone: "bad", text: `Missed: ${d.fault.cause.toLowerCase()}` } as const);
  }
  return said ? ({ tone: "bad", text: "This one was fine" } as const) : null;
}

/** Deals as the system has them beside what the other side confirmed. */
export function ReconTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"recon">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [causes, setCauses] = useState<Record<string, Cause>>({});
  const [open, setOpen] = useState<string | null>(null);
  const said = answer?.causes ?? causes;
  const done = !!answer;
  const { got, of } = markDeals(task.deals, said);
  const flagged = Object.keys(causes).length;
  const choose = (id: string, cause: Cause) => {
    const { [id]: was, ...rest } = causes;
    setCauses(was === cause ? rest : { ...rest, [id]: cause });
  };
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {task.deals.map((d) => {
          const result = done ? outcome(d, said[d.id]) : null;
          return (
            <li
              key={d.id}
              className={cn(
                "rounded-xl border-2 text-[15px]",
                said[d.id] && !done ? "border-chart" : "border-edge",
              )}
            >
              <button
                type="button"
                disabled={done}
                aria-expanded={open === d.id}
                onClick={() => setOpen(open === d.id ? null : d.id)}
                className="w-full rounded-[10px] px-3 py-2.5 text-left enabled:hover:bg-soft"
              >
                <span className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold tabular-nums">{d.id}</span>
                  {result ? (
                    <Badge tone={result.tone}>{result.text}</Badge>
                  ) : (
                    said[d.id] && <Badge tone="fair">{said[d.id]}</Badge>
                  )}
                </span>
                <span className="grid grid-cols-2 gap-3">
                  <Side title="System" row={d.system} none="Not in the system" />
                  <Side title="Confirmation" row={d.paper} none="None received" />
                </span>
              </button>
              {!done && open === d.id && (
                <div className="border-t border-edge px-3 py-3">
                  <Pick
                    label={`What’s wrong with ${d.id}`}
                    options={CAUSES}
                    value={causes[d.id] ?? null}
                    onChange={(c) => choose(d.id, c)}
                  />
                </div>
              )}
              {done && d.fault && <p className="border-t border-edge px-3 py-2.5">{d.fault.why}</p>}
            </li>
          );
        })}
      </ul>
      {done ? (
        <Verdict
          tone={got.numbers === of.numbers ? "good" : got.numbers ? "fair" : "bad"}
          title={`${got.numbers} of ${of.numbers} marks`}
        >
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        </Verdict>
      ) : (
        <Go className="self-start" disabled={!flagged} onClick={() => onAnswer({ causes })}>
          {flagged ? `Report ${flagged} ${flagged === 1 ? "break" : "breaks"}` : "Report breaks"}
        </Go>
      )}
    </div>
  );
}
