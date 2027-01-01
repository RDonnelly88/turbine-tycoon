import { ROUND } from "@/lib/kingsley/cfd";
import {
  TARIFF,
  apply,
  fixedAhead,
  has,
  homesAhead,
  homesMw,
  remember,
  tell,
  today,
  windAhead,
  windMw,
  type Kingsley,
  type Seat,
} from "@/lib/kingsley/company";
import { CRISIS } from "@/lib/kingsley/crisis";
import { CALLS } from "@/lib/kingsley/grid";
import { RIVALRY, rivalNews } from "@/lib/kingsley/rival";
import { SILLY } from "@/lib/kingsley/silly";
import { startOf } from "@/lib/kingsley/starts";
import { FREEZE, hoursLeft, year } from "@/lib/kingsley/year";
import type { Answer } from "@/lib/marking";
import { mark, overall, tally } from "@/lib/marking";
import type { Person } from "@/lib/people";
import { hash, random } from "@/lib/random";
import { STEPS } from "@/lib/steps";
import type { Option, Task } from "@/lib/tasks";
import { money, num, price } from "@/lib/units";

/** Something that lands on a desk. */
export type Job = {
  id: string;
  who: Person;
  /** What's in the bubble */
  label: string;
  needs?: Seat | "plant";
  also?: (s: Kingsley) => boolean;
  /** Days before it's too late, for the ones that can't wait */
  rush?: number;
  /** What it would have been remembered as, if nobody answers */
  missed?: string;
  /** What picking an answer does, when it’s more than money and trust */
  does?: (s: Kingsley, picked: Option) => Kingsley;
  /** Numbers from the company as it stands, taken when the job turns up */
  facts?: (s: Kingsley) => number[];
  task: (facts: number[]) => Task;
};

const WRITTEN = new Map(STEPS.flatMap((s) => s.days.flatMap((d) => d.tasks)).map((t) => [t.id, t]));
/** One of the practice steps' tasks, as a job. */
function written(id: string, who: Person, label: string, more: Partial<Job> = {}): Job {
  return { id, who, label, task: () => WRITTEN.get(id)!, ...more };
}

const k = (pounds: number) => pounds / 1000;

