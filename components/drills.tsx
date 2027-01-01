"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";

import { Rich } from "@/components/rich";
import { SumTask } from "@/components/tasks/sum-task";
import { Bar, Card, Go, MAIN, PageHead, Pick, Verdict } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import {
  KNOWN_AT,
  ROUND,
  learn,
  round,
  type Mode,
  type Question,
  type SideQuestion,
  type TermQuestion,
} from "@/lib/drills";
import { close, type Answer } from "@/lib/marking";
import { random } from "@/lib/random";
import { SIDES, type Side } from "@/lib/sides";
import { KNOWN } from "@/lib/stores";
import { TERMS } from "@/lib/terms";

const MODES: Record<Mode, string> = {
  both: "Some of each",
  terms: "Words",
  sums: "Sums",
  sides: "Long or short?",
};

function WhichTerm({
  q,
  picked,
  onPick,
}: {
  q: TermQuestion;
  picked: string | null;
  onPick: (id: string) => void;
}) {
  const right = picked === q.term.id;
  return (
    <>
      <h2 className="display text-2xl">Which is it?</h2>
      <p className="mt-2 mb-4 max-w-[62ch] text-lg">{q.term.is}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.choices.map((c) => {
          const state =
            picked === null
              ? "border-edge enabled:hover:border-chart enabled:hover:bg-soft"
              : c.id === q.term.id
                ? "border-good bg-good-soft"
                : c.id === picked
                  ? "border-bad bg-bad-soft"
                  : "border-edge";
          return (
            <button
              key={c.id}
              type="button"
              disabled={picked !== null}
              onClick={() => onPick(c.id)}
              className={`min-h-12 rounded-xl border-2 px-4 py-2 text-left font-semibold ${state}`}
            >
              {c.name}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-4">
          <Verdict tone={right ? "good" : "bad"} title={right ? "Yes" : `No, it’s ${q.term.name}`}>
            <p>
              <Rich>{q.term.why}</Rich>
            </p>
            {!right && (
              <p>
                <strong>{q.choices.find((c) => c.id === picked)?.name}: </strong>
                {q.choices.find((c) => c.id === picked)?.is}
              </p>
            )}
          </Verdict>
        </div>
      )}
    </>
  );
}

const FEELS: Record<Side, string> = {
  long: "If the price goes up, they’re pleased",
  short: "If the price goes up, they’re annoyed",
  flat: "If the price goes up, it makes no difference to them",
};
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

function WhichSide({
  q,
  picked,
  onPick,
}: {
  q: SideQuestion;
  picked: string | null;
  onPick: (side: string) => void;
}) {
  return (
    <>
      <h2 className="display text-2xl">Long, short or flat?</h2>
      <p className="mt-2 mb-4 max-w-[62ch] text-lg">{q.ask}</p>
      <div className="grid grid-cols-3 gap-2">
        {SIDES.map((side) => (
          <button
            key={side}
            type="button"
            disabled={picked !== null}
            onClick={() => onPick(side)}
            className={`min-h-14 rounded-xl border-2 text-lg font-bold ${picked === null ? "border-edge enabled:hover:border-chart enabled:hover:bg-soft" : side === q.side ? "border-good bg-good-soft" : side === picked ? "border-bad bg-bad-soft" : "border-edge"}`}
          >
            {capital(side)}
          </button>
        ))}
      </div>
      {picked ? (
        <div className="mt-4">
          <Verdict
            tone={picked === q.side ? "good" : "bad"}
            title={picked === q.side ? `Yes, ${q.side}` : `No, ${q.side}`}
          >
            <p>
              <strong>{FEELS[q.side]}.</strong> <Rich>{q.why}</Rich>
            </p>
          </Verdict>
        </div>
      ) : (
        <p className="mt-4 text-muted">
          <Rich>
            {
              "Stuck? The price has just gone up. Are they pleased, annoyed or not bothered? Or read [[long|how it works]]."
            }
          </Rich>
        </p>
      )}
    </>
  );
}

export function Drills() {
  const { ready, value: known, set } = useStored(KNOWN);
  const [mode, setMode] = useState<Mode>("both");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState<Answer | string | null>(null);
  const [score, setScore] = useState(0);
  const start = () => {
    setQuestions(round(mode, known, random(Date.now())));
    setAt(0);
    setScore(0);
    setAnswer(null);
  };
  if (!ready) return <main className={MAIN} aria-busy />;
  const sure = TERMS.filter((t) => (known[t.id] ?? 0) >= KNOWN_AT).length;
  const q = questions[at];
  const progress = (
    <div>
      <p className="mb-1 flex justify-between gap-3">
        <span>Words you know</span>
        <span className="font-bold tabular-nums">
          {sure} of {TERMS.length}
        </span>
      </p>
      <Bar
        share={sure / TERMS.length}
        tone="good"
        label={`${sure} of ${TERMS.length} words known`}
      />
      <p className="mt-1.5 text-sm text-muted">
        Three right in a row and it counts as known. Get it wrong and it goes back to the start.
      </p>
    </div>
  );

  if (!q)
    return (
      <main className={MAIN}>
        <PageHead
          inLearn
          title="Drills"
          help="Ten questions at a time. New numbers every round, and the words you know least come up first."
        />
        <Card className="flex flex-col gap-5">
          {questions.length > 0 && (
            <p className="display text-3xl">
              {score} out of {ROUND}
            </p>
          )}
          <Pick
            label="What to practise"
            options={Object.keys(MODES) as Mode[]}
            value={mode}
            onChange={setMode}
            names={MODES}
          />
          {progress}
          <Go className="self-start" onClick={start}>
            {questions.length ? "Another ten" : "Start"}{" "}
            <ArrowRight className="size-5" aria-hidden />
          </Go>
        </Card>
      </main>
    );

  const settle = (given: Answer | string) => {
    const right =
      q.kind === "term"
        ? given === q.term.id
        : q.kind === "side"
          ? given === q.side
          : typeof given !== "string" &&
            given.tries === 1 &&
            given.given !== undefined &&
            close(given.given, q.answer, q.dp);
    if (q.kind === "term") set(learn(known, q.term.id, right));
    if (right) setScore(score + 1);
    setAnswer(given);
  };
  return (
    <main className={MAIN}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold tabular-nums">
          {at + 1} of {questions.length} · {score} right
        </h1>
        <button
          type="button"
          onClick={() => setQuestions([])}
          className="min-h-11 font-semibold underline underline-offset-3"
        >
          Stop
        </button>
      </div>
      <Card>
        {q.kind === "term" ? (
          <WhichTerm q={q} picked={typeof answer === "string" ? answer : null} onPick={settle} />
        ) : q.kind === "side" ? (
          <WhichSide q={q} picked={typeof answer === "string" ? answer : null} onPick={settle} />
        ) : (
          <>
            <h2 className="display text-2xl">{q.title}</h2>
            <p className="mt-2 mb-4 max-w-[62ch] text-lg">
              <Rich>{q.ask}</Rich>
            </p>
            <SumTask
              key={at}
              task={q}
              answer={answer && typeof answer !== "string" ? answer : undefined}
              onAnswer={settle}
            />
          </>
        )}
      </Card>
      {answer && (
        <Go
          className="mt-4"
          onClick={() => {
            setAt(at + 1);
            setAnswer(null);
          }}
        >
          {at + 1 < questions.length ? "Next" : "Finish"}{" "}
          <ArrowRight className="size-5" aria-hidden />
        </Go>
      )}
    </main>
  );
}
