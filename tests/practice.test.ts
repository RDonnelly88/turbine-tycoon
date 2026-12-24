import { expectHelp } from "./sums";
import { describe, expect, it } from "vitest";
import { OUTPUT, hedged } from "@/lib/book";
import { NEW_RUN, baggage, company, dayTally, isOpen, readRun, runTally, stepTally, tasksOn, type Run } from "@/lib/practice";
import { START, ending } from "@/lib/company";
import { NONE, allowed, best, profit } from "@/lib/dispatch";
import { SCENARIOS, advance, cover, dealProduct, newGame, path, PRODUCTS, type Game, type ScenarioKey } from "@/lib/floor";
import { close, marginal, mark, overall, share, type Answer } from "@/lib/marking";
import { POLICY } from "@/lib/policy";
import { STEPS } from "@/lib/steps";
import type { Option, Task } from "@/lib/tasks";
import { TERMS, term } from "@/lib/terms";

const DAYS = STEPS.flatMap((s) => s.days);
const RISK = STEPS.find((s) => s.key === "risk")!.days;
const all = DAYS.flatMap((d) => d.tasks);
const find = (id: string) => all.find((t) => t.id === id)!;
const setsOf = (t: Task): Option[][] => (t.kind === "choice" ? [t.options] : t.kind === "note" ? t.slots.map((s) => s.options) : []);
const worth = (o: Option) => Object.values(o.marks).reduce((a, b) => a + b, 0);

/** Every piece of text in a thing, however deep. */
const texts = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(texts) : []);

/** A game played well: hedged a bit at a time, or in and out again. */
function traded(scenario: ScenarioKey): Game {
  let g = newGame(scenario, 7);
  const [product] = PRODUCTS[scenario];
  if (scenario === "desk") g = dealProduct(dealProduct(g, path(g)[0].prices, product, 10), path(g)[0].prices, product, -10);
  while (!g.ended) {
    const behind = scenario === "wind" ? cover(g).total < 0.065 * g.step + 0.05 : scenario === "plant" && g.step < 6;
    g = advance(behind ? dealProduct(g, path(g)[g.step].prices, product, -SCENARIOS[scenario].sizes[1]) : g);
  }
  return g;
}

function perfect(t: Task): Answer {
  if (t.kind === "sum") return { tries: 1, given: t.answer };
  if (t.kind === "recon") return { causes: Object.fromEntries(t.deals.filter((d) => d.fault).map((d) => [d.id, d.fault!.cause])) };
  if (t.kind === "limits") return { statuses: Object.fromEntries(t.lines.map((l) => [l.id, l.status])) };
  if (t.kind === "stack") return { picks: [marginal(t)] };
  if (t.kind === "sort") return { said: Object.fromEntries(t.items.map((i) => [i.id, i.answer])) };
  if (t.kind === "ticket") return { said: Object.fromEntries(t.fields.map((f) => [f.name, f.answer])) };
  if (t.kind === "dispatch") return { on: best(t) };
  if (t.kind === "game") return { game: traded(t.scenario) };
  return { picks: setsOf(t).map((s) => s.reduce((b, o, i) => (worth(o) > worth(s[b]) ? i : b), 0)) };
}
const worst = (t: Task): Answer => (t.kind === "choice" || t.kind === "note" ? { picks: setsOf(t).map((s) => s.reduce((b, o, i) => (worth(o) < worth(s[b]) ? i : b), 0)) } : {});

function play(answer: (t: Task) => Answer): Run {
  let run: Run = { done: DAYS.map((d) => d.id), answers: {}, read: all.filter((t) => t.kind === "scene").map((t) => t.id) };
  for (const d of DAYS)
    // Twice, as a task can depend on one just answered
    for (let i = 0; i < 2; i++) for (const t of tasksOn(run, d)) if (t.kind !== "scene" && !(t.id in run.answers)) run = { ...run, answers: { ...run.answers, [t.id]: answer(t) } };
  return run;
}
const choose = (run: Run, id: string, flag: string): Run => ({ ...run, answers: { ...run.answers, [id]: { picks: [setsOf(find(id))[0].findIndex((o) => o.flag === flag)] } } });