/** Ones made from the player's own figures. */
const OWN: Record<string, Job> = {
  day: {
    id: "own-day",
    who: "isla",
    label: "What did we earn?",
    also: (s) => s.farms > 0,
    facts: (s) => {
      const y = year(s.seed)[Math.max(0, s.day - 1)];
      return [Math.max(5, Math.round(windMw(s, y.wind))), Math.round(y.power)];
    },
    task: ([mw, at]) => ({
      id: "own-day",
      kind: "sum",
      title: "What did we earn?",
      from: "isla",
      body: [
        `Hello! Here’s the sum this whole place runs on. Yesterday our wind farms averaged **${mw} MW**, all day long. Power was **£${at}** a [[baseload|MWh]]. What did we earn, in **£ thousands**?`,
      ],
      answer: k(mw * 24 * at),
      unit: "£k",
      dp: 0,
      hint: "A megawatt for an hour is a megawatt-hour. So it’s MW × 24 hours × the price.",
      help: ["day", "thousand"],
      steps: [
        `${mw} MW × 24 hours = ${num(mw * 24)} MWh`,
        `${num(mw * 24)} × £${at} = ${money(mw * 24 * at)}`,
      ],
      so: "Two things move that number: how hard the wind blows, and the price. You can’t do anything about the first. Most of this game is about the second.",
    }),
  },
  homes: {
    id: "own-homes",
    who: "isla",
    label: "Are the homes paying?",
    also: (s) => s.homes > 0,
    facts: (s) => [s.homes, Math.round(homesMw(s, today(s).need)), Math.round(today(s).power)],
    task: ([homes, mw, at]) => ({
      id: "own-homes",
      kind: "sum",
      title: "Are the homes paying?",
      from: "isla",
      body: [
        `Our **${num(homes * 50)},000 homes** are using **${mw} MW** today. They pay us a fixed **£${TARIFF}** a MWh, and it’s costing **£${at}** to buy. What do we make on them today, in **£ thousands**? It’s below zero if we’re losing.`,
      ],
      answer: k(mw * 24 * (TARIFF - at)),
      unit: "£k",
      dp: 0,
      hint: `First the margin on each MWh: £${TARIFF} less £${at}. Then × MW × 24.`,
      help: ["day", "thousand"],
      steps: [
        `£${TARIFF} − £${at} = ${price(TARIFF - at)}`,
        `${mw} × 24 = ${num(mw * 24)} MWh`,
        `${num(mw * 24)} × ${price(TARIFF - at)} = ${money(mw * 24 * (TARIFF - at))}`,
      ],
      so: "Their price is fixed and ours isn’t. When power’s dear the homes lose money and the wind farms make it, so they cancel each other out. That’s a [[naturalhedge|natural hedge]].",
    }),
  },
  gain: {
    id: "own-gain",
    who: "kris",
    label: "Are we up or down?",
    needs: "desk",
    also: (s) => s.sold > 0 && Math.abs(s.soldAt - today(s).winter) > 0.5,
    facts: (s) => [
      s.sold,
      Math.round(s.soldAt * 100) / 100,
      Math.round(today(s).winter * 100) / 100,
      hoursLeft(s.day),
    ],
    task: ([mw, sold, now, hours]) => ({
      id: "own-gain",
      kind: "sum",
      title: "Are we up or down?",
      from: "kris",
      body: [
        `This one’s yours. You’ve [[short|sold]] **${mw} MW** of winter at an average of **${price(sold)}**. It’s **${price(now)}** now, and there are **${num(hours)} hours** to go. What’s that worth to us, in **£ thousands**? It’s below zero if we’re down.`,
      ],
      answer: k((sold - now) * mw * hours),
      unit: "£k",
      dp: 0,
      hint: "You sold, so you gain if the price falls. The change × MW × hours.",
      help: [{ hours }, "thousand"],
      steps: [
        `${price(sold)} − ${price(now)} = ${price(sold - now)}`,
        `${mw} × ${num(hours)} = ${num(mw * hours)} MWh`,
        `${price(sold - now)} × ${num(mw * hours)} = ${money((sold - now) * mw * hours)}`,
      ],
      so: "If it’s a loss, don’t panic. The wind it covers has gained about as much. That’s what [[mtm|marking to market]] a [[hedge]] always looks like: one side up, one side down.",
    }),
  },
  ratio: {
    id: "own-ratio",
    who: "dev",
    label: "How covered are we?",
    needs: "risk",
    also: (s) => s.sold > 0 && s.farms > 0,
    facts: (s) => [
      Math.round(windAhead(s)),
      s.sold,
      Math.round(homesAhead(s)),
      Math.round(fixedAhead(s)),
    ],
    // Games from before there were CfDs have no fourth figure
    task: ([wind, sold, homes, fixed = 0]) => ({
      id: "own-ratio",
      kind: "sum",
      title: "How covered are we?",
      from: "dev",
      body: [
        `Your real numbers, this time. We expect the wind to make **${wind} MW** this winter. You’ve sold **${sold} MW** ahead${homes ? `, and our homes will use **${homes} MW**` : ""}. ${fixed ? `Another **${fixed} MW** is on the CfD, so its price is fixed. ` : ""}What share of the wind is spoken for, as a **percentage**?`,
      ],
      answer: ((sold + homes + fixed) / wind) * 100,
      unit: "%",
      dp: 0,
      hint: "Add up what’s spoken for, and divide by what the wind should make.",
      help: ["percent"],
      steps: [
        ...(homes || fixed
          ? [
              `${[sold, homes, fixed].filter(Boolean).join(" + ")} = ${sold + homes + fixed} MW spoken for`,
            ]
          : []),
        `${sold + homes + fixed} ÷ ${wind} = ${num(((sold + homes + fixed) / wind) * 100)}%`,
      ],
      so: "That’s your [[hedgeratio|hedge ratio]]. Too low and a fall in the price hurts. Over 100% and you’ve sold wind you won’t have, so a **rise** hurts instead. That’s being [[overhedged|over-hedged]].",
    }),
  },
  stress: {
    id: "own-stress",
    who: "euan",
    label: "What if it jumps £50?",
    needs: "board",
    also: (s) => s.sold > 0 && s.day < FREEZE - 20,
    facts: (s) => [s.sold, hoursLeft(s.day), Math.round(s.cash)],
    task: ([mw, hours, cash]) => ({
      id: "own-stress",
      kind: "sum",
      title: "What if it jumps £50?",
      from: "euan",
      body: [
        `“You’ve [[short|sold]] **${mw} MW** of winter on the [[exchange]], with **${num(hours)} hours** left. Say there’s a cold snap and it jumps by **£50**. They’d want the difference in cash the next day. How much, in **£ millions**? We’ve got £${cash}m.”`,
      ],
      answer: (mw * hours * 50) / 1e6,
      unit: "£m",
      dp: 1,
      hint: "MW × hours × the rise.",
      help: [{ hours }, "million"],
      steps: [
        `${mw} × ${num(hours)} = ${num(mw * hours)} MWh`,
        `${num(mw * hours)} × £50 = ${money(mw * hours * 50)}`,
      ],
      so: `${(mw * hours * 50) / 1e6 > cash ? "**We haven’t got that.** Think about a bank facility before the cold gets here." : "We could pay it. I’d still like a bank facility before the cold gets here."} A hedge can be right and still empty the account. That’s [[liquidityrisk|liquidity risk]].`,
    }),
  },
};

