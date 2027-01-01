import { describe, expect, it } from "vitest";

import { needsBrackets, tapped } from "@/lib/handy";
import { PERIOD_KEYS, powerOn, screen, sparkOn } from "@/lib/market";
import { outBy } from "@/lib/marking";
import { normal, random } from "@/lib/random";
import { correlated, legsVar, percentile, simpleVar } from "@/lib/risk";
import { sum } from "@/lib/sum";
import { cleanSpark, gasMwh, money, num, signed, thermsFor, withUnit } from "@/lib/units";

describe("units", () => {
  it("turns pence a therm into £/MWh", () => expect(gasMwh(100)).toBeCloseTo(34.12, 2));
  it("takes gas, carbon and the support off the power price", () => {
    // 100p is £34.12/MWh, £69.45 for each MWh of power; £68 of carbon at 0.3745t is £25.47
    expect(cleanSpark(100, 100, 50)).toBeCloseTo(100 - 69.45 - 25.47, 1);
  });
  it("turns power into the therms that make it", () =>
    expect(gasMwh(100) * thermsFor(1) * 0.0293071).toBeCloseTo(34.12 / 0.4913, 1));
  it("writes money the way a report would", () => {
    expect([6e6, 412_848, 11.64e6, 126.4e6, -2_050_000, 999_900].map((n) => money(n))).toEqual([
      "£6.0m",
      "£413k",
      "£11.6m",
      "£126m",
      "−£2.05m",
      "£1.0m",
    ]);
    expect(money(5000, true)).toBe("+£5k");
  });
  it("never puts a minus in front of nothing", () => {
    expect(num(-0.001, 2)).toBe("0.00");
    expect(signed(-0.001)).toBe("0.00");
  });
});

describe("the sum in the answer box", () => {
  it.each([
    ["58.01", 58.01],
    ["£1,200", 1200],
    ["170 / 100 / 0.0293071", 170 / 100 / 0.0293071],
    ["2 + 3 × 4", 14],
    ["(2+3)*4", 20],
    ["10 - 4 - 3", 3],
    ["−7.5", -7.5],
    ["2 * -3", -6],
    ["108.6%", 108.6],
    ["80 × 5%", 4],
    ["£86.1 × 4.6% × 1.645", 86.1 * 0.046 * 1.645],
    ["1.01 / 0.93 × 100%", (1.01 / 0.93) * 100],
    ["6.52 × √10", 6.52 * Math.sqrt(10)],
    ["√(9 + 7)", 4],
  ])("works out %s", (text, value) => expect(sum(text)).toBeCloseTo(value, 6));
  it.each(["", "abc", "2 +", "(2", "2)", "1/0", "√", "%", "2 3 x", "alert(1)"])(
    "won't take %s",
    (text) => expect(sum(text)).toBeNull(),
  );
});

describe("the market", () => {
  it("has a price for every period on every day", () => {
    for (let d = 1; d <= 10; d++) {
      for (const row of screen(d)) {
        for (const c of [row.power, row.gas, row.carbon]) expect(c.now).toBeGreaterThan(0);
      }
    }
  });
  it("prices power so the spread comes back out", () => {
    for (const p of PERIOD_KEYS) {
      expect(sparkOn(4, p)).toBeCloseTo({ feb: 24, s27: 1, w27: 7, s28: -2 }[p], 1);
    }
    expect(powerOn(4, "feb")).toBeGreaterThan(200);
  });
});

describe("risk", () => {
  it("works out VaR on one position", () =>
    expect(simpleVar(100_000, 100, 0.03)).toBeCloseTo(493_500, 0));
  it("offsets legs only as far as they move together", () => {
    const vol = { power: 0.03, gas: 0.03, carbon: 0.03 };
    const alone = legsVar({ power: 1e6, gas: 0, carbon: 0 }, vol);
    const spread = legsVar({ power: 1e6, gas: -1e6, carbon: 0 }, vol);
    expect(spread).toBeLessThan(alone);
    expect(spread).toBeCloseTo(alone * Math.sqrt(2 - 2 * 0.85), 0);
  });
  it("draws moves with the correlations it says", () => {
    const next = random(7);
    const draws = Array.from({ length: 20_000 }, () =>
      correlated(normal(next), normal(next), normal(next)),
    );
    const corr = (a: "power" | "gas" | "carbon", b: "power" | "gas" | "carbon") =>
      draws.reduce((s, d) => s + d[a] * d[b], 0) / draws.length;
    expect(corr("power", "gas")).toBeCloseTo(0.85, 1);
    expect(corr("power", "carbon")).toBeCloseTo(0.45, 1);
    expect(corr("gas", "carbon")).toBeCloseTo(0.25, 1);
    expect(corr("carbon", "carbon")).toBeCloseTo(1, 1);
  });
  it("finds a percentile", () =>
    expect(
      percentile(
        Array.from({ length: 100 }, (_, i) => i),
        0.05,
      ),
    ).toBe(5));
});

describe("answers with their units", () => {
  it("put the pound sign first, and the minus before that", () => {
    expect(withUnit(150.29, 0, "£k")).toBe("£150k");
    expect(withUnit(-3.42, 1, "£m")).toBe("−£3.4m");
    expect(withUnit(58.006, 2, "£/MWh")).toBe("£58.01/MWh");
    expect(withUnit(-0.01, 0, "%")).toBe("0%");
    expect(withUnit(26, 0, "days")).toBe("26 days");
  });
});

describe("tapping in a number", () => {
  it("leaves out the sign when there's nothing before it", () => {
    expect(tapped("", "× 24")).toBe("24 ");
    expect(tapped("130", "÷ 100")).toBe(" ÷ 100 ");
    expect(tapped("130 × ", "× 24")).toBe("24 ");
    expect(tapped("6.52 ", "× √")).toBe("× √");
    expect(sum(`6.52 ${tapped("6.52 ", "× √")}10`)).toBeCloseTo(6.52 * Math.sqrt(10));
  });
  it("mentions brackets only when they’re missing and would matter", () => {
    for (const yes of ["67 + 18 × 0.3745", "134 − 131.2 × 50"]) {
      expect(needsBrackets(yes), yes).toBe(true);
    }
    for (const no of ["(67 + 18) × 0.3745", "67 + 18", "50 × 24 − 3", "−3 × 4", "2 × -3 × 4"]) {
      expect(needsBrackets(no), no).toBe(false);
    }
  });
  it("spots the right digits at the wrong size", () => {
    expect(outBy(1_950_048, 1.95)).toBe(1_000_000);
    expect(outBy(150_288, 150.288)).toBe(1000);
    expect(outBy(1.086, 108.6)).toBe(0.01);
    expect(outBy(-3420, -3.42)).toBe(1000);
    for (const not of [1.95, 19.5, -1950, 2, 0]) expect(outBy(not, 1.95), String(not)).toBeNull();
    expect(outBy(5, 0)).toBeNull();
  });
});