describe("the six steps", () => {
  it("has six steps, each day with something to do and three things learned", () => {
    expect(STEPS.map((s) => s.days.length)).toEqual([3, 3, 4, 3, 10, 3]);
    for (const d of DAYS) {
      expect(d.tasks.length, d.title).toBeGreaterThanOrEqual(2);
      expect(d.learned).toHaveLength(3);
    }
    expect(new Set(DAYS.map((d) => d.id)).size).toBe(DAYS.length);
  });
  it("runs on weekdays, in order, on dates that exist", () => {
    let last = 0;
    for (const d of DAYS) {
      const at = Date.parse(`${d.date.split(" ").slice(1).join(" ")} ${/January|February/.test(d.date) ? 2027 : 2026} 12:00 UTC`);
      expect(new Date(at).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }), d.date).toBe(d.date.split(" ")[0]);
      expect(at).toBeGreaterThan(last);
      last = at;
    }
  });
  it("opens every step at once, and the days in a step one at a time", () => {
    for (const s of STEPS) {
      expect(isOpen(NEW_RUN, s, 0)).toBe(true);
      expect(isOpen(NEW_RUN, s, 1)).toBe(false);
      expect(isOpen({ ...NEW_RUN, done: [s.days[0].id] }, s, 1)).toBe(true);
    }
  });
  it("gives every task its own id", () => expect(new Set(all.map((t) => t.id)).size).toBe(all.length));
  it("links only to words in the glossary", () => {
    for (const s of texts([DAYS, POLICY, SCENARIOS, TERMS])) for (const [, id] of s.matchAll(/\[\[([^\]|]+)/g)) expect(term(id), `${id} in "${s.slice(0, 60)}"`).toBeDefined();
  });
  it("has one best answer to every choice", () => {
    for (const t of all)
      for (const s of setsOf(t)) {
        const scores = s.map(worth).sort((a, b) => b - a);
        expect(scores[0], t.id).toBeGreaterThan(scores[1]);
      }
  });
  it("doesn't give the best answer away by its length", () => {
    const longest = all.flatMap(setsOf).filter((s) => {
      const best = s.reduce((b, o) => (worth(o) > worth(b) ? o : b));
      return s.every((o) => o === best || o.text.length < best.text.length * 0.8);
    });
    expect(longest.length / all.flatMap(setsOf).length).toBeLessThan(0.2);
  });
  it("marks deals as wrong only when the two sides differ", () => {
    for (const t of all) if (t.kind === "recon") for (const d of t.deals) expect(JSON.stringify(d.system) !== JSON.stringify(d.paper), d.id).toBe(!!d.fault);
  });
  it("marks limits in line with the policy", () => {
    for (const t of all)
      if (t.kind === "limits")
        for (const l of t.lines) {
          if (l.limit.includes("%")) {
            const [low, high] = l.limit.replace("%", "").split("–").map(Number);
            expect(l.status, l.id).toBe(l.share * 100 >= low && l.share * 100 <= high ? "Within" : "Breach");
          } else expect(l.status, l.id).toBe(l.share > 1 ? "Breach" : l.share >= 0.8 ? "Early warning" : "Within");
        }
  });
  it("starts inside its own hedge bands", () => {
    for (const p of Object.keys(OUTPUT) as (keyof typeof OUTPUT)[]) {
      expect(hedged(p)).toBeGreaterThanOrEqual(OUTPUT[p].band[0]);
      expect(hedged(p)).toBeLessThanOrEqual(OUTPUT[p].band[1]);
    }
  });
});

describe("marking", () => {
  it("gives full marks for a perfect run, and none missing", () => {
    const run = play(perfect);
    for (const s of STEPS) expect(overall(stepTally(run, s)), s.title).toBe(1);
  });
  it("gives nothing for a run with nothing right", () => {
    expect(overall(runTally(play(worst)))).toBeLessThan(0.1);
  });
  it("asks about the breach differently if it was sat on", () => {
    const ids = (flag: string) => tasksOn(choose(NEW_RUN, "4-breach", flag), RISK[9]).map((t) => t.id);
    expect(ids("held")).toContain("10-when-bad");
    expect(ids("held")).not.toContain("10-when-good");
    expect(ids("reported")).toContain("10-when-good");
  });
  it("takes marks off for flagging good deals, but not below nothing", () => {
    const t = find("1-recon");
    expect(mark(t, { causes: { "K-4102": "Wrong volume", "K-4101": "Wrong price" } }).got.numbers).toBe(1);
    expect(mark(t, { causes: { "K-4101": "Wrong price" } }).got.numbers).toBe(0);
    expect(mark(t, { causes: { "K-4102": "Wrong price" } }).got.numbers).toBe(1);
  });
  it("gives two for a sum first time, one the second, and none for being shown", () => {
    const t = all.find((x) => x.kind === "sum")!;
    const answer = t.kind === "sum" ? t.answer : 0;
    expect([{ tries: 1, given: answer }, { tries: 2, given: answer }, { tries: 2 }].map((a) => mark(t, a).got.numbers)).toEqual([2, 1, 0]);
  });
  it("allows for rounding, not for being wrong", () => {
    expect(close(58, 58.006, 2)).toBe(true);
    expect(close(13, 12.5, 0)).toBe(true);
    expect(close(60, 58.006, 2)).toBe(false);
  });
  it("has nothing to say about a skill that hasn't been tested", () => expect(share(dayTally(NEW_RUN, DAYS[0]).people)).toBeNull());
});

