"use client";

import { useState } from "react";

import { Rich } from "@/components/rich";
import { Go, Verdict, type Tone } from "@/components/ui";
import type { Answer } from "@/lib/marking";
import { hash, random, shuffle } from "@/lib/random";
import type { Option, TaskOf } from "@/lib/tasks";

const worth = (o: Option) => Object.values(o.marks).reduce((a, b) => a + b, 0);
const bestOf = (options: Option[]) => options.reduce((b, o) => (worth(o) > worth(b) ? o : b));
/** A steady order for each task, so the best answer isn't always in the same place. */
const order = (id: string, options: Option[]) =>
  shuffle(
    options.map((_, i) => i),
    random(hash(id)),
  );

function toneOf(options: Option[], picked: Option): Tone {
  if (picked === bestOf(options)) return "good";
  return Math.max(picked.marks.judgement ?? 0, picked.marks.numbers ?? 0) > 0 ? "fair" : "bad";
}
const TITLES: Record<Tone, string> = {
  good: "The right call",
  fair: "Partly there",
  bad: "That’s a problem",
};

function Reply({ options, picked }: { options: Option[]; picked: Option }) {
  const tone = toneOf(options, picked);
  return (
    <Verdict tone={tone} title={TITLES[tone]}>
      <p className="max-w-[66ch]">
        <Rich>{picked.reply}</Rich>
      </p>
      {tone !== "good" && (
        <p className="max-w-[66ch] rounded-lg bg-card px-3 py-2">
          <strong>Stronger: </strong>
          {bestOf(options).text}
        </p>
      )}
    </Verdict>
  );
}

const OPTION = "w-full rounded-xl border-2 px-4 py-3 text-left";

export function ChoiceTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"choice">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const picked = answer?.picks?.[0];
  if (picked !== undefined && task.options[picked]) {
    return (
      <div className="flex flex-col gap-3">
        <p className={`${OPTION} border-chart bg-soft`}>{task.options[picked].text}</p>
        <Reply options={task.options} picked={task.options[picked]} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      {order(task.id, task.options).map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onAnswer({ picks: [i] })}
          className={`${OPTION} border-edge hover:border-chart hover:bg-soft`}
        >
          {task.options[i].text}
        </button>
      ))}
    </div>
  );
}

/** A short report, put together a sentence at a time. */
export function NoteTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"note">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [picks, setPicks] = useState<(number | null)[]>(() => task.slots.map(() => null));
  if (answer?.picks) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border-2 border-edge px-4 py-3">
          <p className="font-semibold text-muted">To: {task.to}</p>
          {task.slots.map((s, i) => (
            <p key={s.ask} className="mt-2 max-w-[66ch]">
              {s.options[answer.picks?.[i] ?? 0].text}
            </p>
          ))}
        </div>
        {task.slots.map((s, i) => (
          <div key={s.ask}>
            <h3 className="mb-1.5 font-bold">{s.ask}</h3>
            <Reply options={s.options} picked={s.options[answer.picks?.[i] ?? 0]} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {task.slots.map((s, i) => (
        <fieldset key={s.ask} className="flex flex-col gap-2">
          <legend className="mb-2 text-lg font-bold">{s.ask}</legend>
          {order(`${task.id}${i}`, s.options).map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={picks[i] === o}
              onClick={() => setPicks(picks.map((p, j) => (j === i ? o : p)))}
              className={`${OPTION} ${picks[i] === o ? "border-chart bg-soft" : "border-edge hover:border-chart"}`}
            >
              {s.options[o].text}
            </button>
          ))}
        </fieldset>
      ))}
      <Go
        className="self-start"
        disabled={picks.includes(null)}
        onClick={() => onAnswer({ picks: picks.map((p) => p ?? 0) })}
      >
        Send it
      </Go>
    </div>
  );
}
