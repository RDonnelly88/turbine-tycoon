import { plans, range, total } from "@/lib/balance";
import { best as bestPlan, profit } from "@/lib/dispatch";
import { breaches, locked, path, type Game } from "@/lib/floor";
import {
  SKILL_KEYS,
  type Cause,
  type Deal,
  type LimitLine,
  type Marks,
  type Option,
  type Skill,
  type Status,
  type Task,
  type TaskOf,
} from "@/lib/tasks";

/** What the player did with a task, kept in their browser. */
export type Answer = {
  picks?: number[];
  tries?: number;
  given?: number;
  causes?: Record<string, Cause>;
  statuses?: Record<string, Status>;
  said?: Record<string, string>;
  on?: boolean[];
  game?: Game;
};
export type Mark = { got: Marks; of: Marks };

/** Near enough: within 1.5%, or half the last digit asked for. */
export function close(given: number, answer: number, dp: number) {
  return Math.abs(given - answer) <= Math.max(Math.abs(answer) * 0.015, 0.5 / 10 ** dp + 1e-9);
}

const SIZES = [100, 1000, 1_000_000];
/** How many times too big an answer is, when that's all that's wrong with it: 1,000 for pounds given as £k, or 0.01 for a share given as a percentage. */
export function outBy(given: number, answer: number): number | null {
  const near = (n: number) => answer !== 0 && Math.abs(n - answer) <= Math.abs(answer) * 0.015;
  return SIZES.flatMap((s) => [s, 1 / s]).find((s) => near(given / s)) ?? null;
}

/** The most each skill could have had from a set of options. */
function best(options: readonly Option[]): Marks {
  const of: Marks = {};
  for (const o of options) {
    for (const k of SKILL_KEYS) {
      if (o.marks[k] !== undefined) of[k] = Math.max(of[k] ?? 0, o.marks[k]);
    }
  }
  return of;
}

function add(into: Marks, more: Marks) {
  for (const k of SKILL_KEYS) if (more[k] !== undefined) into[k] = (into[k] ?? 0) + more[k];
}

/** Two for a deal with the right cause, one for spotting it, and one off for each good deal flagged. */
export function markDeals(deals: readonly Deal[], causes: Record<string, Cause>): Mark {
  let got = 0;
  let of = 0;
  for (const d of deals) {
    const said = causes[d.id];
    if (d.fault) {
      of += 2;
      if (said) got += said === d.fault.cause ? 2 : 1;
    } else if (said) got -= 1;
  }
  return { got: { numbers: Math.max(0, got) }, of: { numbers: of } };
}

export const markLimits = (
  lines: readonly LimitLine[],
  statuses: Record<string, Status>,
): Mark => ({
  got: { judgement: lines.filter((l) => statuses[l.id] === l.status).length },
  of: { judgement: lines.length },
});

/** The plant that sets the price: the last one needed to meet demand. */
export function marginal({ plants, demand }: Pick<TaskOf<"stack">, "plants" | "demand">) {
  let total = 0;
  return plants.findIndex((p) => (total += p.gw) >= demand);
}

/** Four for the best plan there was, and less for each bit of profit left behind. */
const markPlan = (task: TaskOf<"dispatch">, on: boolean[]): Mark => ({
  got: { numbers: Math.round(4 * Math.max(0, profit(task, on) / profit(task, bestPlan(task)))) },
  of: { numbers: 4 },
});

/** Four for a guess with no more than £10 in the wrong place, and one less for each £10 after that. */
export const misplaced = (task: TaskOf<"split">, guess: readonly number[]) =>
  task.parts.reduce((sum, p, i) => sum + Math.abs(p.share - (guess[i] ?? 0)), 0) / 2;
const markSplit = (task: TaskOf<"split">, guess: readonly number[]): Mark => ({
  got: { numbers: Math.max(0, 4 - Math.max(0, Math.ceil(misplaced(task, guess) / 10) - 1)) },
  of: { numbers: 4 },
});

/** Four for the cheapest way through, and less the closer it came to the dearest. */
function markBalance({ moments }: TaskOf<"balance">, picks: readonly number[]): Mark {
  const { best: low, worst: high } = range(moments);
  const [least, most] = [total(moments, low), total(moments, high)];
  const through = plans(moments).some((p) => p.every((n, i) => n === picks[i]));
  return {
    got: {
      numbers: through ? Math.round((4 * (most - total(moments, picks))) / (most - least)) : 0,
    },
    of: { numbers: 4 },
  };
}

/** For how it was traded and never for how it came out, since that's partly luck. */
function markGame(game: Game | undefined): Mark {
  const of = { judgement: 4 };
  if (!game?.trades.length) return { got: { judgement: 0 }, of };
  const got =
    game.scenario === "plant"
      ? Math.round(4 * Math.min(1, locked(game) / 0.5))
      : 4 - breaches(game, path(game));
  return { got: { judgement: Math.max(0, got) }, of };
}

/** Two for a sum right first time, one for the second, none once the working's been shown. */
const markSum = (task: TaskOf<"sum">, a: Answer): Mark => {
  const right = a.given !== undefined && close(a.given, task.answer, task.dp);
  return { got: { numbers: right ? (a.tries === 1 ? 2 : 1) : 0 }, of: { numbers: 2 } };
};

export function mark(task: Task, answer: Answer): Mark {
  switch (task.kind) {
    case "scene":
      return { got: {}, of: {} };
    case "sum":
      return markSum(task, answer);
    case "recon":
      return markDeals(task.deals, answer.causes ?? {});
    case "limits":
      return markLimits(task.lines, answer.statuses ?? {});
    case "stack":
      return { got: { numbers: answer.picks?.[0] === marginal(task) ? 2 : 0 }, of: { numbers: 2 } };
    case "sort":
      return {
        got: { judgement: task.items.filter((i) => answer.said?.[i.id] === i.answer).length },
        of: { judgement: task.items.length },
      };
    case "ticket":
      return {
        got: { numbers: task.fields.filter((f) => answer.said?.[f.name] === f.answer).length },
        of: { numbers: task.fields.length },
      };
    case "dispatch":
      return markPlan(task, answer.on ?? []);
    case "split":
      return markSplit(task, answer.picks ?? []);
    case "balance":
      return markBalance(task, answer.picks ?? []);
    case "game":
      return markGame(answer.game);
    case "choice":
    case "note": {
      const sets = task.kind === "choice" ? [task.options] : task.slots.map((s) => s.options);
      const total: Mark = { got: {}, of: {} };
      sets.forEach((options, i) => {
        add(total.of, best(options));
        add(total.got, options[answer.picks?.[i] ?? -1]?.marks ?? {});
      });
      return total;
    }
  }
}

export type Tally = Record<Skill, { got: number; of: number }>;

export function tally(marks: readonly Mark[]): Tally {
  const total = Object.fromEntries(SKILL_KEYS.map((k) => [k, { got: 0, of: 0 }])) as Tally;
  for (const m of marks) {
    for (const k of SKILL_KEYS) {
      total[k].got += m.got[k] ?? 0;
      total[k].of += m.of[k] ?? 0;
    }
  }
  return total;
}

/** A skill as a share of what it could have been, or null before it's been tested. */
export const share = ({ got, of }: { got: number; of: number }) =>
  of ? Math.max(0, got) / of : null;

/** The share of every mark going. */
export function overall(t: Tally) {
  const sum = SKILL_KEYS.reduce((s, k) => ({ got: s.got + t[k].got, of: s.of + t[k].of }), {
    got: 0,
    of: 0,
  });
  return share(sum) ?? 0;
}
