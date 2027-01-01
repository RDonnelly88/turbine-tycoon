import { describe, expect, it } from "vitest";

import { best as bestPlan } from "@/lib/dispatch";
import { AWARDS, awardsOf } from "@/lib/kingsley/awards";
import { linkTo, readChallenge, weekSeed } from "@/lib/kingsley/challenge";
import { TANNOY, THOUGHTS, folk, thoughtOf } from "@/lib/kingsley/chatter";
import {
  FACILITY,
  MAX_FARMS,
  MEASURE_KEYS,
  OPTION,
  PLANT_MW,
  RATION,
  VAR_LIMIT,
  canRepay,
  gasOn,
  getReady,
  homesMw,
  offered,
  priceOf,
  repay,
  spareOn,
  stillDay,
  windMw,
  fixedAhead,
  windAhead,
  windToday,
  moragLooks,
  open,
  putRight,
  ruthLooks,
  varNow,
  wellCovered,
  changeOf,
  cushion,
  dealsCash,
  swing,
  tick,
  IDEA_KEYS,
  blocked,
  buy,
  costOf,
  covered,
  deal,
  draw,
  endingOf,
  good,
  has,
  lenders,
  needsBoard,
  newKingsley,
  profitOf,
  readKingsley,
  value,
  type Buy,
  type Kingsley,
} from "@/lib/kingsley/company";
import { readiness, reckon } from "@/lib/kingsley/freeze";
import { goalsOf } from "@/lib/kingsley/goals";
import { INTROS, isMet } from "@/lib/kingsley/intros";
import { DATED, JOBS, job, scoreOf, settle, taskFor } from "@/lib/kingsley/jobs";
import { LESSONS, lessonAt, tipFor } from "@/lib/kingsley/lesson";
import { headOf } from "@/lib/kingsley/map";
import { rivalWorth } from "@/lib/kingsley/rival";
import { nextDay } from "@/lib/kingsley/run";
import { SILLY, sillyOnes } from "@/lib/kingsley/silly";
import { STARTS, START_KEYS, startOf, type StartKey } from "@/lib/kingsley/starts";
import { DAYS, FREEZE, THAW, freezeOf, hoursLeft, year } from "@/lib/kingsley/year";
import { marginal, type Answer } from "@/lib/marking";
import type { Option, Task } from "@/lib/tasks";
import { TERMS } from "@/lib/terms";
import { CFD } from "@/lib/today";

import { expectHelp } from "./sums";

const worth = (o: Option) => Object.values(o.marks).reduce((a, b) => a + b, 0);
const setsOf = (t: Task) =>
  t.kind === "choice" ? [t.options] : t.kind === "note" ? t.slots.map((s) => s.options) : [];
const pick = (t: Task, better: (a: number, b: number) => boolean): Answer => ({
  picks: setsOf(t).map((set) =>
    set.reduce((b, o, i) => (better(worth(o), worth(set[b])) ? i : b), 0),
  ),
});

