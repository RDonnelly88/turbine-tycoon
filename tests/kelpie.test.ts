import { describe, expect, it } from "vitest";
import { best as bestPlan } from "@/lib/dispatch";
import { IDEA_KEYS, blocked, buy, costOf, covered, deal, draw, endingOf, has, newKelpie, profitOf, readKelpie, value, type Buy, type Kelpie } from "@/lib/kelpie/company";
import { CRISIS } from "@/lib/kelpie/crisis";
import { GOALS } from "@/lib/kelpie/goals";
import { JOBS, job, scoreOf, settle, taskFor } from "@/lib/kelpie/jobs";
import { LESSONS, lessonAt, tipFor } from "@/lib/kelpie/lesson";
import { headOf } from "@/lib/kelpie/map";
import { nextDay } from "@/lib/kelpie/run";
import { DAYS, FREEZE, year } from "@/lib/kelpie/year";
import { marginal, type Answer } from "@/lib/marking";
import type { Option, Task } from "@/lib/tasks";
import { TERMS } from "@/lib/terms";
import { expectHelp } from "./sums";

const worth = (o: Option) => Object.values(o.marks).reduce((a, b) => a + b, 0);
const setsOf = (t: Task) => (t.kind === "choice" ? [t.options] : t.kind === "note" ? t.slots.map((s) => s.options) : []);
const pick = (t: Task, better: (a: number, b: number) => boolean): Answer => ({ picks: setsOf(t).map((set) => set.reduce((b, o, i) => (better(worth(o), worth(set[b])) ? i : b), 0)) });

function perfect(t: Task): Answer {
  switch (t.kind) {
    case "sum":
      return { tries: 1, given: t.answer };
    case "recon":
      return { causes: Object.fromEntries(t.deals.flatMap((d) => (d.fault ? [[d.id, d.fault.cause]] : []))) };
    case "limits":
      return { statuses: Object.fromEntries(t.lines.map((l) => [l.id, l.status])) };
    case "stack":
      return { picks: [marginal(t)] };
    case "sort":
      return { said: Object.fromEntries(t.items.map((i) => [i.id, i.answer])) };
    case "ticket":
      return { said: Object.fromEntries(t.fields.map((f) => [f.name, f.answer])) };
    case "dispatch":
      return { on: bestPlan(t) };
    default:
      return pick(t, (a, b) => a > b);
  }
}
const awful = (t: Task): Answer => (setsOf(t).length ? pick(t, (a, b) => a < b) : { tries: 2, given: 0, said: {}, causes: {}, statuses: {}, picks: [99], on: [false, false, false, false, false, false] });

type Robot = { buys: Buy[]; cover?: number; answer?: (t: Task) => Answer };
const PLAN: Buy[] = ["farm", "desk", "office", "homes", "farm", "homes", "risk", "plant", "battery", "board", "homes", "farm", "homes", "homes"];

/** Plays a whole year the same way every day. */
function play(seed: number, { buys, cover = 0, answer }: Robot, each?: (s: Kelpie) => void): Kelpie {
  let s = newKelpie(seed);
  const queue = [...buys];
  while (!s.over) {
    s = { ...s, notices: [] };
    if (answer) for (const l of s.live) s = settle(s, l.id, answer(taskFor(s, l.id)!));
    if (queue.length && !blocked(s, queue[0]) && s.cash - costOf(s, queue[0]) >= 2) s = buy(s, queue.shift()!);
    if (answer) for (const i of IDEA_KEYS) if (!blocked(s, i)) s = buy(s, i);
    if (cover && has(s, "desk") && s.day % 14 === 0 && s.day < FREEZE - 10 && covered(s) < cover * Math.min(1, s.day / 183) - 0.05) s = deal(s, 20);
    each?.(s);
    s = nextDay(s);
  }
  return s;
}
const SEEDS = [1, 2, 3, 4];
const well: Robot = { buys: PLAN, cover: 0.75, answer: perfect };

