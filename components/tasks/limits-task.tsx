"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Badge, Go, Pick, Verdict } from "@/components/ui";
import { LIMITS } from "@/lib/book";
import { markLimits, type Answer } from "@/lib/marking";
import { STATUSES, type Status, type TaskOf } from "@/lib/tasks";
import { pct } from "@/lib/units";

export function LimitsTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"limits">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [chosen, setChosen] = useState<Record<string, Status>>({});
  const done = !!answer;
  const said = answer?.statuses ?? chosen;
  const got = markLimits(task.lines, said).got.judgement ?? 0;
  return (
    <div className="flex flex-col gap-3">
      {!done && (
        <p className="rounded-xl bg-soft px-4 py-3">
          Early warning starts at <strong>{pct(LIMITS.warn)}</strong> of any limit in £. To get the
          share, divide what’s used by the limit.
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {task.lines.map((l) => (
          <li key={l.id} className="flex flex-col gap-2 rounded-xl border-2 border-edge px-3 py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-bold">{l.name}</span>
              <span className="tabular-nums">
                <strong className="text-lg">{l.used}</strong>{" "}
                <span className="text-muted">against {l.limit}</span>
              </span>
            </div>
            {done ? (
              <>
                <p>
                  <Badge tone={said[l.id] === l.status ? "good" : "bad"}>
                    {said[l.id] === l.status
                      ? l.status
                      : `You said ${said[l.id]?.toLowerCase() ?? "nothing"}. It’s ${l.status === "Breach" ? "a breach" : l.status.toLowerCase()}`}
                  </Badge>
                </p>
                <p className="text-[15px]">{l.why}</p>
              </>
            ) : (
              <Pick
                label={l.name}
                options={STATUSES}
                value={chosen[l.id] ?? null}
                onChange={(s) => setChosen({ ...chosen, [l.id]: s })}
              />
            )}
          </li>
        ))}
      </ul>
      {done ? (
        <Verdict
          tone={got === task.lines.length ? "good" : got ? "fair" : "bad"}
          title={`${got} of ${task.lines.length} right`}
        >
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        </Verdict>
      ) : (
        <Go
          className="self-start"
          disabled={Object.keys(chosen).length < task.lines.length}
          onClick={() => onAnswer({ statuses: chosen })}
        >
          Sign it off
        </Go>
      )}
    </div>
  );
}
