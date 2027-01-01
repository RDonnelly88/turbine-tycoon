"use client";

import { ScrollText } from "lucide-react";
import { useState } from "react";

import { Effects, PolicySheet, Speaker } from "@/components/parts";
import { Sheet, Text } from "@/components/rich";
import { TaskBody } from "@/components/tasks/task-body";
import { Badge, Go } from "@/components/ui";
import { effectsOf } from "@/lib/company";
import type { Kingsley } from "@/lib/kingsley/company";
import { reach } from "@/lib/kingsley/goals";
import { job, rewardFor, scoreOf, settle, taskFor } from "@/lib/kingsley/jobs";

/** A job off somebody's desk. The clock's stopped while it's open. */
export function JobSheet({
  s,
  id,
  set,
  onClose,
}: {
  s: Kingsley;
  id: string;
  set: (next: Kingsley) => void;
  onClose: () => void;
}) {
  const [policy, setPolicy] = useState(false);
  const task = taskFor(s, id);
  const who = job(id)?.who;
  if (!task || !who) return null;
  const answer = s.answers[id];
  const reward = answer && task.kind !== "scene" ? rewardFor(scoreOf(task, answer)) : null;
  const effects = effectsOf(task, answer);
  return (
    <Sheet title={task.title} onClose={onClose}>
      <Speaker who={who} className="mb-4" />
      <div className="mb-5 flex flex-col gap-3 text-[17px]">
        <Text lines={task.body} />
      </div>
      <TaskBody task={task} answer={answer} onAnswer={(a) => set(reach(settle(s, id, a)))} />
      {task.kind === "limits" && !answer && (
        <button
          type="button"
          onClick={() => setPolicy(true)}
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-3"
        >
          <ScrollText className="size-5" aria-hidden /> See the policy
        </button>
      )}
      {(reward || (task.kind === "scene" && effects.length > 0)) && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {reward && (
            <Badge tone={reward.know ? "good" : "bad"}>
              {reward.know ? `+${reward.know} know-how` : "No know-how"}
            </Badge>
          )}
          {reward && reward.trust !== 0 && (
            <Badge tone={reward.trust > 0 ? "good" : "bad"}>
              Trust {reward.trust > 0 ? "up" : "down"}
            </Badge>
          )}
          <Effects effects={effects} />
        </div>
      )}
      {answer ? (
        <Go className="mt-4 w-full" onClick={onClose}>
          Back to work
        </Go>
      ) : (
        task.kind === "scene" && (
          <Go
            className="w-full"
            onClick={() => {
              set(reach(settle(s, id, {})));
              onClose();
            }}
          >
            Right
          </Go>
        )
      )}
      {policy && <PolicySheet onClose={() => setPolicy(false)} />}
    </Sheet>
  );
}