function perfect(t: Task): Answer {
  switch (t.kind) {
    case "sum":
      return { tries: 1, given: t.answer };
    case "recon":
      return {
        causes: Object.fromEntries(
          t.deals.flatMap((d) => (d.fault ? [[d.id, d.fault.cause]] : [])),
        ),
      };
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
const awful = (t: Task): Answer =>
  setsOf(t).length
    ? pick(t, (a, b) => a < b)
    : {
        tries: 2,
        given: 0,
        said: {},
        causes: {},
        statuses: {},
        picks: [99],
        on: [false, false, false, false, false, false],
      };

type Robot = {
  buys: Buy[];
  cover?: number;
  /** Sells this much of the winter from the first day, and keeps what the game says to in the bank */ early?: number;
  /** Gets ready for a freeze whenever it’s asked, if there’s the money */ readies?: boolean;
  answer?: (t: Task) => Answer;
  start?: StartKey;
};
const PLAN: Buy[] = [
  "farm",
  "desk",
  "office",
  "homes",
  "farm",
  "homes",
  "risk",
  "plant",
  "battery",
  "board",
  "homes",
  "farm",
  "homes",
  "homes",
];

/** What a sensible player would build from each start. */
const PLANS: Record<StartKey, Buy[]> = {
  wind: PLAN,
  winter: ["farm", "battery"],
  breezy: [
    "desk",
    "office",
    "battery",
    "homes",
    "homes",
    "risk",
    "board",
    "homes",
    "farm",
    "homes",
  ],
  green: [
    "farm",
    "desk",
    "office",
    "homes",
    "farm",
    "homes",
    "risk",
    "battery",
    "board",
    "homes",
    "farm",
  ],
  homes: ["farm", "office", "farm", "risk", "battery", "board", "farm", "plant", "farm"],
};
/** Whether a site's coming up for sale, and a careful player would be keeping some money by for it. */
const saving = (s: Kingsley) =>
  ["r-hill", "r-hill-two"].some(
    (id) =>
      `${id}-soon` in s.answers &&
      !(id in s.answers) &&
      s.day <= DATED.find((d) => d.id === id)!.day,
  );

/** Plays a whole year the same way every day. */
function play(
  seed: number,
  { buys, cover = 0, early = 0, readies, answer, start }: Robot,
  each?: (s: Kingsley) => void,
): Kingsley {
  let s = newKingsley(seed, start);
  const queue = [...buys];
  while (!s.over) {
    const [first] = readies && s.notices.includes("plan") ? offered(s) : [];
    if (first && s.cash > priceOf(s, first) + 2) s = getReady(s, first);
    s = { ...s, notices: [] };
    if (answer) for (const l of s.live) s = settle(s, l.id, answer(taskFor(s, l.id)!));
    // There may be no site left, if they’ve been winning them
    if (queue[0] === "farm" && s.farms >= MAX_FARMS) queue.shift();
    // The last one needs the board, so that comes first
    if (queue[0] === "farm" && needsBoard(s) && queue.includes("board")) {
      queue.unshift(...queue.splice(queue.indexOf("board"), 1));
    }
    if (
      queue.length &&
      !saving(s) &&
      !blocked(s, queue[0]) &&
      s.cash - costOf(s, queue[0]) >= (early ? Math.max(2, cushion(s)) : 2)
    ) {
      s = buy(s, queue.shift()!);
    }
    if (answer) {
      for (const i of IDEA_KEYS) if (!blocked(s, i) && s.cash - costOf(s, i) >= 2) s = buy(s, i);
    }
    if (
      cover &&
      has(s, "desk") &&
      s.day % 14 === 0 &&
      s.day < FREEZE - 10 &&
      covered(s) < cover * Math.min(1, s.day / 183) - 0.05
    ) {
      s = deal(s, 20);
    }
    if (early && has(s, "desk") && s.day % 7 === 0 && s.day < FREEZE - 10 && covered(s) < early) {
      s = deal(s, 20);
    }
    if (early && s.day < FREEZE - 4) while (covered(s) > 1 && s.sold > 0) s = deal(s, -10);
    each?.(s);
    s = nextDay(s);
  }
  return s;
}
const SEEDS = [1, 2, 3, 4];
const MANY_FREEZES = [5, 6, 7];
const well: Robot = { buys: PLAN, cover: 0.75, answer: perfect };

describe("a year at Kingsley", () => {
  it("is the same year for the same seed, and a different one for another", () => {
    expect(year(7)).toEqual(year(7));
    expect(year(7)[100].power).not.toBe(year(8)[100].power);
    expect(year(7).length).toBeGreaterThan(DAYS);
    for (const seed of SEEDS) {
      for (const d of year(seed)) {
        for (const n of [d.wind, d.need, d.gas, d.carbon, d.power, d.winter]) {
          expect(n).toBeGreaterThan(0);
        }
      }
      // The freeze: no wind, and dear power
      expect(year(seed)[FREEZE + 2].wind).toBeLessThan(0.16);
      const usual =
        year(seed)
          .slice(0, FREEZE)
          .reduce((n, d) => n + d.power, 0) / FREEZE;
      expect(
        Math.max(
          ...year(seed)
            .slice(FREEZE, FREEZE + 9)
            .map((d) => d.power),
        ),
      ).toBeGreaterThan(usual * 2.5);
    }
  });

  it("goes well for someone who builds, hedges and gets things right", () => {
    for (const seed of SEEDS) {
      const s = play(seed, well);
      expect(s.over, `seed ${seed}`).toBe("done");
      expect(value(s)).toBeGreaterThan(startOf(s).best);
      expect(s.trust).toBeGreaterThan(75);
      // All but the last few, which are for people with money to spare
      expect(s.goal).toBeGreaterThanOrEqual(goalsOf(s).length - 3);
      expect(endingOf(s).title).toMatch(/people noticed|singing/);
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
    let s = newKingsley(3);
    play(3, well, (now) => {
      const months = [...now.months, now.month];
      const profit = months.reduce((n, m) => n + profitOf(m), 0);
      expect(now.profit).toBeCloseTo(profit, 6);
      expect(now.cash).toBeCloseTo(20 + months.reduce((n, m) => n + changeOf(m), 0), 6);
      expect(now.trust).toBeGreaterThanOrEqual(0);
      expect(now.trust).toBeLessThanOrEqual(100);
      expect(now.live.length).toBeLessThanOrEqual(5);
      s = now;
    });
    // And it's all there after a trip through storage
    expect(readKingsley(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(readKingsley({ day: "soon" })).toBeNull();
    expect(readKingsley(null)).toBeNull();
  });
});

describe("the balance", () => {
  const MANY = Array.from({ length: 24 }, (_, i) => i + 40);
  const middle = (all: number[]) => all.toSorted((a, b) => a - b)[Math.floor(all.length / 2)];
  const noGas = PLAN.filter((b) => b !== "plant");
  const ends = (how: Robot) => MANY.map((seed) => play(seed, how));
  const worthOf = (how: Robot) => middle(ends(how).map((s) => (s.over === "done" ? value(s) : 0)));
  it("doesn’t make anyone buy the gas plant to do well", () => {
    const without = ends({ ...well, buys: noGas });
    expect(without.filter((s) => value(s) >= startOf(s).best).length).toBeGreaterThan(
      MANY.length * 0.75,
    );
    expect(without.filter((s) => value(s) > rivalWorth(s)).length).toBeGreaterThan(
      MANY.length * 0.6,
    );
    expect(worthOf({ ...well, buys: noGas })).toBeGreaterThan(worthOf(well) * 0.85);
  });
  it("lets someone sell the whole winter early, if they keep back what they’re told to", () => {
    for (const s of ends({ buys: PLAN, early: 1, answer: perfect })) expect(s.over).toBe("done");
  });
  it("makes it worth covering the winter, most of all when the price falls", () => {
    const wind: Buy[] = ["farm", "farm", "farm", "desk", "office", "risk", "board"];
    const gained = MANY.map((seed) => {
      const y = year(seed);
      const [yes, no] = [0.75, 0].map((cover) =>
        value(play(seed, { buys: wind, cover, answer: perfect })),
      );
      return { by: yes - no, fell: y[230].winter < y[60].winter - 15 };
    });
    const fell = gained.filter((g) => g.fell).map((g) => g.by);
    expect(fell.length).toBeGreaterThan(4);
    expect(middle(gained.map((g) => g.by))).toBeGreaterThan(0);
    expect(middle(fell)).toBeGreaterThan(5);
  });
  it("puts the best ending within reach of every start, and not of someone who’s careless", () => {
    for (const start of START_KEYS) {
      const good = MANY.map((seed) => play(seed, { ...well, start, buys: PLANS[start] }));
      expect(
        good.filter((s) => /noticed|singing/.test(endingOf(s).title)).length,
        start,
      ).toBeGreaterThan(MANY.length / 2);
      const idle = MANY.map((seed) => play(seed, { start, buys: [] }));
      expect(
        idle.filter((s) => /noticed|singing/.test(endingOf(s).title)),
        start,
      ).toEqual([]);
    }
  });
});

describe("the freeze", () => {
  const MANY = Array.from({ length: 24 }, (_, i) => i + 40);
  const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;
  const noGas = PLAN.filter((b) => b !== "plant");
  const ends = (how: Partial<Robot>) => MANY.map((seed) => play(seed, { ...well, ...how }));
  const cost = (all: Kingsley[]) => mean(all.flatMap((s) => reckon(s)?.total ?? []));
  /** The day before it starts, with one thing ready for it, and then the day it's over */
  const through = (seed: number, how: Partial<Robot>, set: (s: Kingsley) => Partial<Kingsley>) => {
    let s: Kingsley | null = null;
    play(seed, { ...well, ...how }, (now) => {
      if (now.day === FREEZE - 1) s = { ...now, ...set(now) };
    });
    while (s!.day < THAW && !s!.over) s = tick({ ...s!, notices: [] });
    return s!;
  };

  it("doesn’t come the same way every year", () => {
    expect(new Set(MANY.map(freezeOf)).size).toBe(3);
    const powers = (seed: number, from: number, to: number) =>
      mean(
        year(seed)
          .slice(FREEZE + from, FREEZE + to)
          .map((d) => d.power),
      );
    const of = (kind: string) =>
      Array.from({ length: 200 }, (_, i) => i).filter((seed) => freezeOf(seed) === kind);
    // One lets go, one never does, and one comes back
    expect(mean(of("sharp").map((x) => powers(x, 1, 5) - powers(x, 8, 11)))).toBeGreaterThan(100);
    expect(Math.abs(mean(of("grey").map((x) => powers(x, 1, 5) - powers(x, 8, 11))))).toBeLessThan(
      25,
    );
    expect(mean(of("twice").map((x) => powers(x, 8, 11) - powers(x, 4, 6)))).toBeGreaterThan(80);
  });

  it("hurts more the more you’ve promised, and less if there’s something to stand in for the wind", () => {
    const [none, most, all, over] = [0, 0.75, 1, 1.35].map((cover) => cost(ends({ cover })));
    expect(none).toBeGreaterThan(most);
    expect(most).toBeGreaterThan(all + 1);
    expect(all).toBeGreaterThan(over + 1);
    expect(cost(ends({ cover: 1, buys: noGas }))).toBeLessThan(all - 3);
    // Owning a gas plant is a help, and no more than that
    expect(most).toBeLessThan(2);
    expect(most).toBeGreaterThan(-6);
    // And not selling anything isn't the answer, as it costs more the rest of the year
    expect(mean(ends({ cover: 0 }).map(value))).toBeLessThan(
      mean(ends({ cover: 0.75 }).map(value)) - 5,
    );
    expect(mean(ends({ cover: 1.35 }).map((s) => (s.over === "done" ? value(s) : 0)))).toBeLessThan(
      mean(ends({ cover: 0.75 }).map(value)) - 5,
    );
  });

  it("goes better for getting ready, whichever way it’s done", () => {
    const without = MANY.map((seed) =>
      through(seed, { cover: 1 }, () => ({ plant: true, battery: true, ready: [] })),
    );
    const lent = (s: Kingsley) =>
      Math.min(
        ...s.cold!.map((_, i) => s.cold!.slice(0, i + 1).reduce((n, d) => n + d.exchange, 0)),
      );
    for (const m of MEASURE_KEYS) {
      const ready = MANY.map((seed) =>
        through(seed, { cover: 1 }, () => ({ plant: true, battery: true, ready: [m] })),
      );
      if (m === "letter") {
        // It's worth nothing but time, and that's what it's for
        expect(mean(ready.map(lent)), m).toBeGreaterThan(mean(without.map(lent)) * 0.6);
        for (const s of ready) expect(s.promised ?? 0, m).toBe(0);
      } else expect(cost(ready), m).toBeGreaterThan(cost(without) + 0.3);
    }
  });

  it("can end in every way there is, and each for a reason", () => {
    const seen = new Set<string>();
    const styles: Partial<Robot>[] = [
      { readies: true },
      { cover: 1 },
      { cover: 1, buys: noGas },
      { cover: 1.6, buys: noGas },
    ];
    for (const how of styles) {
      for (const s of ends(how)) if (s.cold?.length) seen.add(reckon(s)!.verdict.key);
    }
    expect([...seen].toSorted()).toEqual(["ahead", "cost", "hurt", "level"]);
    expect(cost(ends({ readies: true }))).toBeGreaterThan(cost(ends({})) + 2);
    // Being caught with too much promised, no bank and no cushion is how you'd go under
    const bust = MANY.map((seed) =>
      through(seed, { cover: 1.35, buys: noGas }, (s) => ({
        cash: 6,
        loan: 0,
        ideas: [],
        flags: [...s.flags, "rescued"],
      })),
    );
    const same = MANY.map((seed) =>
      through(seed, { cover: 1.35, buys: noGas }, (s) => ({
        cash: 60,
        loan: 0,
        ideas: [],
        flags: [...s.flags, "rescued"],
      })),
    );
    const careful = MANY.map((seed) =>
      through(seed, { cover: 0.6 }, (s) => ({
        cash: 16,
        loan: 0,
        ideas: [],
        flags: [...s.flags, "rescued"],
      })),
    );
    const sold = (all: Kingsley[]) => all.filter((s) => s.over === "sold").length;
    expect(sold(bust)).toBeGreaterThan(MANY.length * 0.8);
    expect(sold(same)).toBe(0);
    expect(sold(careful)).toBe(0);
    // Selling every bit of it is fine with money behind it, and isn’t without
    const all = (cash: number) =>
      sold(
        MANY.map((seed) =>
          through(seed, { cover: 1 }, (s) => ({
            cash,
            loan: 0,
            ideas: [],
            flags: [...s.flags, "rescued"],
          })),
        ),
      );
    expect(all(35)).toBe(0);
    expect(all(8)).toBeGreaterThan(MANY.length * 0.6);
  });

  it("is explained with figures that add up", () => {
    for (const how of [
      {},
      { cover: 1.3 },
      { readies: true, cover: 1, buys: [...PLAN, "sea", "park"] as Buy[] },
      { buys: [] },
    ] as Partial<Robot>[]) {
      for (const s of ends(how).slice(0, 8)) {
        const r = reckon(s)!;
        expect(r.parts.reduce((n, p) => n + p.is, 0)).toBeCloseTo(r.total, 0);
        expect(r.total).toBeCloseTo(s.cold!.at(-1)!.total - s.chill!, 6);
        expect(s.cold).toHaveLength(THAW - FREEZE);
        for (const d of s.cold!) {
          expect(d.wind + d.gas + d.spare + d.short).toBeGreaterThanOrEqual(d.owed - 0.001);
        }
        const words = [
          r.kind,
          r.verdict.title,
          r.verdict.says,
          ...r.helped,
          ...r.hurt,
          readiness(s),
        ].join(" ");
        expect(words).not.toMatch(/NaN|undefined|Infinity|'|"/);
        expect(r.helped.length).toBeGreaterThan(0);
        expect(r.hurt.length).toBeGreaterThan(0);
      }
    }
  });

  it("only leaves Firehill a share of its gas, and gives an option its worth on the bad days", () => {
    const s: Kingsley = { ...newKingsley(1), plant: true, farms: 2, homes: 3 };
    expect(gasOn(s, FREEZE - 1)).toBe(PLANT_MW);
    expect(gasOn(s, FREEZE + 1)).toBeCloseTo(PLANT_MW * RATION);
    expect(gasOn({ ...s, ready: ["gas"] }, FREEZE + 1)).toBeGreaterThan(PLANT_MW * RATION * 1.4);
    expect(gasOn({ ...s, ready: ["gas"] }, FREEZE + 1)).toBeLessThan(PLANT_MW * 0.7);
    expect([
      spareOn({ ...s, ready: ["option"] }, FREEZE - 1),
      spareOn({ ...s, ready: ["option"] }, FREEZE),
    ]).toEqual([0, OPTION.mw]);
    expect(stillDay({ ...s, sold: 100 }).short).toBeCloseTo(stillDay(s).short + 100);
  });

  it("offers three things to get ready each month from October, dearer each time", () => {
    const asked: number[] = [];
    play(1, { ...well, readies: true }, (s) => {
      expect(new Set(s.ready ?? []).size).toBe(s.ready?.length ?? 0);
    });
    let s: Kingsley = {
      ...play(1, well),
      over: null,
      day: 180,
      cash: 200,
      ready: [],
      plant: true,
      plantBack: 0,
      battery: true,
      sold: 40,
      live: [],
      nextJob: 999,
      ruth: undefined,
    };
    let before = 0;
    while (s.day < FREEZE && !s.over) {
      s = tick({ ...s, notices: [] });
      if (!s.notices.includes("plan")) continue;
      asked.push(s.day);
      expect(offered(s)).toHaveLength(3);
      expect(priceOf(s, "ice")).toBeGreaterThan(before);
      before = priceOf(s, "ice");
      const [first] = offered(s);
      const cash = s.cash;
      s = getReady(s, first);
      expect(s.cash).toBeCloseTo(cash - priceOf({ ...s, ready: [] }, first));
      expect(offered(s)).not.toContain(first);
    }
    expect(asked).toHaveLength(4);
  });
});

describe("the big things", () => {
  const MANY = Array.from({ length: 24 }, (_, i) => i + 40);
  const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;
  const worthOf = (buys: Buy[]) => mean(MANY.map((seed) => value(play(seed, { ...well, buys }))));
  it("are worth saving for, but not worth doing without wind farms and homes for", () => {
    const all = worthOf(PLAN);
    expect(worthOf([...PLAN, "sea"])).toBeGreaterThan(all);
    expect(worthOf([...PLAN, "park"])).toBeGreaterThan(all);
    expect(
      worthOf(["desk", "board", "sea", ...PLAN.filter((b) => b !== "desk" && b !== "board")]),
    ).toBeLessThan(all);
  });
  it("can’t be bought with the bank’s money, which is for a bad week", () => {
    const s: Kingsley = {
      ...newKingsley(1),
      cash: 3,
      farms: 2,
      battery: true,
      seats: ["board"],
      ideas: ["facility"],
    };
    const lent = draw(s);
    expect(lent.cash).toBe(3 + FACILITY);
    for (const what of ["farm", "plant", "sea", "park"] as const) {
      expect(blocked(lent, what), what).toBe("Pay the bank back first");
    }
    expect(canRepay(lent)).toBe(true);
    const back = repay(lent);
    expect([back.cash, back.loan, value(back)]).toEqual([3, 0, value(s)]);
    expect(draw(back).loan).toBe(FACILITY);
    // The loan that came with the wind farms is a different thing
    expect(blocked({ ...newKingsley(1, "breezy"), cash: 60 }, "plant")).toBeNull();
  });
  it("keep the top ending for a few", () => {
    const top = (how: Partial<Robot>, start: StartKey) =>
      MANY.filter((seed) =>
        /singing/.test(endingOf(play(seed, { ...well, buys: PLANS[start], start, ...how })).title),
      ).length / MANY.length;
    for (const start of START_KEYS) {
      expect(top({}, start), start).toBeLessThan(0.5);
      expect(top({ answer: undefined }, start), start).toBe(0);
    }
    expect(top({ buys: [...PLAN, "sea", "park"], readies: true }, "wind")).toBeGreaterThan(0.1);
  });
});

describe("what gets you somewhere, and what doesn’t", () => {
  const MANY = Array.from({ length: 24 }, (_, i) => i + 40);
  const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;
  const beaten = (all: Kingsley[]) =>
    all.filter((s) => s.over === "done" && value(s) > rivalWorth(s)).length / all.length;
  const noticed = (all: Kingsley[]) =>
    all.filter((s) => /noticed|singing/.test(endingOf(s).title)).length;
  it("never lets anyone win by doing nothing", () => {
    for (const start of START_KEYS) {
      const idle = MANY.map((seed) => play(seed, { start, buys: [] }));
      expect(beaten(idle), start).toBe(0);
      expect(noticed(idle), start).toBe(0);
    }
  });
  it("doesn’t let good answers make up for building nothing, or building for ignoring everybody", () => {
    for (const start of START_KEYS) {
      // Every job right, but never getting a site or a CfD
      const asked = MANY.map((seed) =>
        play(seed, {
          start,
          buys: [],
          answer: (t) => (/^(r-hill|c-round)/.test(t.id) ? { picks: [0] } : perfect(t)),
        }),
      );
      const good = MANY.map((seed) => play(seed, { ...well, start, buys: PLANS[start] }));
      expect(beaten(asked), start).toBeLessThan(0.3);
      expect(beaten(good), start).toBeGreaterThan(beaten(asked) + 0.4);
      const deaf = MANY.map((seed) => play(seed, { start, buys: PLANS[start], cover: 0.75 }));
      expect(noticed(deaf), start).toBe(0);
    }
  });
  it("makes everything that’s built or hired worth having", () => {
    const ends = (buys: Buy[]) => mean(MANY.map((seed) => value(play(seed, { ...well, buys }))));
    const all = ends(PLAN);
    for (const what of [
      "farm",
      "desk",
      "office",
      "risk",
      "board",
      "homes",
      "plant",
      "battery",
    ] as const) {
      expect(ends(PLAN.filter((b) => b !== what)), what).toBeLessThan(all);
    }
  });
  it("counts a loan against everything, however little cash is left", () => {
    const s: Kingsley = { ...newKingsley(1), cash: 40, loan: 40, farms: 2, seats: ["board"] };
    expect(value(buy(s, "farm"))).toBeLessThanOrEqual(value(s) + 3);
    expect(value({ ...s, cash: 0 })).toBeCloseTo(value(s) - 40);
  });
  it("needs a board for the last wind farm, however it’s come by, and leaves nothing to the last minute", () => {
    const s: Kingsley = { ...newKingsley(1), cash: 60, farms: MAX_FARMS - 1 };
    expect(blocked(s, "farm")).toBe("Needs the boardroom");
    expect(blocked({ ...s, seats: ["board"] }, "farm")).toBeNull();
    for (const id of ["r-hill", "r-hill-two", "c-round"]) {
      expect(job(id)!.also!(s), id).toBe(false);
      expect(job(id)!.also!({ ...s, seats: ["board"] }), id).toBe(true);
    }
    for (const what of ["farm", "homes", "plant", "battery"] as const) {
      expect(blocked({ ...s, farms: 1, day: DAYS - 5 }, what)).toBe("Too late for this winter");
    }
  });
  it("sends a bill if nobody says what to do about the freeze", () => {
    const s: Kingsley = {
      ...newKingsley(1),
      day: FREEZE,
      homes: 3,
      cash: 40,
      live: [{ id: "z-cover", due: FREEZE + 1 }],
      facts: { "z-cover": [150, 20, 500] },
      notices: [],
    };
    const next = nextDay(s);
    expect(next.month.other).toBeLessThan(-3);
    expect(next.news.some((n) => n.text.includes("Nobody told Kris"))).toBe(true);
  });
  it("gets a better deal from the lenders once somebody’s watching the risk", () => {
    expect(lenders({ ...newKingsley(1), seats: ["risk"] })).toBeGreaterThan(
      lenders(newKingsley(1)),
    );
  });
  it("says why it’s only the winter, while there’s still one to come", () => {
    const says = (day: number) => INTROS.desk.says({ ...newKingsley(1), day }).join(" ");
    expect(says(10)).toContain("Why only the winter?");
    expect(says(280)).not.toContain("Why only the winter?");
  });
});

describe("running short of cash", () => {
  const broke = (more: Partial<Kingsley> = {}): Kingsley => ({
    ...newKingsley(1),
    day: 40,
    cash: -0.5,
    notices: [],
    ...more,
  });
  it("gets one loan from Ruth, and only one", () => {
    const s = tick(broke());
    expect(s.over).toBeNull();
    expect(s.cash).toBeGreaterThan(5);
    expect(s.notices).toContain("rescued");
    expect(value(s)).toBeCloseTo(value({ ...s, cash: s.cash - s.ruth!, ruth: undefined }));
    expect(blocked({ ...s, cash: 30 }, "farm")).toBe("Pay Ruth back first");
    expect(tick({ ...s, cash: -3 }).over).toBe("sold");
    // It goes back by itself, and isn't counted as a cost
    const paid = tick({ ...s, cash: 40 });
    expect(paid.ruth).toBeUndefined();
    expect(paid.profit - s.profit).toBeCloseTo(profitOf(paid.month) - profitOf(s.month));
    expect(paid.cash).toBeLessThan(40 - s.ruth! + 1);
  });
  it("draws on the bank before it asks Ruth", () => {
    const s = tick(broke({ seats: ["board"], ideas: ["facility"] }));
    expect(s.loan).toBeGreaterThan(0);
    expect(s.ruth).toBeUndefined();
  });
  it("is warned about first, and not every day", () => {
    let s: Kingsley = { ...newKingsley(1), day: 40, cash: 0.5, notices: [] };
    let warned = 0;
    for (let i = 0; i < 20; i++) {
      s = tick({ ...s, cash: 0.5, notices: [] });
      if (s.notices.includes("low")) warned++;
    }
    expect(warned).toBe(1);
  });
});

describe("what the ideas and the lenders do", () => {
  it("is what they say", () => {
    const s: Kingsley = { ...newKingsley(1), farms: 2, homes: 2, battery: true };
    const withIt = (i: Kingsley["ideas"][number]): Kingsley => ({ ...s, ideas: [i] });
    expect(windMw(withIt("hub"), 1) / windMw(s, 1)).toBeCloseTo(1.02);
    expect(windMw(withIt("repower"), 1) - windMw(s, 1)).toBeCloseTo(36);
    expect(homesMw(withIt("smart"), 1) / homesMw(s, 1)).toBeCloseTo(0.88);
    expect(tick(withIt("bigger")).month.battery / tick(s).month.battery).toBeCloseTo(1.5);
    const rich: Kingsley = { ...s, know: 99, cash: 50 };
    expect(buy(rich, "village").trust).toBeGreaterThan(s.trust + 5);
    expect(buy(rich, "village").cash).toBe(49);
    expect(blocked({ ...rich, battery: false }, "bigger")).toBe("Needs the battery");
    expect(blocked({ ...rich, homes: 0 }, "smart")).toBe("Needs some homes");
  });
  it("takes something off the payments when Ruth finds the winter well covered", () => {
    const day = ruthLooks(120)! - 1;
    const s: Kingsley = {
      ...newKingsley(1),
      day,
      farms: 2,
      seats: ["desk"],
      flags: ["told:cover"],
      notices: [],
      mark: year(1)[day].winter,
      soldAt: year(1)[day].winter,
    };
    const costs = (sold: number) =>
      [...tick({ ...s, sold }).months, tick({ ...s, sold }).month].reduce((n, m) => n + m.costs, 0);
    expect(costs(60) - costs(0)).toBeCloseTo(lenders(newKingsley(1)) * 2);
  });
});

describe("a CfD", () => {
  const round = DATED.find((d) => d.id === "c-round")!;
  const entered = (seed: number, more: Partial<Kingsley> = {}): Kingsley => {
    const s: Kingsley = { ...newKingsley(seed), day: round.day, cash: 20, notices: [], ...more };
    return {
      ...s,
      facts: { "c-round": round.facts!(s) },
      live: [{ id: "c-round", due: round.day + 8 }],
    };
  };
  const answered = (s: Kingsley, n: number) => settle(s, "c-round", { picks: [n] });
  it("goes to whoever asks for little enough, at the same price for all of them", () => {
    for (const seed of SEEDS) {
      const s = entered(seed);
      const [least, settles] = s.facts["c-round"];
      expect(least).toBeLessThan(settles);
      expect(settles).toBeLessThan(CFD.cap);
      const [cap, honest, low, none] = [0, 1, 2, 3].map((n) => answered(s, n));
      for (const lost of [cap, none]) {
        expect([lost.farms, lost.cfd, lost.cash]).toEqual([1, undefined, 20]);
      }
      for (const won of [honest, low]) expect([won.farms, won.cfd]).toEqual([2, settles]);
      expect(honest.cash).toBeLessThan(20);
    }
    // No site, or no money, by the time it's answered
    expect(answered(entered(1, { farms: MAX_FARMS }), 1).cfd).toBeUndefined();
    expect(answered(entered(1, { cash: 1 }), 1)).toMatchObject({ farms: 1, cash: 1 });
  });
  it("earns its farm the same whatever power costs, and leaves nothing to sell ahead", () => {
    for (const seed of SEEDS) {
      const plain: Kingsley = { ...newKingsley(seed), farms: 2, seats: ["desk", "risk"] };
      const s: Kingsley = { ...plain, cfd: 75 };
      for (const day of [120, 200, FREEZE + 3]) {
        const now = year(seed)[day];
        const [a, b] = [tick({ ...plain, day, cash: 90 }), tick({ ...s, day, cash: 90 })];
        expect(b.month.cfd).toBeCloseTo((120 * now.wind * 24 * (75 - now.power)) / 1e6, 6);
        expect(b.cash - a.cash).toBeCloseTo(b.month.cfd, 6);
        expect(windToday({ ...s, day })).toBeCloseTo(120 * now.wind * 24 * (now.power + 75), 4);
      }
      expect(open(s)).toBeCloseTo(open(plain) / 2);
      expect(varNow(s)).toBeCloseTo(varNow(plain) / 2);
      expect(covered(s)).toBeCloseTo(0.5);
      expect(open({ ...s, sold: windAhead(s) - fixedAhead(s) })).toBeCloseTo(0);
      // With homes to supply and nothing else, a fixed price is no help with theirs
      expect(covered({ ...s, farms: 1, homes: 1 })).toBeGreaterThan(1);
    }
  });
  it("doesn’t upset a game from before there were any", () => {
    const { cfd: _, ...month } = newKingsley(1).month;
    const old = readKingsley(
      JSON.parse(JSON.stringify({ ...newKingsley(1), month, months: [month] })),
    )!;
    expect(profitOf(old.months[0])).toBe(0);
    expect(Number.isFinite(changeOf(tick(old).month))).toBe(true);
  });
});

describe("calls from the grid", () => {
  it("come when the weather would bring them on, and pay whoever asks a fair price", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const y = year(seed);
      for (const id of ["g-windy", "g-still", "g-down"]) {
        const call = DATED.find((d) => d.id === id)!;
        const day = call.when ? call.when(seed) : call.day;
        if (day < 0) continue;
        if (id === "g-windy") expect(y[day].full).toBe(true);
        if (id === "g-still") expect(y[day].wind).toBeLessThan(0.25);
        for (const battery of [true, false]) {
          const s: Kingsley = {
            ...newKingsley(seed),
            day,
            plant: !battery,
            plantOn: !battery,
            battery,
            notices: [],
          };
          if (call.also && !call.also(s)) continue;
          const task = call.task(call.facts!(s));
          if (task.kind !== "choice") throw new Error(id);
          const profits = task.options.map((o) => o.effect?.profit ?? 0);
          const right = task.options.findIndex((o) => worth(o) === 2);
          expect(profits[right], `${id}, seed ${seed}`).toBeGreaterThan(0);
          expect(Math.max(...profits), `${id}, seed ${seed}`).toBe(profits[right]);
        }
      }
    }
  });
});

describe("the other ways to start", () => {
  it("can all be played well to the end, and most of them won", () => {
    for (const start of START_KEYS) {
      const ends = SEEDS.map((seed) =>
        play(seed, { ...well, start, buys: PLANS[start] }, (s) => {
          expect(covered(s), `${start}, day ${s.day}`).toBeGreaterThanOrEqual(0);
          for (const n of [s.cash, s.trust, value(s), covered(s), rivalWorth(s)]) {
            expect(Number.isFinite(n), `${start}, day ${s.day}`).toBe(true);
          }
        }),
      );
      for (const s of ends) {
        expect(s.over, start).toBe("done");
        expect(s.goal, start).toBeGreaterThanOrEqual(goalsOf(s).length - 3);
        expect(good(s).homes, start).toBeGreaterThan(20_000);
      }
      expect(ends.filter((s) => value(s) > rivalWorth(s)).length, start).toBeGreaterThanOrEqual(1);
    }
  });
  it("never ends well for someone who does nothing", () => {
    for (const start of START_KEYS) {
      for (const seed of SEEDS) {
        const s = play(seed, { buys: [], start });
        expect(
          s.over !== "done" || value(s) < value(play(seed, { ...well, start, buys: PLANS[start] })),
          start,
        ).toBe(true);
      }
    }
  });
  it("begin on the first of a month, with something to say", () => {
    for (const k of START_KEYS) {
      const s = newKingsley(4, k);
      expect(s.day).toBe(STARTS[k].day);
      expect(s.goal).toBe(0);
      expect(
        blocked({ ...s, seats: ["board"], ideas: [], know: 99, cash: 99 }, "facility") !== null,
      ).toBe(s.loan > 0);
      expect(JSON.stringify(startOf(s))).not.toMatch(/'/);
      expect(readKingsley(JSON.parse(JSON.stringify(s)))).toEqual(JSON.parse(JSON.stringify(s)));
    }
    expect(readKingsley({ ...newKingsley(1), start: "gold" })).toBeNull();
  });
});

describe("the other company", () => {
  const at = (id: string): Kingsley => {
    const j = DATED.find((d) => d.id === id)!;
    const s: Kingsley = { ...newKingsley(6), cash: 40, day: j.day };
    return { ...s, facts: { [id]: j.facts!(s) }, live: [{ id, due: j.day + 8 }] };
  };
  it("loses a site to a middling bid, wins it from a low one, and lets a high one overpay", () => {
    for (const id of ["r-hill", "r-hill-two"]) {
      const s = at(id);
      const own = costOf(s, "farm");
      const [low, mid, high] = [0, 1, 2].map((n) => settle(s, id, { picks: [n] }));
      expect(low.farms).toBe(1);
      expect(rivalWorth(low)).toBeGreaterThan(rivalWorth(s));
      expect(mid.farms).toBe(2);
      expect(s.cash - mid.cash).toBeLessThan(own);
      expect(high.farms).toBe(2);
      expect(s.cash - high.cash).toBeGreaterThan(own);
      const [, a, b, c, theirs, lowBid, midBid] = s.facts[id];
      expect(lowBid).toBeLessThan(theirs);
      expect(midBid).toBeGreaterThan(Math.max(a, b, c, theirs));
    }
  });
  it("takes a site that nobody bid for", () => {
    let s: Kingsley = { ...newKingsley(6), cash: 3 };
    while (s.day < DATED.find((d) => d.id === "r-hill")!.day) {
      s = { ...nextDay(s), notices: [], live: [], cash: 3 };
    }
    expect(s.rival?.farms).toBe(1);
  });
});

describe("a year to share", () => {
  it("goes into a link and comes out the same", () => {
    for (const start of START_KEYS) {
      const s: Kingsley = { ...newKingsley(987_654_321, start), over: "done" };
      const url = new URL(linkTo(s));
      expect(readChallenge(url.search)).toEqual({
        seed: s.seed,
        start,
        beat: Math.round(value(s)),
      });
      expect(readChallenge(new URL(linkTo({ ...s, over: "sold" })).search)?.beat).toBeUndefined();
    }
  });
  it("takes no notice of a link that isn’t one", () => {
    for (const q of [
      "",
      "?utm_source=linkedin",
      "?year=",
      "?year=zzzzzz",
      "?year=<b>",
      "?year=abc&start=gold",
      "?start=constructor",
    ]) {
      expect(readChallenge(q), q).toBeNull();
    }
    expect(readChallenge("?year=abc&beat=-5")?.beat).toBeUndefined();
    expect(readChallenge("?start=winter")).toEqual({
      seed: weekSeed(),
      start: "winter",
      beat: undefined,
    });
  });
  it("is the same all week, and new on Monday", () => {
    const monday = Date.UTC(2026, 11, 28);
    const day = 86_400_000;
    for (let d = 0; d < 7; d++) expect(weekSeed(monday + d * day)).toBe(weekSeed(monday));
    expect(weekSeed(monday - 1)).not.toBe(weekSeed(monday));
    expect(weekSeed(monday + 7 * day)).not.toBe(weekSeed(monday));
  });
});

describe("the tutorial", () => {
  it("goes from the first step to a first sale and out the other end", () => {
    let s: Kingsley = { ...newKingsley(1), lesson: 0 };
    const steps: number[] = [];
    for (let at = lessonAt(s); at !== null; at = lessonAt(s)) {
      steps.push(at);
      const { spot, task } = LESSONS[at];
      if (!task) s = { ...s, lesson: at + 1 };
      else if (spot === "build") {
        expect(tipFor(s, "build")).toContain("trading desk");
        s = buy(s, "desk");
        expect(tipFor(s, "build")).toBeUndefined();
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
    const stuck = (s: Kingsley) =>
      LESSONS.filter((l, i) => l.task && lessonAt({ ...s, lesson: i }) === i).length;
    expect(stuck({ ...newKingsley(1), cash: 0.2 })).toBe(0);
    expect(stuck(deal(buy(newKingsley(1), "desk"), 20))).toBe(0);
    // Games from before there was one
    expect(lessonAt({ ...newKingsley(1), lesson: undefined })).toBeNull();
  });
});

describe("VaR", () => {
  it("is beaten about one day in twenty, by the game’s own prices", () => {
    let [days, beaten] = [0, 0];
    for (let seed = 1; seed <= 150; seed++) {
      const y = year(seed);
      for (let d = 0; d < 180; d++) {
        const s: Kingsley = { ...newKingsley(seed), farms: 2, day: d };
        const lost = (open(s) * hoursLeft(d) * (y[d].winter - y[d + 1].winter)) / 1e6;
        days++;
        if (lost > varNow(s)) beaten++;
      }
    }
    expect(beaten / days).toBeGreaterThan(0.04);
    expect(beaten / days).toBeLessThan(0.06);
  });
});

describe("the rules", () => {
  const farm = (day: number, more: Partial<Kingsley> = {}): Kingsley => ({
    ...newKingsley(1),
    day,
    farms: 3,
    cash: 90,
    trust: 60,
    seats: ["desk", "office", "risk"],
    notices: [],
    mark: year(1)[day].winter,
    ...more,
  });
  /** Lets the days go by with nobody at work, and says what was heard and what it did to trust. */
  const wait = (from: Kingsley, days: number) => {
    let s = from;
    const heard: { day: number; what: string; trust: number }[] = [];
    for (let i = 0; i < days; i++) {
      const was = s.trust;
      s = tick({ ...s, notices: [], cash: 90 });
      for (const what of s.notices) {
        if (!what.startsWith("month")) heard.push({ day: s.day, what, trust: s.trust - was });
      }
      if (s.trust < was) heard.push({ day: s.day, what: "marked down", trust: s.trust - was });
    }
    return heard;
  };
  it("are explained before anyone’s marked down for breaking them, whenever they hire", () => {
    for (let day = 0; day < 300; day += 7) {
      const heard = wait(farm(day), Math.min(60, DAYS - day - 1));
      const first = heard.findIndex((h) => h.what === "marked down");
      if (first < 0) continue;
      const { day: when, trust } = heard[first];
      const rule = trust === -1 ? "var" : "cover";
      const told = heard.find((h) => h.what === rule);
      expect(told, `day ${day}`).toBeDefined();
      expect(told!.day, `day ${day}`).toBeLessThan(when);
    }
  });
  it("mark down on the days they say, and leave alone anyone who does what they’re told", () => {
    const heard = wait(farm(95, { farms: 4 }), 130).filter((h) => h.what === "marked down");
    expect(heard.length).toBeGreaterThan(5);
    for (const h of heard) expect([ruthLooks(h.day - 1), moragLooks(h.day - 1)]).toContain(h.day);
    const s = farm(95, { farms: 4 });
    const sold = putRight(s, (x) => wellCovered(x, 183) && varNow(x) < VAR_LIMIT)!;
    expect(sold).toBeGreaterThan(0);
    expect(
      wait({ ...s, sold, soldAt: s.mark }, 180).filter((h) => h.what === "marked down"),
    ).toEqual([]);
  });
  it("say the smallest deal that would put it right, in either direction", () => {
    const long = farm(100, { farms: 4 });
    expect(varNow(long)).toBeGreaterThan(VAR_LIMIT);
    const sell = putRight(long, (x) => varNow(x) <= VAR_LIMIT)!;
    expect(varNow(deal(long, sell))).toBeLessThanOrEqual(VAR_LIMIT);
    expect(varNow(deal(long, sell - 10))).toBeGreaterThan(VAR_LIMIT);
    const short = farm(100, { farms: 0, homes: 3 });
    const buying = putRight(short, (x) => wellCovered(x, 122))!;
    expect(buying).toBeLessThan(0);
    expect(wellCovered(deal(short, buying), 122)).toBe(true);
  });
  it("come with a week’s warning for anyone who’s paid for one", () => {
    const warned = (ideas: Kingsley["ideas"]) =>
      wait(farm(95, { ideas }), 60)
        .filter((h) => h.what === "warned")
        .map((h) => h.day);
    expect(warned([])).toEqual([]);
    expect(warned(["bands"])).toEqual([115, 146]);
  });
});

describe("the introductions", () => {
  const rich = (): Kingsley => ({ ...newKingsley(1), cash: 500, trust: 90, notices: [] });
  it("come once each, from somebody, with everything that can be built", () => {
    for (const what of ["farm", "desk", "office", "board", "plant", "battery", "homes"] as const) {
      expect(isMet(what)).toBe(true);
      const s = buy(rich(), what);
      expect(s.notices, what).toEqual([`meet:${what}`]);
      expect(buy({ ...s, notices: [] }, what).notices, what).toEqual([]);
      for (const at of [
        s,
        { ...s, farms: 0 },
        { ...s, loan: 30 },
        { ...s, seats: ["desk" as const] },
      ]) {
        const lines = [...INTROS[what].says(at), INTROS[what].next(at).text];
        for (const line of lines) expect(line, what).not.toMatch(/['"—]/);
      }
    }
  });
  it("go straight on to VaR with the risk team, and aren’t made for homes you started with", () => {
    expect(buy(rich(), "risk").notices).toEqual(["var"]);
    expect(buy({ ...rich(), homes: 3 }, "homes").notices).toEqual([]);
    expect(buy({ ...rich(), know: 50 }, "forecast").notices).toEqual([]);
  });
});

describe("where the cash goes", () => {
  const holding = (sold: number): Kingsley => {
    const s = newKingsley(1);
    return {
      ...s,
      cash: 50,
      farms: 3,
      seats: ["desk", "office"],
      sold,
      soldAt: year(1)[0].winter,
      notices: [],
    };
  };
  it("moves no cash on a sale but the cost of dealing, and pays a finished deal's profit only once", () => {
    const first = holding(0);
    const sold = deal(first, 50);
    expect(first.cash - sold.cash).toBeLessThan(0.1);
    // The price falls by £10 overnight, so the exchange has paid up before it's bought back
    const later: Kingsley = { ...sold, soldAt: sold.soldAt + 10 };
    const back = deal(later, -50);
    expect(back.month.hedge - later.month.hedge).toBeGreaterThan(2);
    expect(Math.abs(dealsCash(back.month) - dealsCash(later.month))).toBeLessThan(0.1);
    expect(Math.abs(back.cash - later.cash)).toBeLessThan(0.1);
  });
  it("takes what a £1 move says it will", () => {
    const s = holding(100);
    const next = tick(s);
    const moved = next.mark - s.mark;
    expect(dealsCash(next.month)).toBeCloseTo(-Math.sign(moved) * swing(s, Math.abs(moved)), 6);
    expect(cushion(s)).toBeGreaterThan(swing(s, 10));
  });
  it("stops once to explain, says it in the news, and never does for someone who hasn't dealt", () => {
    const seen: string[] = [];
    let s = holding(200);
    while (s.day < 180) {
      s = nextDay({ ...s, notices: [], live: [], cash: 90 });
      seen.push(
        ...s.notices.filter((n) => n === "cash"),
        ...s.news
          .filter((n) => n.day === s.day && n.text.includes("the exchange"))
          .map((n) => n.text),
      );
    }
    expect(seen.filter((n) => n === "cash")).toHaveLength(1);
    expect(seen.some((n) => n.includes("took"))).toBe(true);
    expect(seen.some((n) => n.includes("paid"))).toBe(true);
    let quiet = false;
    play(1, { buys: ["farm"] }, (now) => {
      quiet ||= now.flags.includes("told:cash");
    });
    expect(quiet).toBe(false);
  });
});

describe("the people, the tannoy and the awards", () => {
  const full: Kingsley = {
    ...newKingsley(1),
    farms: 4,
    plant: true,
    battery: true,
    homes: 5,
    seats: ["desk", "office", "risk", "board"],
  };
  it("has something to say for everyone who’s there, and changes it when asked again", () => {
    expect(folk(newKingsley(1)).map((f) => f.key)).not.toContain("kris");
    const all = folk(full);
    expect(new Set(all.map((f) => f.key)).size).toBe(all.length);
    for (const who of Object.keys(THOUGHTS)) {
      expect(
        all.map((f) => f.who),
        who,
      ).toContain(who);
    }
    for (const f of all) {
      const said = [0, 1, 2, 3].map((n) => thoughtOf(full, f, n));
      expect(new Set(said).size, f.key).toBeGreaterThanOrEqual(3);
      expect(thoughtOf(full, f, 0)).toBe(said[0]);
    }
  });
  it("puts what’s going on first", () => {
    const windy = year(1).findIndex((d) => d.wind > 0.6);
    const mark = folk(full).find((f) => f.who === "mark")!;
    expect(thoughtOf({ ...full, day: windy, plantOn: false }, mark, 0)).toMatch(/kettle|spanner/);
  });
  it("is written to fit, with proper quotes", () => {
    const lines = [...Object.values(THOUGHTS).flat(), ...TANNOY].map((l) =>
      typeof l === "string" ? l : l[1],
    );
    expect(new Set(lines).size).toBe(lines.length);
    for (const line of lines) {
      expect(line).not.toMatch(/['"]/);
      expect(line.length, line).toBeLessThanOrEqual(120);
    }
  });
  it("uses the tannoy through the year, never twice for the same thing, and not in the freeze", () => {
    const heard = new Map<number, string>();
    const s = play(1, well, (now) => now.said && heard.set(now.said.day, now.said.text));
    expect([...heard.values()][0]).toContain("Tap on anybody");
    expect(heard.size).toBeGreaterThan(8);
    expect(new Set(heard.values()).size).toBe(heard.size);
    for (const day of heard.keys()) expect(day < FREEZE - 8 || day > FREEZE + 12).toBe(true);
    expect(s.said?.had).toHaveLength(heard.size);
  });
  it("gives everyone an award, and every award to somebody", () => {
    const base = play(1, well);
    const some: Kingsley[] = [
      base,
      ...START_KEYS.map((start) => play(2, { ...well, start, buys: PLANS[start] })),
      play(1, { buys: [] }),
      play(1, { buys: [], answer: perfect }),
      ...MANY_FREEZES.flatMap((seed) => [
        play(seed, { ...well, readies: true, buys: [...PLAN, "sea", "park"] }),
        play(seed, { ...well, cover: 1.3 }),
      ]),
      { ...base, over: "sold" },
      { ...base, over: "sacked" },
      {
        ...base,
        ideas: [...IDEA_KEYS],
        trust: 95,
        traded: 30,
        pats: 12,
        missed: ["a", "b", "c", "d"],
        homes: 5,
        farms: 4,
      },
      { ...base, trust: 30, cash: 0, farms: 0, rival: { farms: 9, homes: 9 } },
    ];
    for (const a of AWARDS) {
      expect(
        some.some((s) => a.won(s)),
        a.name,
      ).toBe(true);
    }
    for (const s of some) {
      const won = awardsOf(s);
      expect(won.length).toBeGreaterThan(0);
      expect(won.length).toBeLessThanOrEqual(3);
      expect(JSON.stringify(won)).not.toMatch(/NaN|undefined|'/);
    }
    expect(awardsOf(play(1, { buys: [], answer: perfect })).map((a) => a.name)).toContain(
      "Winged It",
    );
  });
  it("gives each company the sheep and a few of the other odd days", () => {
    for (const seed of SEEDS) {
      const ones = sillyOnes(newKingsley(seed));
      expect(ones).toContain("s-sheep");
      expect(ones.length).toBeGreaterThan(5);
      expect(ones.length).toBeLessThan(SILLY.length);
      expect(sillyOnes(newKingsley(seed))).toEqual(ones);
    }
  });
});

describe("spending and dealing", () => {
  const start = newKingsley(5);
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
    const ready: Kingsley = { ...start, seats: ["board"], ideas: ["facility"] };
    const drawn = draw(ready);
    expect(drawn.cash - ready.cash).toBe(drawn.loan);
    expect(draw(drawn)).toBe(drawn);
  });
});

/** Every job, with the figures it had in a few different years. */
const seen = new Map<string, Task>();
const gather = (s: Kingsley, which: string) => {
  for (const id of Object.keys(s.answers)) seen.set(`${id}/${which}`, taskFor(s, id)!);
};
for (const seed of SEEDS) {
  for (const cover of [0, 0.75]) gather(play(seed, { ...well, cover }), `${seed}/${cover}`);
}
gather(play(1, { buys: ["homes", "homes"], answer: perfect }), "small");
for (const start of START_KEYS) gather(play(2, { ...well, start, buys: PLANS[start] }), start);
gather(play(3, { buys: [], answer: perfect, start: "homes" }), "homes/idle");
for (const j of [...JOBS, ...DATED]) if (!j.facts) seen.set(j.id, j.task([]));

describe("the jobs", () => {
  it("all exist, once each, with someone to ask them and words that fit in a bubble", () => {
    const ids = [...JOBS, ...DATED].map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const j of [...JOBS, ...DATED]) {
      expect(job(j.id)).toBe(j);
      expect(j.label.length, j.label).toBeLessThanOrEqual(24);
      expect(headOf(j.who, []), j.id).toBeDefined();
    }
    // Every one turned up in at least one of those years, or is plain text
    for (const id of ids) {
      expect(
        [...seen.keys()].some((k) => k.split("/")[0] === id),
        id,
      ).toBe(true);
    }
  });
  it("give full marks to the right answer", () => {
    for (const [id, t] of seen) expect(scoreOf(t, perfect(t)), id).toBe(1);
  });
  it("are properly written", () => {
    const glossary = new Set(TERMS.map((t) => t.id));
    for (const [id, t] of seen) {
      const text = JSON.stringify(t);
      expect(text, id).not.toMatch(/NaN|undefined|Infinity/);
      const spoken = [
        t.title,
        ...t.body,
        ...setsOf(t)
          .flat()
          .flatMap((o) => [o.text, o.reply]),
      ];
      for (const line of spoken) expect(line, id).not.toMatch(/['"]/);
      for (const plain of [
        t.title,
        ...setsOf(t)
          .flat()
          .map((o) => o.text),
      ]) {
        expect(plain, id).not.toContain("[[");
      }
      for (const [, word] of text.matchAll(/\[\[([a-z0-9]+)[|\]]/g)) {
        expect(glossary, `${id}: ${word}`).toContain(word);
      }
      for (const set of setsOf(t)) {
        const top = Math.max(...set.map(worth));
        expect(
          set.filter((o) => worth(o) === top),
          id,
        ).toHaveLength(1);
      }
      if (t.kind === "sum") {
        expect(Math.abs(t.answer), id).toBeGreaterThan(0);
        expectHelp(t, id);
      }
    }
  });
});