/** In the order each desk brings them up. */
export const JOBS: Job[] = [
  OWN.day,
  written("w2-paid", "isla", "Paid to do nothing?", {
    also: (s) =>
      s.farms > 0 &&
      year(s.seed)
        .slice(startOf(s).day, s.day + 1)
        .some((d) => d.full),
  }),
  written("m1-windy", "isla", "Who sets the price?"),
  written("m1-fuel", "isla", "What’s the gas cost?"),
  written("m2-carbon", "isla", "And the carbon?"),
  OWN.homes,
  written("m2-spark", "isla", "What’s left over?"),
  written("m1-still", "isla", "It’s gone still"),
  written("m1-cousin", "isla", "A text for you"),
  written("m2-cavern", "isla", "An empty cavern"),
  written("m2-store", "isla", "What’s it worth?"),
  written("m3-news", "isla", "Six headlines"),
  written("m3-sunday", "isla", "Sunday, 04:00"),
  written("m3-below", "isla", "Below zero?"),

  written("p1-start", "mark", "Is it worth starting?", { needs: "plant" }),
  written("p1-run", "mark", "Tomorrow’s plan", { needs: "plant" }),
  written("p1-spike", "kris", "Four good hours", {
    needs: "plant",
    also: (s) => has(s, "desk"),
    rush: 14,
  }),
  written("p3-rattle", "mark", "Funny noise", { needs: "plant", rush: 12, missed: "nursed" }),
  written("p3-lost", "mark", "What’s tonight worth?", {
    needs: "plant",
    also: (s) => "p3-rattle" in s.answers,
  }),
  written("p3-first", "mark", "Who hears first?", {
    needs: "plant",
    also: (s) => "p3-rattle" in s.answers && has(s, "desk"),
    rush: 14,
    missed: "tipped",
  }),
  written("p2-short", "mark", "Sixty short", { needs: "plant" }),
  written("p2-ten", "isla", "The wind’s dying", { needs: "plant", rush: 12 }),
  written("p2-night", "mark", "A tempting morning", { needs: "plant" }),
  written("p3-who", "mark", "Stop, or carry on?", { needs: "plant" }),

  written("t1-sides", "kris", "Long or short?", { needs: "desk" }),
  written("t1-round", "kris", "Changed my mind", { needs: "desk" }),
  written("t1-ten", "kris", "Sell 50?", { needs: "desk", rush: 12 }),
  OWN.gain,
  written("t4-again", "kris", "A bad week", { needs: "desk" }),
  written("t3-therms", "kris", "How much gas?", { needs: "desk", also: (s) => s.plant }),
  written("t3-leg", "priya", "Two out of three", {
    needs: "office",
    also: (s) => s.plant && has(s, "desk"),
    rush: 12,
  }),
  written("t1-gain", "kris", "How’s it doing?", { needs: "desk" }),

  written("o1-first", "priya", "Book this one", { needs: "office" }),
  written("o2-recon", "priya", "They don’t match", { needs: "office" }),
  written("o3-bank", "priya", "New bank details", {
    needs: "office",
    rush: 12,
    missed: "paid-fraud",
  }),
  written("o1-second", "priya", "Say that again?", { needs: "office" }),
  written("o1-late", "kris", "A small favour", { needs: "office", also: (s) => has(s, "desk") }),
  written("o3-late", "priya", "Late again", { needs: "office", missed: "halden-quiet", rush: 30 }),
  written("o2-worth", "priya", "Does it matter?", { needs: "office" }),
  written("o2-whose", "priya", "Who’s wrong?", { needs: "office" }),
  written("o3-order", "priya", "Tonight or tomorrow?", { needs: "office" }),
  written("o2-seats", "priya", "Whose job is it?", { needs: "office" }),
  written("o3-net", "priya", "Both ways at once", { needs: "office", also: (s) => s.day > 245 }),

  OWN.ratio,
  written("1-shortcut", "kris", "A friendly offer", { needs: "risk", also: (s) => has(s, "desk") }),
  written("3-recon", "dev", "3 breaks", { needs: "risk" }),
  written("4-breach", "kris", "“Give it a day”", {
    needs: "risk",
    also: (s) => has(s, "desk"),
    rush: 12,
    missed: "held",
  }),
  written("1-therms", "dev", "Pence to pounds", { needs: "risk" }),
  written("3-limits", "dev", "Check the limits", { needs: "risk" }),
  written("4-most", "catriona", "Is that the most?", { needs: "risk" }),
  written("3-lineage", "dev", "Er, bad news", { needs: "risk" }),
  written("2-fix", "dev", "Can I fix it?", { needs: "risk", also: (s) => "3-recon" in s.answers }),
  written("8-lookback", "kris", "A tidier history", { needs: "risk", also: (s) => has(s, "desk") }),
  written("9-expect", "dev", "How often is it wrong?", { needs: "risk" }),

  OWN.stress,
  written("5-close", "euan", "“Get us out of them”", { needs: "board", also: (s) => s.sold > 0 }),
];

