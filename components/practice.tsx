"use client";

import { ArrowRight, Check, ChevronLeft, Lock, RotateCcw, ScrollText } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Landscape } from "@/components/landscape";
import { MarketScreen } from "@/components/market-screen";
import { Effects, PolicySheet, Skills, Speaker, percent } from "@/components/parts";
import { Text } from "@/components/rich";
import { Sources } from "@/components/sources";
import { GameTask } from "@/components/tasks/game-task";
import { TaskBody } from "@/components/tasks/task-body";
import { Card, Go, MAIN, PageHead, UP, Quiet } from "@/components/ui";
import { Portrait } from "@/components/world";
import { useStored } from "@/hooks/use-stored";
import { cn } from "@/lib/cn";
import { effectsOf, ending, type Company } from "@/lib/company";
import { mark, overall, share, type Answer, type Tally } from "@/lib/marking";
import { goTo, place, watchPlace } from "@/lib/place";
import {
  NEW_RUN,
  baggage,
  company,
  dayTally,
  daysDone,
  isDone,
  isOpen,
  isStarted,
  runTally,
  stepTally,
  tasksOn,
  type Run,
} from "@/lib/practice";
import { STEPS } from "@/lib/steps";
import { RUN } from "@/lib/stores";
import {
  GAUGES,
  GAUGE_KEYS,
  SKILL_KEYS,
  type Gauge,
  type Skill,
  type Step,
  type Task,
} from "@/lib/tasks";
import { inMillions } from "@/lib/units";

const reading = (k: Gauge, n: number) =>
  k === "trust" ? String(Math.round(n)) : inMillions(Math.round(n));

