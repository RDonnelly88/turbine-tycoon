"use client";

import { useId, useState } from "react";
import { Rich } from "@/components/rich";
import { Go, Quiet, Verdict } from "@/components/ui";
import { close, type Answer } from "@/lib/marking";
import { sum } from "@/lib/sum";
import { num, withUnit } from "@/lib/units";

type Ask = { answer: number; unit: string; dp: number; steps: string[]; hint?: string; so?: string };

/** A box for a number, or a sum that comes to one. Two goes, then the working. */
export function SumTask({ task, answer, onAnswer }: { task: Ask; answer?: Answer; onAnswer: (a: Answer) => void }) {
  const [text, setText] = useState("");
  const [missed, setMissed] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const id = useId();
  const value = sum(text);
  const plain = /^[£\s−-]*[\d,.]*%?$/.test(text.trim());

  if (answer) {
    const right = answer.given !== undefined && close(answer.given, task.answer, task.dp);
    return (
      <Verdict tone={right ? (answer.tries === 1 ? "good" : "fair") : "bad"} title={right ? (answer.tries === 1 ? "Right first time" : "Right, second go") : answer.given === undefined ? "Here’s the working" : "Not this time"}>
        <p>
          <strong>
            {withUnit(task.answer, task.dp, task.unit)}
          </strong>
          {!right && answer.given !== undefined && <> (you said {num(answer.given, task.dp)})</>}
        </p>
        <ol className="flex flex-col gap-0.5 rounded-lg bg-card px-3 py-2 text-[15px] tabular-nums">
          {task.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {task.so && (
          <p className="max-w-[66ch]">
            <Rich>{task.so}</Rich>
          </p>
        )}
      </Verdict>
    );
  }

  const send = () => {
    if (value === null) return;
    if (close(value, task.answer, task.dp)) onAnswer({ tries: missed === null ? 1 : 2, given: value });
    else if (missed === null) setMissed(value);
    else onAnswer({ tries: 2, given: value });
  };
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label htmlFor={id} className="font-semibold">
        Your answer, in {task.unit}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="A number, or a sum like 170/100"
          className="min-h-12 min-w-0 flex-1 basis-56 rounded-xl border-2 border-edge bg-card px-3 text-lg tabular-nums placeholder:text-base placeholder:text-muted"
        />
        <Go type="submit" disabled={value === null}>
          Check
        </Go>
      </div>
      <p aria-live="polite" className="min-h-6 font-semibold tabular-nums">
        {missed !== null && value === missed ? "Not that. One more go." : !plain && value !== null ? `= ${num(value, Math.max(2, task.dp))}` : missed !== null ? "One more go." : ""}
      </p>
      {hint && task.hint && (
        <p className="rounded-xl bg-soft px-4 py-3">
          <Rich>{task.hint}</Rich>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {task.hint && !hint && <Quiet onClick={() => setHint(true)}>Hint</Quiet>}
        <Quiet onClick={() => onAnswer({ tries: 2 })}>Show me</Quiet>
      </div>
    </form>
  );
}
