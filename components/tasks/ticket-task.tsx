"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Badge, Go, Pick, Verdict } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Answer } from "@/lib/marking";
import type { TaskOf } from "@/lib/tasks";

/** A call between a trader and a broker, to be written up as a deal. */
export function TicketTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"ticket">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const said = answer?.said;
  const got = task.fields.filter((f) => said?.[f.name] === f.answer).length;
  return (
    <div className="flex flex-col gap-4">
      <ol aria-label="The call" className="flex flex-col gap-2 rounded-xl bg-soft px-3 py-3">
        {task.chat.map((c) => (
          <li
            key={c.says}
            className={cn(
              "max-w-[85%] rounded-xl px-3 py-2",
              c.who === "Broker" ? "self-start bg-card" : "self-end bg-chart text-card",
            )}
          >
            <span className="block text-[13px] font-semibold opacity-80">{c.who}</span>
            {c.says}
          </li>
        ))}
      </ol>
      <ul className="flex flex-col gap-3">
        {task.fields.map((f) => (
          <li key={f.name} className="border-t border-edge pt-3 first:border-0 first:pt-0">
            <p className="mb-1.5 font-bold">{f.name}</p>
            {said ? (
              <>
                <p>
                  <Badge tone={said[f.name] === f.answer ? "good" : "bad"}>
                    {said[f.name] === f.answer
                      ? f.answer
                      : `You put ${said[f.name]}. It’s ${f.answer}`}
                  </Badge>
                </p>
                <p className="mt-1 text-[15px]">
                  <Rich>{f.why}</Rich>
                </p>
              </>
            ) : (
              <Pick
                label={f.name}
                options={f.options}
                value={chosen[f.name] ?? null}
                onChange={(v) => setChosen({ ...chosen, [f.name]: v })}
              />
            )}
          </li>
        ))}
      </ul>
      {said ? (
        <Verdict
          tone={
            got === task.fields.length ? "good" : got * 2 >= task.fields.length ? "fair" : "bad"
          }
          title={`${got} of ${task.fields.length} right`}
        >
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        </Verdict>
      ) : (
        <Go
          className="self-start"
          disabled={Object.keys(chosen).length < task.fields.length}
          onClick={() => onAnswer({ said: chosen })}
        >
          Book it
        </Go>
      )}
    </div>
  );
}
