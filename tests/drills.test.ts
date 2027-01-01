import { describe, expect, it } from "vitest";

import { KNOWN_AT, ROUND, SUM_KEYS, learn, readKnown, round } from "@/lib/drills";
import { random } from "@/lib/random";
import { sideOf } from "@/lib/sides";
import { TERMS } from "@/lib/terms";

import { expectHelp } from "./sums";

describe("a round of drills", () => {
  it.each(["terms", "sums", "sides", "both"] as const)(
    "is ten different questions of %s",
    (mode) => {
      for (let seed = 0; seed < 50; seed++) {
        const qs = round(mode, {}, random(seed));
        expect(new Set(qs.map((q) => q.key)).size).toBe(ROUND);
      }
    },
  );
  it("offers four different answers, one of them right", () => {
    for (const q of round("terms", {}, random(3))) {
      if (q.kind === "term") {
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
        expect(q.choices).toContain(q.term);
      }
    }
  });
  it("has sums that come out as numbers, with the answer in the working", () => {
    for (let seed = 0; seed < 200; seed++) {
      for (const q of round("sums", {}, random(seed))) {
        if (q.kind === "sum") {
          expect(Number.isFinite(q.answer)).toBe(true);
          const shown = Math.abs(q.answer).toLocaleString("en-GB", {
            minimumFractionDigits: q.dp,
            maximumFractionDigits: q.dp,
          });
          expect(q.steps.join(" "), q.title).toContain(shown);
          expectHelp(q, q.title);
        }
      }
    }
    expect(SUM_KEYS.length).toBeGreaterThanOrEqual(ROUND);
  });
  it("has plenty of each side, with working that agrees with the numbers", () => {
    const sides = { long: 0, short: 0, flat: 0 };
    for (let seed = 0; seed < 100; seed++) {
      for (const q of round("sides", {}, random(seed))) {
        if (q.kind === "side") {
          sides[q.side]++;
          expect(`${q.ask}${q.why}`).not.toMatch(/['"]|NaN|undefined/);
          // The question mustn't say it
          expect(q.ask).not.toMatch(/\b(long|short|flat)\b/);
        }
      }
    }
    for (const n of Object.values(sides)) expect(n).toBeGreaterThan(100);
    expect(sideOf(120, 50)).toBe("long");
    expect(sideOf(50, 120)).toBe("short");
    expect(sideOf(50, 50)).toBe("flat");
  });
  it("asks the least-known first", () => {
    const known = Object.fromEntries(
      TERMS.slice(0, TERMS.length - 10).map((t) => [t.id, KNOWN_AT]),
    );
    const asked = round("terms", known, random(1)).map((q) => q.key);
    expect(asked.toSorted()).toEqual(
      TERMS.slice(-10)
        .map((t) => t.id)
        .toSorted(),
    );
  });
  it("goes back to nothing when wrong", () =>
    expect(learn(learn(learn({}, "var", true), "var", true), "var", false)).toEqual({ var: 0 }));
  it("won't take a broken record", () => {
    expect(readKnown({ var: 2 })).toEqual({ var: 2 });
    for (const bad of [null, [], "x", { var: "2" }]) expect(readKnown(bad)).toBeNull();
  });
});