/** Cash, profit and trust, on show for the whole of the crisis. */
function Gauges({ now }: { now: Company }) {
  return (
    <dl aria-label="How Kingsley stands" className="mb-3 grid grid-cols-3 gap-2">
      {GAUGE_KEYS.map((k) => (
        <div key={k} className="rounded-xl bg-white/12 px-3 py-2">
          <dt className="font-semibold">{GAUGES[k].name}</dt>
          <dd>
            <span
              className={cn(
                "display block text-2xl tabular-nums",
                k === "cash" && now.cash < 40 && "text-sun",
              )}
            >
              {reading(k, now[k])}
            </span>
            <span className="text-[13px] opacity-80">{GAUGES[k].what}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** What's followed the player here from the other seats. */
function Carried({ run }: { run: Run }) {
  const items = baggage(run);
  return (
    <section aria-label="What you bring with you" className="rounded-xl bg-soft px-4 py-3">
      <h3 className="display text-xl">What you bring with you</h3>
      {items.length ? (
        <ul className="mt-2 flex flex-col gap-3">
          {items.map((c) => (
            <li key={c.flag} className="flex flex-col gap-1">
              {c.text}
              <Effects effects={[c.effect]} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1">
          Nothing yet. You’ve come straight here, so you start with a clean sheet. Sit in the other
          seats first and it’ll be a different week.
        </p>
      )}
    </section>
  );
}

function TaskCard({
  task,
  day,
  run,
  onAnswer,
}: {
  task: Task;
  day: number;
  run: Run;
  onAnswer: (a: Answer) => void;
}) {
  const answer = run.answers[task.id];
  const props = { answer, onAnswer };
  const effects = effectsOf(task, answer);
  const card = (
    <Card>
      {task.from && <Speaker who={task.from} className="mb-4" />}
      <h2 className="display text-2xl text-balance sm:text-3xl">{task.title}</h2>
      <div
        className={cn(
          "mt-3 flex flex-col gap-3 text-[17px]",
          (task.kind !== "scene" || task.market || task.people || task.carried) &&
            task.kind !== "game" &&
            "mb-5",
        )}
      >
        <Text lines={task.body} />
      </div>
      {task.kind === "scene" && task.market && <MarketScreen day={day + 1} />}
      {task.kind === "scene" && task.people && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {task.people.map((p) => (
            <li key={p}>
              <Speaker who={p} />
            </li>
          ))}
        </ul>
      )}
      {task.kind === "scene" && task.carried && <Carried run={run} />}
      {task.kind !== "game" && <TaskBody task={task} {...props} />}
      {task.sources && answer && <Sources list={task.sources} />}
      {effects.length > 0 && (task.kind === "scene" || answer) && (
        <div className="mt-3">
          <Effects effects={effects} />
        </div>
      )}
    </Card>
  );
  if (task.kind !== "game") return card;
  return (
    <div className="flex flex-col gap-4">
      {card}
      <GameTask task={task} {...props} />
    </div>
  );
}

const ADVICE: Record<Skill, string> = {
  numbers: "Your weakest was Numbers. Ten sums a day in the drills will shift it.",
  judgement:
    "Your weakest was Judgement. When in doubt, ask who’s allowed to decide, and whether they know yet.",
  people:
    "Your weakest was People. You can be immovable on the facts and still give the other side a fair hearing.",
};

function weakest(t: Tally): Skill | null {
  const tested = SKILL_KEYS.filter((k) => share(t[k]) !== null);
  return overall(t) < 0.97 && tested.length
    ? tested.reduce((a, b) => ((share(t[b]) ?? 1) < (share(t[a]) ?? 1) ? b : a))
    : null;
}

const lower = (title: string) => title.charAt(0).toLowerCase() + title.slice(1);
/** What a step's made of: days in a job, or questions. */
const part = (s: Step, n: number) => `${s.asks ? "question" : "day"}${n === 1 ? "" : "s"}`;

const ROW = "flex w-full items-center gap-4 overflow-hidden rounded-2xl text-left";
const isOver = (run: Run, s: Step) => daysDone(run, s) === s.days.length;

/** Clears the lot, once it's been asked twice. */
function Reset({ onReset }: { onReset: () => void }) {
  const [sure, setSure] = useState(false);
  if (!sure) {
    return (
      <button
        type="button"
        onClick={() => setSure(true)}
        className="inline-flex min-h-11 items-center gap-2 self-start font-semibold underline underline-offset-3"
      >
        <RotateCcw className="size-4" aria-hidden /> Start practice again
      </button>
    );
  }
  return (
    <Card className="flex flex-wrap items-center gap-3">
      <p className="mr-auto font-semibold">Clear every step and start again?</p>
      <Quiet onClick={() => setSure(false)}>Keep them</Quiet>
      <Go onClick={() => (onReset(), setSure(false))}>Start again</Go>
    </Card>
  );
}

/** The questions and the six seats. Any of them can be opened. */
function Steps({ run, onReset }: { run: Run; onReset: () => void }) {
  const next = STEPS.find((s) => !isOver(run, s));
  const total = runTally(run);
  const weak = weakest(total);
  const begun = run.done.length > 0 || run.read.length > 0 || Object.keys(run.answers).length > 0;
  return (
    <main className={MAIN}>
      <PageHead
        inLearn
        title="Practice"
        help="Start with the question everyone’s asking. Then sit in six seats at one company, from the market to the boardroom, in any order you like. What you decide in one has a way of turning up in another."
      />
      <div className="flex flex-col gap-4">
        {!next && (
          <Card>
            <h2 className="display text-3xl">You’ve sat in every chair</h2>
            <p className="mt-2 mb-5 max-w-[62ch] text-[17px]">
              Few people in a real company ever do. {weak && ADVICE[weak]}
            </p>
            <Skills tally={total} />
          </Card>
        )}
        <ol className="flex flex-col gap-2.5">
          {STEPS.map((s, i) => {
            const done = daysDone(run, s);
            const over = done === s.days.length;
            return (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => goTo(s.key)}
                  className={cn(
                    ROW,
                    "bg-card text-text hover:brightness-95 dark:hover:brightness-110",
                    s === next && "outline-3 outline-sun",
                  )}
                >
                  <span className="relative w-20 shrink-0 self-stretch overflow-hidden sm:w-40">
                    <Landscape weather={s.weather} className="absolute inset-0 h-full w-full" />
                    <span className="display absolute top-2 left-2 grid size-8 place-items-center rounded-full bg-sun text-lg text-ink">
                      {i + 1}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1 py-3.5 pr-3">
                    <span className="display block text-2xl">{s.title}</span>
                    <span className="block text-[15px] text-muted">{s.tag}</span>
                    <span className="mt-1.5 block font-semibold tabular-nums">
                      {over
                        ? `Done · ${percent(overall(stepTally(run, s)))}`
                        : done || s.days.some((d) => isStarted(run, d))
                          ? `${done} of ${s.days.length} ${part(s, 2)} done`
                          : `${s.days.length} ${part(s, 2)}`}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        {begun && <Reset onReset={onReset} />}
      </div>
    </main>
  );
}

const Up = ({ to, children }: { to: string; children: string }) => (
  <button type="button" onClick={() => goTo(to)} className={UP}>
    <ChevronLeft className="size-5" aria-hidden />
    {children}
  </button>
);

function StepView({ run, step }: { run: Run; step: Step }) {
  const over = isOver(run, step);
  const total = stepTally(run, step);
  const mean = overall(total);
  const weak = weakest(total);
  const after = STEPS[STEPS.indexOf(step) + 1];
  const upNext = step.days.find((d) => !run.done.includes(d.id))?.id;
  return (
    <main className={cn(MAIN, "pt-3")}>
      <Up to="">All the steps</Up>
      <PageHead title={step.title} help={step.tag} />
      <div className="flex flex-col gap-4">
        {over && (
          <Card>
            <div className="mb-4 flex items-center gap-3">
              <Portrait who={step.boss} className="size-14" />
              <h2 className="display text-2xl text-balance">
                {step.verdicts[mean >= 0.8 ? 0 : mean >= 0.5 ? 1 : 2]}
              </h2>
            </div>
            {step.key === "board" && <Ending run={run} />}
            {weak && <p className="mb-4 max-w-[62ch] text-[17px]">{ADVICE[weak]}</p>}
            <Skills tally={total} />
            {after && (
              <Go className="mt-5" onClick={() => goTo(after.key)}>
                On to {lower(after.title)} <ArrowRight className="size-5" aria-hidden />
              </Go>
            )}
          </Card>
        )}
        <ol className="flex flex-col gap-2">
          {step.days.map((d, i) => {
            const locked = !isOpen(run, step, i);
            const done = run.done.includes(d.id);
            const next = d.id === upNext;
            return (
              <li key={d.id}>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => goTo(`${step.key}/${i + 1}`)}
                  className={cn(
                    ROW,
                    locked
                      ? "bg-white/10"
                      : "bg-card text-text hover:brightness-95 dark:hover:brightness-110",
                    next && "outline-3 outline-sun",
                  )}
                >
                  <span
                    className={cn(
                      "relative h-20 w-20 shrink-0 overflow-hidden sm:w-36",
                      locked && "opacity-40",
                    )}
                  >
                    <Landscape weather={d.weather} className="h-full w-full" />
                  </span>
                  <span className="min-w-0 flex-1 py-2.5">
                    <span className="block text-sm opacity-80">{d.date}</span>
                    <span className="display block text-xl">{d.title}</span>
                  </span>
                  <span className="pr-4 text-lg font-bold tabular-nums">
                    {locked ? (
                      <Lock className="size-5 opacity-60" aria-label="Locked" />
                    ) : done ? (
                      percent(overall(dayTally(run, d)))
                    ) : (
                      <span className="display flex items-center gap-1">
                        {isStarted(run, d) ? "Carry on" : "Start"}
                        <ArrowRight className="size-5" aria-hidden />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </main>
  );
}

/** How the winter came out for Kingsley. */
function Ending({ run }: { run: Run }) {
  const { title, text } = ending(company(run));
  return (
    <div className="mb-5 rounded-xl bg-soft px-4 py-3">
      <h3 className="display text-2xl">{title}</h3>
      <p className="mt-1 max-w-[62ch] text-[17px]">{text}</p>
    </div>
  );
}

function DayOver({
  run,
  step,
  at,
  onAgain,
}: {
  run: Run;
  step: Step;
  at: number;
  onAgain: () => void;
}) {
  const day = step.days[at];
  const next = step.days[at + 1];
  const marked = tasksOn(run, day).filter((t) => t.kind !== "scene");
  return (
    <Card>
      <h2 className="display text-3xl">{step.asks ? "Question answered" : "Day done"}</h2>
      <div className="mt-4">
        <Skills tally={dayTally(run, day)} />
      </div>
      <h3 className="display mt-6 text-xl">Take away</h3>
      <ul className="mt-1.5 flex list-disc flex-col gap-1.5 pl-5 text-[17px]">
        {day.learned.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <h3 className="display mt-6 text-xl">How it went</h3>
      <ul className="mt-1.5">
        {marked.map((t) => {
          const m = mark(t, run.answers[t.id] ?? {});
          const add = (x: typeof m.got) => Object.values(x).reduce((a, b) => a + b, 0);
          return (
            <li
              key={t.id}
              className="flex justify-between gap-4 border-b border-edge py-2 last:border-0"
            >
              <span>{t.title}</span>
              <span className="font-semibold whitespace-nowrap tabular-nums">
                {add(m.got)} of {add(m.of)}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Go onClick={() => goTo(next ? `${step.key}/${at + 2}` : step.key)}>
          {next
            ? `On to ${step.asks ? lower(next.date) : next.date.split(" ")[0]}`
            : "See how it went"}{" "}
          <ArrowRight className="size-5" aria-hidden />
        </Go>
        <Quiet onClick={onAgain}>Do this {part(step, 1)} again</Quiet>
      </div>
    </Card>
  );
}

function DayView({
  run,
  step,
  index,
  set,
}: {
  run: Run;
  step: Step;
  index: number;
  set: (r: Run) => void;
}) {
  const d = step.days[index];
  const tasks = tasksOn(run, d);
  const [at, setAt] = useState(() => {
    const first = tasks.findIndex((t) => !isDone(run, t));
    return first < 0 ? tasks.length : first;
  });
  const [policy, setPolicy] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) top.current?.scrollIntoView({ block: "start" });
    moved.current = true;
  }, [at]);

  // With `at()`, as there isn't one once the day's over
  const task = tasks.at(at);
  const forward = () => {
    if (!task) return;
    const last = at + 1 >= tasks.length;
    const read =
      task.kind === "scene" && !run.read.includes(task.id) ? [...run.read, task.id] : run.read;
    // Reaching the end is what finishes a day
    const done = last && !run.done.includes(d.id) ? [...run.done, d.id] : run.done;
    if (read !== run.read || done !== run.done) set({ ...run, read, done });
    setAt(at + 1);
  };
  const again = () => {
    const ids = new Set(d.tasks.map((t) => t.id));
    set({
      ...run,
      answers: Object.fromEntries(Object.entries(run.answers).filter(([id]) => !ids.has(id))),
      read: run.read.filter((id) => !ids.has(id)),
    });
    setAt(0);
  };
  return (
    <main>
      <div className="relative overflow-hidden">
        <Landscape weather={d.weather} className="h-44 w-full sm:h-60" />
        <div className="absolute inset-x-0 top-0">
          <div className="mx-auto max-w-[760px] px-4 pt-3 text-ink">
            <div className="inline-block rounded-xl bg-white/85 px-3.5 py-2">
              <p className="text-sm font-semibold">{d.date}</p>
              <h1 className="display text-2xl sm:text-3xl">{d.title}</h1>
              <p className="max-w-[46ch] text-[15px] leading-snug">{d.aim}</p>
            </div>
          </div>
        </div>
      </div>
      <div ref={top} className="mx-auto w-full max-w-[760px] scroll-mt-28 px-4 pt-3 pb-14">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Up to={step.key}>{step.title}</Up>
          <ol
            aria-label="Today’s tasks"
            className="order-last flex w-full justify-center sm:order-none sm:w-auto"
          >
            {tasks.map((t, i) => {
              const done = isDone(run, t);
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    disabled={!done && i !== at}
                    aria-current={i === at ? "step" : undefined}
                    aria-label={`${t.title}${done ? ", done" : ""}`}
                    title={t.title}
                    onClick={() => setAt(i)}
                    className="grid h-11 w-7 place-items-center"
                  >
                    <span
                      className={cn(
                        "grid size-5 place-items-center rounded-full border-2",
                        i === at
                          ? "border-sun bg-sun text-ink"
                          : done
                            ? "border-white bg-white text-ink"
                            : "border-white/50",
                      )}
                    >
                      {done && <Check className="size-3.5" strokeWidth={4} aria-hidden />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={() => setPolicy(true)}
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-3"
          >
            <ScrollText className="size-5" aria-hidden /> Crib sheet
          </button>
        </div>
        {step.key === "board" && <Gauges now={company(run)} />}
        {task ? (
          <>
            <TaskCard
              key={task.id}
              task={task}
              day={index}
              run={run}
              onAnswer={(a) => set({ ...run, answers: { ...run.answers, [task.id]: a } })}
            />
            {(task.kind === "scene" || task.id in run.answers) && (
              <Go className="mt-4" onClick={forward}>
                {at + 1 < tasks.length ? "Next" : `Finish the ${part(step, 1)}`}{" "}
                <ArrowRight className="size-5" aria-hidden />
              </Go>
            )}
          </>
        ) : (
          <DayOver run={run} step={step} at={index} onAgain={again} />
        )}
      </div>
      {policy && <PolicySheet onClose={() => setPolicy(false)} />}
    </main>
  );
}

export function Practice() {
  const { ready, value: run, set } = useStored(RUN);
  const at = useSyncExternalStore(watchPlace, place, () => "");
  if (!ready) return <main className={MAIN} aria-busy />;
  const [key, day] = at.split("/");
  const step = STEPS.find((s) => s.key === key);
  if (!step) return <Steps run={run} onReset={() => set(NEW_RUN)} />;
  const index = Number(day) - 1;
  if (step.days[index] && isOpen(run, step, index)) {
    return <DayView key={at} run={run} step={step} index={index} set={set} />;
  }
  return <StepView run={run} step={step} />;
}
