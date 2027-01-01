"use client";

import { Delete } from "lucide-react";
import { useId, useRef, useState, type MouseEvent, type PointerEvent } from "react";

import { Rich } from "@/components/rich";
import { Go, Quiet, Verdict } from "@/components/ui";
import { handy, needsBrackets, tapped, type Help } from "@/lib/handy";
import { close, outBy, type Answer } from "@/lib/marking";
import { sum } from "@/lib/sum";
import { num, withUnit } from "@/lib/units";

type Ask = {
  answer: number;
  unit: string;
  dp: number;
  help: Help[];
  steps: string[];
  hint?: string;
  so?: string;
};

const KEYS = ["+", "−", "×", "÷", "(", ")"];
const KEY_NAMES: Record<string, string> = {
  "+": "Plus",
  "−": "Minus",
  "×": "Times",
  "÷": "Divided by",
  "(": "Open bracket",
  ")": "Close bracket",
};

/** What to do about an answer with the right digits and the wrong size. */
const resize = (by: number) =>
  by > 1
    ? `Right digits, but ${num(by)} times too big. Divide by ${num(by)}.`
    : `Right digits, but ${num(1 / by)} times too small. Multiply by ${num(1 / by)}.`;

/**
 * A box for a number, or a sum that comes to one, with the numbers it needs
 * ready to tap in. Two goes, then the working. Being out by a thousand isn't
 * one of them.
 */
export function SumTask({
  task,
  answer,
  onAnswer,
}: {
  task: Ask;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [text, setText] = useState("");
  const [missed, setMissed] = useState<number | null>(null);
  const [size, setSize] = useState<{ value: number; by: number } | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState(false);
  const id = useId();
  const value = sum(text);
  const plain = /^[£\s−-]*[\d,.]*%?$/.test(text.trim());

  if (answer) {
    const right = answer.given !== undefined && close(answer.given, task.answer, task.dp);
    return (
      <Verdict
        tone={right ? (answer.tries === 1 ? "good" : "fair") : "bad"}
        title={
          right
            ? answer.tries === 1
              ? "Right first time"
              : "Right, second go"
            : answer.given === undefined
              ? "Here’s the working"
              : "Not this time"
        }
      >
        <p>
          <strong>{withUnit(task.answer, task.dp, task.unit)}</strong>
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
    const by = outBy(value, task.answer);
    if (close(value, task.answer, task.dp))
      onAnswer({ tries: missed === null ? 1 : 2, given: value });
    else if (by !== null) setSize({ value, by });
    else if (missed === null) setMissed(value);
    else onAnswer({ tries: 2, given: value });
  };
  /** Puts something in where the cursor is, or at the end if it isn't in the box. */
  const type = (add: (before: string) => string) => {
    const input = box.current;
    if (!input) return;
    const here = document.activeElement === input;
    const from = here ? (input.selectionStart ?? input.value.length) : input.value.length;
    const to = here ? (input.selectionEnd ?? from) : from;
    input.setRangeText(add(input.value.slice(0, from)), from, to, "end");
    // Ready to carry on typing, except on a phone, where that would bring its keyboard up over the page
    if (matchMedia("(pointer: fine)").matches) input.focus();
    setText(input.value);
  };
  const rubOut = () => setText(text.trimEnd().slice(0, -1).trimEnd());
  // Tapping a key mustn't put the phone's own keyboard away
  const stay = {
    onPointerDown: (e: PointerEvent) => e.preventDefault(),
    onMouseDown: (e: MouseEvent) => e.preventDefault(),
  };
  const says =
    size && value === size.value
      ? `${resize(size.by)} That go’s free.`
      : missed !== null && value === missed
        ? "Not that. One more go."
        : !plain && value !== null
          ? `= ${num(value, Math.max(2, task.dp))}`
          : missed !== null
            ? "One more go."
            : "";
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
          ref={box}
          inputMode="decimal"
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          enterKeyHint="done"
          placeholder="58, or 170 / 100"
          className="min-h-12 min-w-0 flex-1 basis-40 rounded-xl border-2 border-edge bg-card px-3 text-lg tabular-nums placeholder:text-base placeholder:text-muted"
        />
        <Go type="submit" disabled={value === null}>
          Check
        </Go>
      </div>
      <div
        role="group"
        aria-label="Signs"
        className="hidden grid-cols-7 gap-1.5 pointer-coarse:grid"
      >
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-label={KEY_NAMES[k]}
            {...stay}
            onClick={() =>
              type((before) =>
                k === "(" || k === ")" || before.trim() === ""
                  ? k
                  : `${before.endsWith(" ") ? "" : " "}${k} `,
              )
            }
            className="min-h-11 rounded-lg bg-soft text-xl font-bold"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          aria-label="Rub out"
          {...stay}
          onClick={rubOut}
          className="grid min-h-11 place-items-center rounded-lg bg-soft"
        >
          <Delete className="size-5" aria-hidden />
        </button>
      </div>
      <div aria-live="polite" className="min-h-6">
        <p className="font-semibold tabular-nums">{says}</p>
        {value !== null && needsBrackets(text) && (
          <p className="text-[15px] text-muted">
            × and ÷ get done before + and −. Put brackets round anything that should come first.
          </p>
        )}
      </div>
      {task.help.length > 0 && (
        <div role="group" aria-label="Handy numbers">
          <p className="mb-1.5 font-semibold">Handy numbers, to tap in</p>
          <div className="flex flex-wrap gap-1.5">
            {task.help.map(handy).map(({ tap, what }) => (
              <button
                key={what}
                type="button"
                {...stay}
                onClick={() => type((before) => tapped(before, tap))}
                className="min-h-12 rounded-lg border-2 border-edge px-3 py-1 text-left leading-tight hover:border-chart hover:bg-soft"
              >
                <span className="block font-bold tabular-nums">{tap}</span>
                <span className="block text-[13px] text-muted">{what}</span>
              </button>
            ))}
          </div>
        </div>
      )}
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
