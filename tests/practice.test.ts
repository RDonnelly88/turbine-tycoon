import { describe, expect, it } from "vitest";

import { gapAt, plans, range, takes, total, usedUp } from "@/lib/balance";
import { OUTPUT, hedged } from "@/lib/book";
import { START, ending } from "@/lib/company";
import { NONE, allowed, best, profit } from "@/lib/dispatch";
import {
  SCENARIOS,
  advance,
  cover,
  dealProduct,
  newGame,
  path,
  PRODUCTS,
  type Game,
  type ScenarioKey,
} from "@/lib/floor";
import { close, marginal, mark, overall, share, type Answer } from "@/lib/marking";
import { POLICY } from "@/lib/policy";
import {
  NEW_RUN,
  baggage,
  company,
  dayTally,
  isOpen,
  readRun,
  runTally,
  stepTally,
  tasksOn,
  type Run,
} from "@/lib/practice";
import { STEPS } from "@/lib/steps";
import type { Option, Task } from "@/lib/tasks";
import { TERMS, term } from "@/lib/terms";

import { expectHelp } from "./sums";

const DAYS = STEPS.flatMap((s) => s.days);
const RISK = STEPS.find((s) => s.key === "risk")!.days;
const all = DAYS.flatMap((d) => d.tasks);
const find = (id: string) => all.find((t) => t.id === id)!;
const setsOf = (t: Task): Option[][] =>
  t.kind === "choice" ? [t.options] : t.kind === "note" ? t.slots.map((s) => s.options) : [];
const worth = (o: Option) => Object.values(o.marks).reduce((a, b) => a + b, 0);

/** Every piece of text in a thing, however deep. */
const texts = (x: unknown): string[] =>
  typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(texts) : [];

/** A game played well: hedged a bit at a time, or in and out again. */
function traded(scenario: ScenarioKey): Game {
  let g = newGame(scenario, 7);
  const [product] = PRODUCTS[scenario];
  if (scenario === "desk") {
    g = dealProduct(
      dealProduct(g, path(g)[0].prices, product, 10),
      path(g)[0].prices,
      product,
      -10,
    );
  }
  while (!g.ended) {
    const behind =
      scenario === "wind"
        ? cover(g).total < 0.065 * g.step + 0.05
        : scenario === "plant" && g.step < 6;
    g = advance(
      behind ? dealProduct(g, path(g)[g.step].prices, product, -SCENARIOS[scenario].sizes[1]) : g,
    );
  }
  return g;
}

function perfect(t: Task): Answer {
  if (t.kind === "sum") return { tries: 1, given: t.answer };
  if (t.kind === "recon") {
    return {
      causes: Object.fromEntries(t.deals.filter((d) => d.fault).map((d) => [d.id, d.fault!.cause])),
    };
  }
  if (t.kind === "limits") {
    return { statuses: Object.fromEntries(t.lines.map((l) => [l.id, l.status])) };
  }
  if (t.kind === "stack") return { picks: [marginal(t)] };
  if (t.kind === "sort") return { said: Object.fromEntries(t.items.map((i) => [i.id, i.answer])) };
  if (t.kind === "ticket") {
    return { said: Object.fromEntries(t.fields.map((f) => [f.name, f.answer])) };
  }
  if (t.kind === "dispatch") return { on: best(t) };
  if (t.kind === "split") return { picks: t.parts.map((p) => p.share) };
  if (t.kind === "balance") return { picks: range(t.moments).best };
  if (t.kind === "game") return { game: traded(t.scenario) };
  return {
    picks: setsOf(t).map((s) => s.reduce((b, o, i) => (worth(o) > worth(s[b]) ? i : b), 0)),
  };
}
const worst = (t: Task): Answer =>
  t.kind === "choice" || t.kind === "note"
    ? { picks: setsOf(t).map((s) => s.reduce((b, o, i) => (worth(o) < worth(s[b]) ? i : b), 0)) }
    : {};

