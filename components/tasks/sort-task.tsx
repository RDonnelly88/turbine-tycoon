"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Badge, Go, Pick, Verdict } from "@/components/ui";
import type { Answer } from "@/lib/marking";
import type { TaskOf } from "@/lib/tasks";

/** A handful of things, each to go in one of two or three places. */
export function SortTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"sort">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const said = answer?.said;
  const got = task.items.filter((i) => said?.[i.id] === i.answer).length;
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {task.items.map((i) => (
          <li key={i.id} className="flex flex-col gap-2 rounded-xl border-2 border-edge px-3 py-3">
            <p className="font-semibold">{i.text}</p>
            {said ? (
              <>
                <p>
                  <Badge tone={said[i.id] === i.answer ? "good" : "bad"}>
                    {said[i.id] === i.answer
                      ? i.answer
                      : `You said ${said[i.id]?.toLowerCase()}. It’s ${i.answer.toLowerCase()}`}
                  </Badge>
                </p>
                <p className="text-[15px]">
                  <Rich>{i.why}</Rich>
                </p>
              </>
            ) : (
              <Pick
                label={i.text}
                options={task.buckets}
                value={chosen[i.id] ?? null}
                onChange={(b) => setChosen({ ...chosen, [i.id]: b })}
              />
            )}
          </li>
        ))}
      </ul>
      {said ? (
        <Verdict
          tone={got === task.items.length ? "good" : got * 2 >= task.items.length ? "fair" : "bad"}
          title={`${got} of ${task.items.length} right`}
        >
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        </Verdict>
      ) : (
        <Go
          className="self-start"
          disabled={Object.keys(chosen).length < task.items.length}
          onClick={() => onAnswer({ said: chosen })}
        >
          That&rsquo;s my answer
        </Go>
      )}
    </div>
  );
}
