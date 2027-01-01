import { START, add, carried, effectsOf, type Company } from "@/lib/company";
import { breaches, path } from "@/lib/floor";
import { mark, tally, type Answer } from "@/lib/marking";
import { STEPS } from "@/lib/steps";
import type { Day, Step, Task } from "@/lib/tasks";

/** A run through the steps. Marks are worked out from the answers each time; nothing's kept as a running tally. */
export type Run = { done: string[]; answers: Record<string, Answer>; read: string[] };
export const NEW_RUN: Run = { done: [], answers: {}, read: [] };

/** Anything in storage could be from an older version, so it's only taken if it has the right shape. */
export function readRun(value: unknown): Run | null {
  const v = value as Run | null;
  return v &&
    Array.isArray(v.done) &&
    typeof v.answers === "object" &&
    v.answers &&
    Array.isArray(v.read)
    ? v
    : null;
}

const ALL = STEPS.flatMap((s) => s.days.flatMap((d) => d.tasks));

/** What's been decided so far, in any seat. */
function flagsOf(run: Run): string[] {
  const flags: string[] = [];
  for (const t of ALL) {
    const a = run.answers[t.id];
    if (!a) continue;
    if (t.kind === "game" && t.scenario === "desk" && a.game) {
      flags.push(breaches(a.game, path(a.game)) ? "desk-over" : "desk-clean");
    }
    const sets =
      t.kind === "choice" ? [t.options] : t.kind === "note" ? t.slots.map((s) => s.options) : [];
    sets.forEach((options, i) => {
      const flag = options[a.picks?.[i] ?? -1]?.flag;
      if (flag) flags.push(flag);
    });
  }
  return flags;
}

export const baggage = (run: Run) => carried(flagsOf(run));

/** The day's tasks for this player, given what they've decided so far. */
export function tasksOn(run: Run, day: Day): Task[] {
  const flags = flagsOf(run);
  return day.tasks.filter((t) => !t.when || t.when(flags));
}

export const isDone = (run: Run, task: Task) =>
  task.kind === "scene" ? run.read.includes(task.id) : task.id in run.answers;
export const isStarted = (run: Run, day: Day) => day.tasks.some((t) => isDone(run, t));
/** Any step can be played at any time, but the days in a job go in order. */
export const isOpen = (run: Run, step: Step, at: number) =>
  at === 0 || !!step.asks || run.done.includes(step.days[at - 1].id);
export const daysDone = (run: Run, step: Step) =>
  step.days.filter((d) => run.done.includes(d.id)).length;

const marksOn = (run: Run, day: Day) =>
  tasksOn(run, day)
    .filter((t) => t.id in run.answers)
    .map((t) => mark(t, run.answers[t.id]));

export const dayTally = (run: Run, day: Day) => tally(marksOn(run, day));
export const stepTally = (run: Run, step: Step) => tally(step.days.flatMap((d) => marksOn(run, d)));
export const runTally = (run: Run) =>
  tally(STEPS.flatMap((s) => s.days).flatMap((d) => marksOn(run, d)));

/** How the company stands, given what's been brought to the boardroom and done there. */
export function company(run: Run): Company {
  const board = STEPS.find((s) => s.key === "board");
  const dealt = (board?.days ?? []).flatMap((d) => tasksOn(run, d)).filter((t) => isDone(run, t));
  return add(START, [
    ...baggage(run).map((c) => c.effect),
    ...dealt.flatMap((t) => effectsOf(t, run.answers[t.id])),
  ]);
}