function play(answer: (t: Task) => Answer): Run {
  let run: Run = {
    done: DAYS.map((d) => d.id),
    answers: {},
    read: all.filter((t) => t.kind === "scene").map((t) => t.id),
  };
  for (const d of DAYS) {
    // Twice, as a task can depend on one just answered
    for (let i = 0; i < 2; i++) {
      for (const t of tasksOn(run, d)) {
        if (t.kind !== "scene" && !(t.id in run.answers)) {
          run = { ...run, answers: { ...run.answers, [t.id]: answer(t) } };
        }
      }
    }
  }
  return run;
}
const choose = (run: Run, id: string, flag: string): Run => ({
  ...run,
  answers: {
    ...run.answers,
    [id]: { picks: [setsOf(find(id))[0].findIndex((o) => o.flag === flag)] },
  },
});

describe("the steps", () => {
  it("has five questions and six seats, each day with something to do and three things learned", () => {
    expect(STEPS.map((s) => s.days.length)).toEqual([5, 3, 3, 4, 3, 10, 3]);
    for (const d of DAYS) {
      expect(d.tasks.length, d.title).toBeGreaterThanOrEqual(2);
      expect(d.learned).toHaveLength(3);
    }
    expect(new Set(DAYS.map((d) => d.id)).size).toBe(DAYS.length);
  });
  it("runs on weekdays, in order, on dates that exist", () => {
    let last = 0;
    for (const d of STEPS.filter((s) => !s.asks).flatMap((s) => s.days)) {
      const at = Date.parse(
        `${d.date.split(" ").slice(1).join(" ")} ${/January|February/.test(d.date) ? 2027 : 2026} 12:00 UTC`,
      );
      expect(
        new Date(at).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }),
        d.date,
      ).toBe(d.date.split(" ")[0]);
      expect(at).toBeGreaterThan(last);
      last = at;
    }
  });
  it("opens every step at once, the questions in any order, and the days in a job one at a time", () => {
    for (const s of STEPS) {
      expect(isOpen(NEW_RUN, s, 0)).toBe(true);
      expect(isOpen(NEW_RUN, s, 1)).toBe(!!s.asks);
      expect(isOpen({ ...NEW_RUN, done: [s.days[0].id] }, s, 1)).toBe(true);
    }
  });
  it("gives every task its own id", () =>
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length));
  it("links only to words in the glossary", () => {
    for (const s of texts([DAYS, POLICY, SCENARIOS, TERMS])) {
      for (const [, id] of s.matchAll(/\[\[([^\]|]+)/g)) {
        expect(term(id), `${id} in "${s.slice(0, 60)}"`).toBeDefined();
      }
    }
  });
  it("has one best answer to every choice", () => {
    for (const t of all) {
      for (const s of setsOf(t)) {
        const scores = s.map(worth).toSorted((a, b) => b - a);
        expect(scores[0], t.id).toBeGreaterThan(scores[1]);
      }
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
    for (const t of all) {
      if (t.kind === "recon") {
        for (const d of t.deals) {
          expect(JSON.stringify(d.system) !== JSON.stringify(d.paper), d.id).toBe(!!d.fault);
        }
      }
    }
  });
  it("marks limits in line with the policy", () => {
    for (const t of all) {
      if (t.kind === "limits") {
        for (const l of t.lines) {
          if (l.limit.includes("%")) {
            const [low, high] = l.limit.replace("%", "").split("–").map(Number);
            expect(l.status, l.id).toBe(
              l.share * 100 >= low && l.share * 100 <= high ? "Within" : "Breach",
            );
          } else {
            expect(l.status, l.id).toBe(
              l.share > 1 ? "Breach" : l.share >= 0.8 ? "Early warning" : "Within",
            );
          }
        }
      }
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
    const ids = (flag: string) =>
      tasksOn(choose(NEW_RUN, "4-breach", flag), RISK[9]).map((t) => t.id);
    expect(ids("held")).toContain("10-when-bad");
    expect(ids("held")).not.toContain("10-when-good");
    expect(ids("reported")).toContain("10-when-good");
  });
  it("takes marks off for flagging good deals, but not below nothing", () => {
    const t = find("1-recon");
    expect(
      mark(t, { causes: { "K-4102": "Wrong volume", "K-4101": "Wrong price" } }).got.numbers,
    ).toBe(1);
    expect(mark(t, { causes: { "K-4101": "Wrong price" } }).got.numbers).toBe(0);
    expect(mark(t, { causes: { "K-4102": "Wrong price" } }).got.numbers).toBe(1);
  });
  it("gives two for a sum first time, one the second, and none for being shown", () => {
    const t = all.find((x) => x.kind === "sum")!;
    const answer = t.kind === "sum" ? t.answer : 0;
    expect(
      [{ tries: 1, given: answer }, { tries: 2, given: answer }, { tries: 2 }].map(
        (a) => mark(t, a).got.numbers,
      ),
    ).toEqual([2, 1, 0]);
  });
  it("allows for rounding, not for being wrong", () => {
    expect(close(58, 58.006, 2)).toBe(true);
    expect(close(13, 12.5, 0)).toBe(true);
    expect(close(60, 58.006, 2)).toBe(false);
  });
  it("has nothing to say about a skill that hasn't been tested", () =>
    expect(share(dayTally(NEW_RUN, DAYS[0]).people)).toBeNull());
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

describe("sharing out the bill", () => {
  const t = all.find((x) => x.kind === "split")!;
  if (t.kind !== "split") throw new Error("not a split");
  it("adds up to £100", () => expect(t.parts.reduce((n, p) => n + p.share, 0)).toBe(100));
  it("takes a mark for each £10 in the wrong place", () => {
    const [first, second, ...rest] = t.parts.map((p) => p.share);
    expect(
      [0, 10, 11, 19, 25].map(
        (n) => mark(t, { picks: [first - n, second + n, ...rest] }).got.numbers,
      ),
    ).toEqual([4, 4, 3, 3, 2]);
    expect(mark(t, { picks: [0, 0, 0, 0, 100, 0] }).got.numbers).toBe(0);
  });
});

describe("balancing the grid", () => {
  const tasks = all.flatMap((t) => (t.kind === "balance" ? [t] : []));
  it("can always be finished, whatever’s been used already", () => {
    const stuck = (t: (typeof tasks)[number], so: number[]): boolean =>
      !plans(t.moments, so).length ||
      (so.length < t.moments.length &&
        plans(t.moments, so).some(
          (p) => p.length > so.length + 1 && stuck(t, p.slice(0, so.length + 1)),
        ));
    for (const t of tasks) expect(stuck(t, []), t.id).toBe(false);
    // Even after taking the battery and the water in the first hour
    const evening = tasks.find((t) => t.moments.length > 1)!;
    expect(
      plans(evening.moments.slice(0, 1)).every(
        ([first]) => plans(evening.moments, [first]).length > 0,
      ),
    ).toBe(true);
  });
  it("leaves every place level, and never uses the same water twice", () => {
    for (const t of tasks) {
      const { best: cheap } = range(t.moments);
      t.moments.forEach((m, i) =>
        m.need.forEach((n) => expect(gapAt(m, cheap[i], n.where)).toBe(0)),
      );
      const stored = t.moments.flatMap((m, i) =>
        m.offers.filter((o, j) => o.once && takes(cheap[i], j)).map((o) => o.name),
      );
      expect(new Set(stored).size).toBe(stored.length);
    }
  });
  it("has one cheapest way through, and it isn’t to use the water as soon as it’s the cheapest", () => {
    for (const t of tasks) {
      const costs = plans(t.moments)
        .map((p) => total(t.moments, p))
        .toSorted((a, b) => a - b);
      expect(costs[1], t.id).toBeGreaterThan(costs[0]);
    }
    const evening = tasks.find((t) => t.moments.length > 1)!;
    const cheap = range(evening.moments).best;
    expect(usedUp(evening.moments, cheap.slice(0, 1)).size).toBe(0);
    expect(usedUp(evening.moments, cheap)).toContain("Pumped hydro");
    expect(mark(evening, { picks: range(evening.moments).worst }).got.numbers).toBe(0);
  });
  it("spends most of what a full wire costs on the far side", () => {
    const wire = tasks.find((t) => t.map)!;
    const [m] = wire.moments;
    const [cheap] = range(wire.moments).best;
    const spent = (where: string) =>
      m.offers.reduce(
        (n, o, i) => n + (takes(cheap, i) && o.where === where ? Math.abs(o.mw) * o.cost : 0),
        0,
      );
    const [top, bottom] = [spent(wire.map!.top.name), spent(wire.map!.bottom.name)];
    expect(bottom / (top + bottom)).toBeGreaterThan(0.7);
    expect(bottom / (top + bottom)).toBeLessThan(0.85);
    expect(wire.map!.top.makes - wire.map!.top.uses).toBe(
      wire.map!.bottom.uses - wire.map!.bottom.makes,
    );
  });
});

describe("sorting and tickets", () => {
  it("keep links to the glossary out of anything that's shown as plain text", () => {
    const plain = STEPS.flatMap((s) => [
      s.title,
      s.tag,
      ...s.verdicts,
      ...s.days.flatMap((d) => [
        d.title,
        d.aim,
        ...d.learned,
        ...d.tasks.flatMap((t) => [
          t.title,
          ...setsOf(t)
            .flat()
            .map((o) => o.text),
          ...(t.kind === "sort" ? t.items.map((i) => i.text) : []),
          ...(t.kind === "ticket" ? t.chat.map((c) => c.says) : []),
        ]),
      ]),
    ]);
    for (const text of plain) expect(text).not.toContain("[[");
  });
  it("only have answers that can be picked, and use every place", () => {
    for (const t of all) {
      if (t.kind === "sort") {
        for (const i of t.items) expect(t.buckets, i.text).toContain(i.answer);
        for (const b of t.buckets) {
          expect(
            t.items.some((i) => i.answer === b),
            `${t.id}: ${b}`,
          ).toBe(true);
        }
      }
      if (t.kind === "ticket") {
        for (const f of t.fields) expect(f.options, f.name).toContain(f.answer);
      }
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
  it("remembers Airdrie-Owe-Nians", () => {
    const [, tuesday] = STEPS.find((s) => s.key === "board")!.days;
    const first = (flag: string) => tasksOn(choose(NEW_RUN, "o3-late", flag), tuesday)[0].id;
    expect(first("halden-told")).toBe("b2-told");
    expect(first("halden-quiet")).toBe("b2-quiet");
    expect(tasksOn(NEW_RUN, tuesday)[0].id).toBe("b2-quiet");
  });
  it("has no more margin calls once the hedges are gone", () => {
    const [, , wednesday] = STEPS.find((s) => s.key === "board")!.days;
    expect(tasksOn(choose(NEW_RUN, "b1-cash", "closed"), wednesday).map((t) => t.id)).not.toContain(
      "b3-call",
    );
    expect(tasksOn(NEW_RUN, wednesday).map((t) => t.id)).toContain("b3-call");
  });
  it("only remembers things that can happen", () => {
    const flags = new Set([
      "desk-clean",
      "desk-over",
      ...all
        .flatMap(setsOf)
        .flat()
        .flatMap((o) => o.flag ?? []),
    ]);
    for (const f of [
      "stopped",
      "nursed",
      "published",
      "tipped",
      "checked-bank",
      "paid-fraud",
      "halden-told",
      "halden-quiet",
      "reported",
      "held",
      "drew",
      "closed",
    ]) {
      expect(flags).toContain(f);
    }
  });
});

describe("a saved run", () => {
  it("is taken only if it has the right shape", () => {
    expect(readRun(NEW_RUN)).toEqual(NEW_RUN);
    for (const bad of [
      null,
      {},
      { day: 1, answers: {}, read: [] },
      { done: [], answers: null, read: [] },
    ]) {
      expect(readRun(bad)).toBeNull();
    }
  });
});

describe("the glossary", () => {
  it("never gives a word away in its own meaning, as the drills ask for one from the other", () => {
    for (const t of TERMS) {
      expect(t.is.toLowerCase(), t.name).not.toContain(t.name.toLowerCase().replace(/s$/, ""));
    }
  });
  it("isn’t mostly about risk", () => {
    const share = (...cats: string[]) =>
      TERMS.filter((t) => cats.includes(t.cat)).length / TERMS.length;
    expect(share("risk", "finance")).toBeLessThan(0.3);
    expect(share("basics", "wind", "plant", "grid", "home")).toBeGreaterThan(0.45);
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