describe("the gas plant", () => {
  const plans = all.filter((t) => t.kind === "dispatch");
  it("can't be run for four hours", () => {
    expect(allowed([false, true, false, false, false, false])).toBe(false);
    expect(allowed([true, true, false, false, true, true])).toBe(true);
    expect(allowed(NONE)).toBe(true);
  });
  it("runs through a poor block when that's cheaper than stopping, and leaves a morning that won't pay for the start", () => {
    expect(plans.map((t) => best(t))).toEqual([
      [false, false, true, true, true, true],
      [false, false, false, false, true, true],
    ]);
  });
  it("pays for each start", () => {
    const s = { prices: [100, 100, 100, 100, 100, 100], cost: 90, start: 1000, mw: 10 };
    expect(profit(s, [true, true, false, false, true, true])).toBe(4 * 400 - 2000);
    expect(profit(s, NONE)).toBe(0);
  });
});

describe("sorting and tickets", () => {
  it("keep links to the glossary out of anything that's shown as plain text", () => {
    const plain = STEPS.flatMap((s) => [s.title, s.tag, ...s.verdicts, ...s.days.flatMap((d) => [d.title, d.aim, ...d.learned, ...d.tasks.flatMap((t) => [t.title, ...setsOf(t).flat().map((o) => o.text), ...(t.kind === "sort" ? t.items.map((i) => i.text) : []), ...(t.kind === "ticket" ? t.chat.map((c) => c.says) : [])])])]);
    for (const text of plain) expect(text).not.toContain("[[");
  });
  it("only have answers that can be picked, and use every place", () => {
    for (const t of all) {
      if (t.kind === "sort") {
        for (const i of t.items) expect(t.buckets, i.text).toContain(i.answer);
        for (const b of t.buckets) expect(t.items.some((i) => i.answer === b), `${t.id}: ${b}`).toBe(true);
      }
      if (t.kind === "ticket") for (const f of t.fields) expect(f.options, f.name).toContain(f.answer);
    }
  });
});

describe("the company", () => {
  it("starts where it starts, for someone who's come straight there", () => {
    expect(company(NEW_RUN)).toEqual(START);
    expect(baggage(NEW_RUN)).toEqual([]);
  });
  it("comes through a perfect run with friends to spare", () => {
    const end = company(play(perfect));
    expect(end.cash).toBeGreaterThan(100);
    expect(end.trust).toBeGreaterThanOrEqual(80);
    expect(ending(end).title).toMatch(/noticed/);
  });
  it("runs out of money if nobody borrows in time", () => {
    const run = choose(choose(play(perfect), "b1-cash", "waited"), "o3-bank", "paid-fraud");
    expect(company(run).cash).toBeLessThan(15);
    expect(ending(company(run)).title).toMatch(/sold/);
  });
  it("can keep its cash and lose its friends", () => {
    const run = choose(play(worst), "b1-cash", "drew");
    expect(company(run).cash).toBeGreaterThan(15);
    expect(ending(company(run)).title).toMatch(/lights/);
  });
  it("remembers Halden", () => {
    const [, tuesday] = STEPS[5].days;
    const first = (flag: string) => tasksOn(choose(NEW_RUN, "o3-late", flag), tuesday)[0].id;
    expect(first("halden-told")).toBe("b2-told");
    expect(first("halden-quiet")).toBe("b2-quiet");
    expect(tasksOn(NEW_RUN, tuesday)[0].id).toBe("b2-quiet");
  });
  it("has no more margin calls once the hedges are gone", () => {
    const [, , wednesday] = STEPS[5].days;
    expect(tasksOn(choose(NEW_RUN, "b1-cash", "closed"), wednesday).map((t) => t.id)).not.toContain("b3-call");
    expect(tasksOn(NEW_RUN, wednesday).map((t) => t.id)).toContain("b3-call");
  });
  it("only remembers things that can happen", () => {
    const flags = new Set(["desk-clean", "desk-over", ...all.flatMap(setsOf).flat().flatMap((o) => o.flag ?? [])]);
    for (const f of ["stopped", "nursed", "published", "tipped", "checked-bank", "paid-fraud", "halden-told", "halden-quiet", "reported", "held", "drew", "closed"]) expect(flags).toContain(f);
  });
});

describe("a saved run", () => {
  it("is taken only if it has the right shape", () => {
    expect(readRun(NEW_RUN)).toEqual(NEW_RUN);
    for (const bad of [null, {}, { day: 1, answers: {}, read: [] }, { done: [], answers: null, read: [] }]) expect(readRun(bad)).toBeNull();
  });
});

describe("the glossary", () => {
  it("never gives a word away in its own meaning, as the drills ask for one from the other", () => {
    for (const t of TERMS) expect(t.is.toLowerCase(), t.name).not.toContain(t.name.toLowerCase().replace(/s$/, ""));
  });
  it("has no id twice, and says something for each", () => {
    expect(new Set(TERMS.map((t) => t.id)).size).toBe(TERMS.length);
    for (const t of TERMS) expect(t.is.length * t.why.length).toBeGreaterThan(0);
  });
});

describe("the sums", () => {
  it("have every constant and conversion ready to tap in", () => {
    for (const t of all) if (t.kind === "sum") expectHelp(t, t.id);
  });
});
