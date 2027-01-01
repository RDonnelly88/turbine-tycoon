import { describe, expect, it } from "vitest";

import {
  PRODUCTS,
  SCENARIOS,
  advance,
  assetEarns,
  cover,
  deal,
  dealProduct,
  deskVar,
  explain,
  held,
  locked,
  newGame,
  outlook,
  path,
  quote,
  quoteProduct,
  readGame,
  result,
  undo,
  worth,
  type Game,
  type ScenarioKey,
} from "@/lib/floor";

const run = (g: Game, each: (g: Game) => Game = (x) => x) => {
  let game = g;
  while (!game.ended) game = advance(each(game));
  return game;
};

describe("the market on the floor", () => {
  it("is the same for the same seed, whatever's traded", () => {
    const quiet = run(newGame("wind", 5));
    const busy = run(newGame("wind", 5), (g) => deal(g, path(g)[g.step].prices, "power", -10));
    expect(path(busy)).toEqual(path(quiet));
  });
  it("doesn't rewrite the past as it goes on", () =>
    expect(path({ scenario: "desk", seed: 9, step: 12 }).slice(0, 6)).toEqual(
      path({ scenario: "desk", seed: 9, step: 5 }),
    ));
  it("keeps prices believable", () => {
    for (let seed = 0; seed < 200; seed++) {
      const { prices } = path({ scenario: "wind", seed, step: 12 })[12];
      expect(prices.power).toBeGreaterThan(30);
      expect(prices.power).toBeLessThan(500);
    }
  });
});

describe("dealing", () => {
  const { start, hours } = SCENARIOS.wind;
  it("buys above the middle and sells below it, worse for more", () => {
    expect(quote(start, "power", 10)).toBeGreaterThan(start.power);
    expect(quote(start, "power", -10)).toBeLessThan(start.power);
    expect(quote(start, "power", -50)).toBeLessThan(quote(start, "power", -10));
  });
  it("costs exactly the gap on the day", () => {
    const g = deal(newGame("wind", 1), start, "power", -50);
    expect(worth(g.trades, start, hours)).toBeCloseTo(-g.trades[0].cost, 6);
  });
  it("counts a proxy only when gas and carbon are both sold", () => {
    let g = deal(newGame("wind", 1), start, "gas", -50);
    expect(cover(g).total).toBe(0);
    g = deal(g, start, "carbon", -25);
    expect(cover(g)).toEqual({ power: -0, proxy: 0.1, total: 0.1 });
  });
  it("locks a spread only as far as its smallest leg", () => {
    let g = deal(deal(newGame("plant", 1), start, "power", -200), start, "gas", 100);
    expect(locked(g)).toBe(0);
    g = deal(g, start, "carbon", 200);
    expect(locked(g)).toBe(0.25);
  });
});

describe("dealing in several legs at once", () => {
  const { start } = SCENARIOS.plant;
  const spread = PRODUCTS.plant[0];
  it("locks in a spread for less than the middle, and unwinds it for more", () => {
    const middle = start.power - start.gas - start.carbon;
    expect(quoteProduct(start, spread, -50)).toBeLessThan(middle);
    expect(quoteProduct(start, spread, 50)).toBeGreaterThan(middle);
  });
  it("sells power and buys the rest, and takes all of it back", () => {
    const g = dealProduct(newGame("plant", 1), start, spread, -100);
    expect(held(g.trades)).toEqual({ power: -100, gas: 100, carbon: 100 });
    expect(locked(g)).toBe(0.25);
    expect(undo(g).trades).toEqual([]);
  });
  it("can't take back a deal from an earlier step", () => {
    const g = advance(dealProduct(newGame("plant", 1), start, spread, -100));
    expect(undo(g).trades).toHaveLength(3);
  });
});

describe("risk on the floor", () => {
  const { start } = SCENARIOS.wind;
  it("falls as more is hedged", () => {
    const none = newGame("wind", 3);
    const some = deal(none, start, "power", -200);
    expect(outlook(some, start).atRisk).toBeLessThan(outlook(none, start).atRisk * 0.6);
  });
  it("comes down with a proxy too, but not as far", () => {
    const none = newGame("wind", 3);
    const power = outlook(deal(none, start, "power", -200), start).atRisk;
    const proxy = outlook(
      deal(deal(none, start, "gas", -200), start, "carbon", -200),
      start,
    ).atRisk;
    expect(proxy).toBeGreaterThan(power);
    expect(proxy).toBeLessThan(outlook(none, start).atRisk);
  });
  it("has no VaR with no position", () => expect(deskVar(newGame("desk", 1), start)).toBe(0));
  it("explains the step from what was held before it", () => {
    let g = deal(newGame("desk", 4), start, "gas", 25);
    g = advance(g);
    const moves = path(g);
    const by = explain(g, moves)!;
    expect(by.power).toBeCloseTo(0);
    expect(by.gas).toBeCloseTo(
      25 * SCENARIOS.desk.hours * (moves[1].prices.gas - moves[0].prices.gas),
      4,
    );
  });
});

describe("how it ends", () => {
  it("adds up", () => {
    for (const key of Object.keys(SCENARIOS) as ScenarioKey[]) {
      const g = run(newGame(key, 11), (x) =>
        x.step === 2 ? deal(x, path(x)[2].prices, "power", -25) : x,
      );
      const r = result(g);
      expect(r.total).toBeCloseTo(r.asset + r.hedges, 4);
    }
  });
  it("never runs a gas plant at a loss", () =>
    expect(
      assetEarns(SCENARIOS.plant, { prices: { power: 50, gas: 97, carbon: 25 }, wind: 1 }),
    ).toBe(0));
  it("closes the desk on the stop-loss", () => {
    // Far too big, so some market will take it out
    const ends = Array.from({ length: 30 }, (_, seed) =>
      run(newGame("desk", seed), (g) =>
        g.step === 0 ? deal(g, SCENARIOS.desk.start, "power", 200) : g,
      ),
    );
    const out = ends.filter((g) => g.step < 20);
    expect(out.length).toBeGreaterThan(5);
    for (const g of out) expect(result(g).hedges).toBeLessThanOrEqual(-2e6);
  });
  it("counts the steps outside the band", () => {
    expect(result(run(newGame("wind", 2))).breaches).toBeGreaterThan(5);
    const steady = run(newGame("wind", 2), (g) =>
      deal(g, path(g)[g.step].prices, "power", g.step === 0 ? -25 : -16),
    );
    expect(result(steady).breaches).toBe(0);
    expect(held(steady.trades).power).toBe(-25 - 16 * 11);
  });
  it("leaves the desk's odds thin: following every forecast doesn't make a fortune", () => {
    const ends = Array.from(
      { length: 200 },
      (_, seed) =>
        result(
          run(newGame("desk", seed), (g) => {
            const now = path(g)[g.step];
            const want = Math.sign(now.news.lean.power ?? 0) * 25;
            const mw = want - held(g.trades).power;
            return mw ? deal(g, now.prices, "power", mw) : g;
          }),
        ).total,
    );
    const mean = ends.reduce((a, b) => a + b, 0) / ends.length;
    expect(mean).toBeGreaterThan(-0.5e6);
    expect(mean).toBeLessThan(3e6);
    expect(ends.filter((e) => e < 0).length).toBeGreaterThan(20);
  });
});

describe("a saved game", () => {
  it("is taken only if it has the right shape", () => {
    expect(readGame(newGame("wind", 1))).toEqual(newGame("wind", 1));
    for (const bad of [null, {}, { scenario: "nope", step: 0, seed: 1, trades: [] }]) {
      expect(readGame(bad)).toBeNull();
    }
  });
});