/** The ones that come up on their own day, whatever else is going on. */
export const DATED = [...CRISIS, ...RIVALRY, ...ROUND, ...CALLS, ...SILLY];
const ALL = new Map([...JOBS, ...DATED].map((j) => [j.id, j]));
export const job = (id: string) => ALL.get(id);
export const taskFor = (s: Kingsley, id: string) => job(id)?.task(s.facts[id] ?? []);

const gone = (s: Kingsley, id: string) =>
  id in s.answers || s.missed.includes(id) || s.live.some((l) => l.id === id);
const ready = (s: Kingsley, j: Job) =>
  !gone(s, j.id) && (!j.needs || has(s, j.needs)) && (!j.also || j.also(s));

const place = (s: Kingsley, j: Job): Kingsley => ({
  ...s,
  live: [...s.live, { id: j.id, due: j.rush ? s.day + j.rush : null }],
  facts: j.facts ? { ...s.facts, [j.id]: j.facts(s) } : s.facts,
});

const AT_ONCE = 3;
/** The next job that turns up: the front of the queue at whichever desk has been quietest. */
function pick(s: Kingsley): Job | undefined {
  const seen = (seat: Job["needs"]) => JOBS.filter((j) => j.needs === seat && gone(s, j.id)).length;
  const first = new Map<Job["needs"], Job>();
  for (const j of JOBS) if (!first.has(j.needs) && ready(s, j)) first.set(j.needs, j);
  return [...first.values()].toSorted((a, b) => seen(a.needs) - seen(b.needs))[0];
}