describe("a year at Kelpie", () => {
  it("is the same year for the same seed, and a different one for another", () => {
    expect(year(7)).toEqual(year(7));
    expect(year(7)[100].power).not.toBe(year(8)[100].power);
    expect(year(7).length).toBeGreaterThan(DAYS);
    for (const seed of SEEDS) {
      for (const d of year(seed)) for (const n of [d.wind, d.need, d.gas, d.carbon, d.power, d.winter]) expect(n).toBeGreaterThan(0);
      // The freeze: no wind, and dear power
      expect(year(seed)[FREEZE + 2].wind).toBeLessThan(0.16);
      const usual = year(seed).slice(0, FREEZE).reduce((n, d) => n + d.power, 0) / FREEZE;
      expect(Math.max(...year(seed).slice(FREEZE, FREEZE + 9).map((d) => d.power))).toBeGreaterThan(usual * 2.5);
    }
  });

  it("goes well for someone who builds, hedges and gets things right", () => {
    for (const seed of SEEDS) {
      const s = play(seed, well);
      expect(s.over, `seed ${seed}`).toBe("done");
      expect(value(s)).toBeGreaterThan(150);
      expect(s.trust).toBeGreaterThan(75);
      expect(s.goal).toBe(GOALS.length);
      expect(endingOf(s).title).toContain("people noticed");
    }
  });

  it("goes badly for someone who gets everything wrong, and is dull for someone who does nothing", () => {
    for (const seed of SEEDS) {
      expect(play(seed, { ...well, answer: awful }).over, `seed ${seed}`).not.toBe("done");
      const idle = play(seed, { buys: [] });
      expect(idle.over === "done" ? value(idle) : 0).toBeLessThan(80);
    }
  });

  it("keeps its books straight every day", () => {
    let s = newKelpie(3);
    play(3, well, (now) => {
      const months = [...now.months, now.month];
      const profit = months.reduce((n, m) => n + profitOf(m), 0);
      expect(now.profit).toBeCloseTo(profit, 6);
      expect(now.cash).toBeCloseTo(20 + months.reduce((n, m) => n + profitOf(m) + m.spent + m.margin, 0), 6);
      expect(now.trust).toBeGreaterThanOrEqual(0);
      expect(now.trust).toBeLessThanOrEqual(100);
      expect(now.live.length).toBeLessThanOrEqual(5);
      s = now;
    });
    // And it's all there after a trip through storage
    expect(readKelpie(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(readKelpie({ day: "soon" })).toBeNull();
    expect(readKelpie(null)).toBeNull();
  });
});

describe("the tutorial", () => {
  it("goes from the first step to a first sale and out the other end", () => {
    let s: Kelpie = { ...newKelpie(1), lesson: 0 };
    const steps: number[] = [];
    for (let at = lessonAt(s); at !== null; at = lessonAt(s)) {
      steps.push(at);
      const { spot, task } = LESSONS[at];
      if (!task) s = { ...s, lesson: at + 1 };
      else if (spot === "build") {
        expect(tipFor(s, "build")).toContain("trading desk");
        s = buy(s, "desk");
        expect(tipFor(s, "build")).toContain("Trade");
      } else {
        expect(tipFor(s, "trade")).toContain("20 MW");
        s = deal(s, 20);
        expect(tipFor(s, "trade")).toContain("Close this");
      }
    }
    expect(steps).toEqual(LESSONS.map((_, i) => i));
    expect(tipFor(s, "trade")).toBeUndefined();
  });
  it("never asks for what’s been done, or can’t be", () => {
    const stuck = (s: Kelpie) => LESSONS.filter((l, i) => l.task && lessonAt({ ...s, lesson: i }) === i).length;
    expect(stuck({ ...newKelpie(1), cash: 0.2 })).toBe(0);
    expect(stuck(deal(buy(newKelpie(1), "desk"), 20))).toBe(0);
    // Games from before there was one
    expect(lessonAt({ ...newKelpie(1), lesson: undefined })).toBeNull();
  });
});

describe("spending and dealing", () => {
  const start = newKelpie(5);
  it("won’t buy what can’t be afforded, or what needs something first", () => {
    expect(blocked({ ...start, cash: 1 }, "farm")).toBe("Not enough cash");
    expect(buy({ ...start, cash: 1 }, "farm").farms).toBe(1);
    expect(blocked(start, "forecast")).not.toBeNull();
    const two = buy(start, "farm");
    expect(two.farms).toBe(2);
    expect(two.cash).toBeCloseTo(start.cash - costOf(start, "farm"));
  });
  it("only deals once there’s a desk, and undoes a sale at the cost of the spread", () => {
    expect(deal(start, 20)).toBe(start);
    const desk = buy(start, "desk");
    const back = deal(deal(desk, 20), -20);
    expect(back.sold).toBe(0);
    expect(back.profit).toBeLessThan(desk.profit);
    expect(back.profit).toBeGreaterThan(desk.profit - 0.1);
  });
  it("draws the bank facility once", () => {
    const ready: Kelpie = { ...start, seats: ["board"], ideas: ["facility"] };
    const drawn = draw(ready);
    expect(drawn.cash - ready.cash).toBe(drawn.loan);
    expect(draw(drawn)).toBe(drawn);
  });
});

/** Every job, with the figures it had in a few different years. */
const seen = new Map<string, Task>();
const gather = (s: Kelpie, which: string) => {
  for (const id of Object.keys(s.answers)) seen.set(`${id}/${which}`, taskFor(s, id)!);
};
for (const seed of SEEDS)
  for (const cover of [0, 0.75])
    gather(play(seed, { ...well, cover }), `${seed}/${cover}`);
gather(play(1, { buys: ["homes", "homes"], answer: perfect }), "small");
for (const j of [...JOBS, ...CRISIS]) if (!j.facts) seen.set(j.id, j.task([]));

describe("the jobs", () => {
  it("all exist, once each, with someone to ask them and words that fit in a bubble", () => {
    const ids = [...JOBS, ...CRISIS].map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const j of [...JOBS, ...CRISIS]) {
      expect(job(j.id)).toBe(j);
      expect(j.label.length, j.label).toBeLessThanOrEqual(24);
      expect(headOf(j.who, []), j.id).toBeDefined();
    }
    // Every one turned up in at least one of those years, or is plain text
    for (const id of ids) expect([...seen.keys()].some((k) => k.split("/")[0] === id), id).toBe(true);
  });
  it("give full marks to the right answer", () => {
    for (const [id, t] of seen) expect(scoreOf(t, perfect(t)), id).toBe(1);
  });
  it("are properly written", () => {
    const glossary = new Set(TERMS.map((t) => t.id));
    for (const [id, t] of seen) {
      const text = JSON.stringify(t);
      expect(text, id).not.toMatch(/NaN|undefined|Infinity/);
      const spoken = [t.title, ...t.body, ...setsOf(t).flat().flatMap((o) => [o.text, o.reply])];
      for (const line of spoken) expect(line, id).not.toMatch(/['"]/);
      for (const plain of [t.title, ...setsOf(t).flat().map((o) => o.text)]) expect(plain, id).not.toContain("[[");
      for (const [, word] of text.matchAll(/\[\[([a-z0-9]+)[|\]]/g)) expect(glossary, `${id}: ${word}`).toContain(word);
      for (const set of setsOf(t)) {
        const top = Math.max(...set.map(worth));
        expect(set.filter((o) => worth(o) === top), id).toHaveLength(1);
      }
      if (t.kind === "sum") {
        expect(Math.abs(t.answer), id).toBeGreaterThan(0);
        expectHelp(t, id);
      }
    }
  });
});