/** New work, and work that's gone stale. Runs once a day, after the money. */
export function work(was: Kingsley): Kingsley {
  if (was.over) return was;
  let s = was;
  for (const l of s.live.filter((x) => x.due !== null && x.due <= s.day)) {
    const j = job(l.id);
    s = { ...s, live: s.live.filter((x) => x.id !== l.id), missed: [...s.missed, l.id] };
    if (!j) continue;
    s = tell(
      apply(s, { trust: -3 }),
      `“${j.label.replaceAll(/[“”]/g, "")}” went unanswered, and it was dealt with badly without you.`,
    );
    if (j.missed) s = remember(s, j.missed);
    const otherwise = DATED.find((d) => d.id === l.id)?.otherwise;
    if (otherwise) s = otherwise(s);
  }
  for (const j of DATED.filter(
    (d) => (d.when ? d.when(s.seed) : d.day) === s.day && !gone(s, d.id),
  )) {
    if (j.also && !j.also(s)) s = j.otherwise ? j.otherwise(s) : s;
    else s = j.quiet ? place(s, j) : { ...place(s, j), notices: [...s.notices, `job:${j.id}`] };
  }
  s = rivalNews(s);
  // The week before the freeze and the freeze itself have their own work
  if (s.day >= s.nextJob && s.day < FREEZE - 7) {
    const j = s.live.length < AT_ONCE ? pick(s) : undefined;
    if (j) s = place(s, j);
    s = {
      ...s,
      nextJob: s.day + (j ? 6 + Math.floor(random(hash(`${s.seed}:job:${s.day}`))() * 3) : 2),
    };
  }
  return s;
}

/** The share of a job's marks that an answer got. A thing to read is always worth all of it. */
export function scoreOf(task: Task, answer: Answer) {
  const t = tally([mark(task, answer)]);
  return task.kind === "scene" ? 1 : overall(t);
}

export type Reward = { know: number; trust: number };
export const rewardFor = (score: number): Reward => ({
  know: score >= 0.9 ? 3 : score >= 0.6 ? 2 : score >= 0.3 ? 1 : 0,
  trust: score >= 0.8 ? 1 : score < 0.3 ? -1 : 0,
});

/** Takes an answer, and does what follows from it. */
export function settle(was: Kingsley, id: string, answer: Answer): Kingsley {
  const j = job(id);
  if (!j || id in was.answers || !was.live.some((l) => l.id === id)) return was;
  const task = j.task(was.facts[id] ?? []);
  const { know, trust } =
    task.kind === "scene" ? { know: 0, trust: 0 } : rewardFor(scoreOf(task, answer));
  let s: Kingsley = {
    ...was,
    answers: { ...was.answers, [id]: answer },
    live: was.live.filter((l) => l.id !== id),
    know: was.know + know,
  };
  s = apply(s, { trust: trust * (trust > 0 && has(s, "calls") ? 1.5 : 1) });
  if (task.effect) s = apply(s, task.effect);
  const option = task.kind === "choice" ? task.options[answer.picks?.[0] ?? -1] : undefined;
  if (option?.effect) s = apply(s, option.effect);
  if (option?.flag) s = remember(s, option.flag);
  return j.does && option ? j.does(s, option) : s;
}

/** How the player's done across every job so far. */
export function record(s: Kingsley) {
  const done = Object.keys(s.answers).flatMap((id) => {
    const t = taskFor(s, id);
    return t && t.kind !== "scene" ? [mark(t, s.answers[id])] : [];
  });
  return { count: done.length, tally: tally(done) };
}
