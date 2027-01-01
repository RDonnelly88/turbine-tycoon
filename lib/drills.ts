import type { Help } from "@/lib/handy";
import { shuffle } from "@/lib/random";
import { DAILY_VOL } from "@/lib/risk";
import { CASES, CASE_KEYS, sideOf, type Side } from "@/lib/sides";
import { TERMS, type Term } from "@/lib/terms";
import {
  CPS,
  EFFICIENCY,
  MWH_PER_THERM,
  POWER_CO2,
  SEASON_HOURS,
  carbonLeg,
  cleanSpark,
  gasLeg,
  gasMwh,
  num,
  price,
  thermsFor,
} from "@/lib/units";

export type SumQuestion = {
  kind: "sum";
  key: string;
  title: string;
  ask: string;
  answer: number;
  unit: string;
  dp: number;
  help: Help[];
  steps: string[];
};
export type TermQuestion = { kind: "term"; key: string; term: Term; choices: Term[] };
export type SideQuestion = { kind: "side"; key: string; ask: string; side: Side; why: string };
export type Question = SumQuestion | TermQuestion | SideQuestion;

type Next = () => number;
const between = (next: Next, low: number, high: number, step = 1) =>
  low + step * Math.floor(next() * (Math.floor((high - low) / step) + 1));
const one = <T>(next: Next, items: readonly T[]) => items[Math.floor(next() * items.length)];
const HOURS = SEASON_HOURS;

/** One of each kind of sum the game runs on, with new numbers each time. */
const SUMS: Record<string, (next: Next) => Omit<SumQuestion, "kind" | "key">> = {
  bill: (n) => {
    const kwh = between(n, 1500, 4500, 100);
    const p = between(n, 22, 38);
    return {
      title: "A home’s electricity",
      ask: `A home uses ${num(kwh)} kWh in a year, and pays ${p}p for each one. What’s that in pounds, before the standing charge?`,
      answer: (kwh * p) / 100,
      unit: "£",
      dp: 0,
      help: ["pounds"],
      steps: [
        `${num(kwh)} × ${p}p = ${num(kwh * p)}p`,
        `${num(kwh * p)}p ÷ 100 = £${num((kwh * p) / 100)}`,
      ],
    };
  },
  wire: (n) => {
    const mw = between(n, 200, 1500, 100);
    const hours = between(n, 2, 9);
    const stop = between(n, 20, 80, 5);
    const start = between(n, 110, 170, 5);
    return {
      title: "A full wire",
      ask: `The wires are full by ${num(mw)} MW for ${hours} hours. The grid pays wind farms £${stop} a MWh to stop, and a gas plant £${start} a MWh to start. What does it cost, in £ thousands?`,
      answer: (mw * hours * (stop + start)) / 1000,
      unit: "£k",
      dp: 0,
      help: ["thousand"],
      steps: [
        `£${stop} + £${start} = £${stop + start} a MWh`,
        `${num(mw)} × ${hours} = ${num(mw * hours)} MWh`,
        `${num(mw * hours)} × £${stop + start} = £${num(mw * hours * (stop + start))}`,
        `÷ 1,000 = £${num((mw * hours * (stop + start)) / 1000)}k`,
      ],
    };
  },
  therms: (n) => {
    const p = between(n, 70, 260);
    return {
      title: "Pence a therm to £/MWh",
      ask: `Gas is ${p}p a therm. What’s that in £/MWh?`,
      answer: gasMwh(p),
      unit: "£/MWh",
      dp: 2,
      help: ["pounds", "therm"],
      steps: [`${p} ÷ 100 ÷ ${MWH_PER_THERM} = ${price(gasMwh(p))}`],
    };
  },
  volume: (n) => {
    const mw = between(n, 10, 300, 10);
    return {
      title: "MW to MWh",
      ask: `You sell ${mw} MW of baseload for a summer season (${num(HOURS)} hours). How many thousand MWh is that?`,
      answer: (mw * HOURS) / 1000,
      unit: "thousand MWh",
      dp: 1,
      help: ["season", "thousand"],
      steps: [
        `${mw} × ${num(HOURS)} = ${num(mw * HOURS)} MWh`,
        `÷ 1,000 = ${num((mw * HOURS) / 1000, 1)}`,
      ],
    };
  },
  spark: (n) => {
    const p = between(n, 90, 200);
    const c = between(n, 50, 80);
    const power = Math.round(gasLeg(p) + carbonLeg(c) + between(n, -8, 25));
    return {
      title: "Clean spark spread",
      ask: `Power £${power}/MWh, gas ${p}p a therm, carbon £${c} plus £${CPS} support. What’s the clean spark spread?`,
      answer: cleanSpark(power, p, c),
      unit: "£/MWh",
      dp: 2,
      help: ["pounds", "therm", "plant", "tax", "carbon"],
      steps: [
        `Gas: ${p} ÷ 100 ÷ ${MWH_PER_THERM} ÷ ${EFFICIENCY} = ${price(gasLeg(p))}`,
        `Carbon: (${c} + ${CPS}) × ${POWER_CO2.toFixed(4)} = ${price(carbonLeg(c))}`,
        `£${power} − ${price(gasLeg(p))} − ${price(carbonLeg(c))} = ${price(cleanSpark(power, p, c))}`,
      ],
    };
  },
  mtm: (n) => {
    const mw = between(n, 10, 120, 5);
    const at = between(n, 90, 140);
    const now = at + one(n, [-14, -9, -6, -3, 4, 7, 11, 16]);
    const sold = n() < 0.5;
    const value = mw * HOURS * (now - at) * (sold ? -1 : 1);
    return {
      title: "Mark-to-market",
      ask: `You ${sold ? "[[short|sold]]" : "[[long|bought]]"} ${mw} MW for a season (${num(HOURS)} hours) at £${at}. It’s now £${now}. What’s it worth, in £ millions? Use a minus for a loss.`,
      answer: value / 1e6,
      unit: "£m",
      dp: 2,
      help: ["season", "million"],
      steps: [
        sold
          ? `Sold, so you gain when the price falls: £${at} − £${now} = ${price(at - now)}`
          : `Bought, so you gain when the price rises: £${now} − £${at} = ${price(now - at)}`,
        `× ${mw} MW × ${num(HOURS)} h = £${num(value / 1e6, 2)}m`,
      ],
    };
  },
  var: (n) => {
    const value = between(n, 20, 200, 5);
    const vol = one(n, [1.5, 2, 2.5, 3, 3.5, 4]);
    return {
      title: "One-day VaR",
      ask: `A position is worth £${value}m and moves ${vol}% on a normal day. What’s the one-day 95% VaR, in £ millions?`,
      answer: (value * vol * 1.645) / 100,
      unit: "£m",
      dp: 2,
      help: ["share", "var"],
      steps: [
        `£${value}m × ${vol}% = £${num((value * vol) / 100, 2)}m`,
        `× 1.645 = £${num((value * vol * 1.645) / 100, 2)}m`,
      ],
    };
  },
  time: (n) => {
    const one1 = between(n, 10, 80) / 10;
    const days = one(n, [4, 5, 10, 16, 20]);
    return {
      title: "VaR over more days",
      ask: `One-day VaR is £${num(one1, 1)}m. Scale it to ${days} days, in £ millions.`,
      answer: one1 * Math.sqrt(days),
      unit: "£m",
      dp: 1,
      help: ["root"],
      steps: [
        `√${days} = ${num(Math.sqrt(days), 3)}`,
        `£${num(one1, 1)}m × ${num(Math.sqrt(days), 3)} = £${num(one1 * Math.sqrt(days), 1)}m`,
      ],
    };
  },
  ratio: (n) => {
    const expected = between(n, 20, 60) / 10;
    const power = Math.round(expected * between(n, 20, 60)) / 100;
    const proxy = Math.round(expected * between(n, 5, 30)) / 100;
    return {
      title: "Hedge ratio",
      ask: `Expected output is ${num(expected, 1)} TWh. You’ve sold ${num(power, 2)} TWh of power and ${num(proxy, 2)} TWh of gas and carbon equivalent. What’s the total hedge ratio, as a percentage?`,
      answer: ((power + proxy) / expected) * 100,
      unit: "%",
      dp: 1,
      help: ["percent"],
      steps: [
        `${num(power, 2)} + ${num(proxy, 2)} = ${num(power + proxy, 2)} TWh`,
        `÷ ${num(expected, 1)} = ${num(((power + proxy) / expected) * 100, 1)}%`,
      ],
    };
  },
  proxy: (n) => {
    const mw = between(n, 20, 200, 10);
    const t = thermsFor(mw * HOURS) / 1e6;
    return {
      title: "Gas to stand in for power",
      ask: `You want to proxy-hedge ${mw} MW of power for a season (${num(HOURS)} hours). How many million therms of gas do you sell?`,
      answer: t,
      unit: "m therms",
      dp: 1,
      help: ["season", "plant", "therm", "million"],
      steps: [
        `${mw} × ${num(HOURS)} = ${num(mw * HOURS)} MWh of power`,
        `÷ ${EFFICIENCY} = ${num((mw * HOURS) / EFFICIENCY)} MWh of gas`,
        `÷ ${MWH_PER_THERM} = ${num(t, 1)}m therms`,
      ],
    };
  },
  margin: (n) => {
    const mw = between(n, 50, 300, 10);
    const rise = between(n, 3, 25);
    return {
      title: "Margin call",
      ask: `You’ve [[short|sold]] ${mw} MW on exchange for a season (${num(HOURS)} hours). The price rises by £${rise}/MWh. How much variation margin do you pay, in £ millions?`,
      answer: (mw * HOURS * rise) / 1e6,
      unit: "£m",
      dp: 1,
      help: ["season", "million"],
      steps: [`${mw} × ${num(HOURS)} × £${rise} = £${num((mw * HOURS * rise) / 1e6, 1)}m`],
    };
  },
  imbalance: (n) => {
    const sold = between(n, 100, 400, 10);
    const made = sold - between(n, 10, 80, 5);
    const system = between(n, 120, 480, 10);
    return {
      title: "Imbalance",
      ask: `For one half hour you sold ${sold} MW and generated ${made} MW. The system price is £${system}/MWh. What do you pay, in £?`,
      answer: ((sold - made) / 2) * system,
      unit: "£",
      dp: 0,
      help: ["halfHour"],
      steps: [
        `Short by ${sold - made} MW for half an hour = ${num((sold - made) / 2, 1)} MWh`,
        `× £${system} = £${num(((sold - made) / 2) * system)}`,
      ],
    };
  },
  capture: (n) => {
    const windy = between(n, 40, 80);
    const calm = between(n, 110, 190);
    const a = between(n, 300, 450, 10);
    const b = between(n, 50, 150, 10);
    const got = (a * windy + b * calm) / (a + b);
    return {
      title: "Capture price",
      ask: `In a windy hour you make ${a} MWh at £${windy}. In a calm one you make ${b} MWh at £${calm}. What average price did you capture?`,
      answer: got,
      unit: "£/MWh",
      dp: 2,
      help: [],
      steps: [
        `${a} × £${windy} + ${b} × £${calm} = £${num(a * windy + b * calm)}`,
        `÷ ${a + b} MWh = ${price(got)}`,
        `The plain average of the two prices is ${price((windy + calm) / 2)}`,
      ],
    };
  },
  limit: (n) => {
    const limit = between(n, 4, 12);
    const used = Math.round(limit * between(n, 45, 125)) / 100;
    return {
      title: "Limit used",
      ask: `VaR is £${num(used, 2)}m against a £${limit}m limit. What percentage is used?`,
      answer: (used / limit) * 100,
      unit: "%",
      dp: 0,
      help: ["percent"],
      steps: [
        `${num(used, 2)} ÷ ${limit} = ${num((used / limit) * 100)}%`,
        used > limit
          ? "Over 100%: a breach"
          : used >= limit * 0.8
            ? "Over 80%: early warning"
            : "Under 80%: within",
      ],
    };
  },
  move: (n) => {
    const value = between(n, 40, 150, 5);
    const vol = one(n, [DAILY_VOL.power, DAILY_VOL.gas, DAILY_VOL.carbon]) * 100;
    return {
      title: "A normal day",
      ask: `A position is worth £${value}m with daily volatility of ${num(vol, 1)}%. How much does it move on a typical day (one standard deviation), in £ millions?`,
      answer: (value * vol) / 100,
      unit: "£m",
      dp: 2,
      help: ["share"],
      steps: [`£${value}m × ${num(vol, 1)}% = £${num((value * vol) / 100, 2)}m`],
    };
  },
};
export const SUM_KEYS = Object.keys(SUMS);

/** How well each term is known, from 0 to 4. Wrong sends it back to 0. */
export type Known = Record<string, number>;
export const KNOWN_AT = 3;

const sumQuestion = (key: string, next: Next): SumQuestion => ({
  kind: "sum",
  key: `sum-${key}`,
  ...SUMS[key](next),
});

function termQuestion(term: Term, next: Next): TermQuestion {
  // Wrong answers from the same category first, since those are the ones that get mixed up
  const near = shuffle(
    TERMS.filter((t) => t.id !== term.id && t.cat === term.cat),
    next,
  );
  return { kind: "term", key: term.id, term, choices: shuffle([term, ...near.slice(0, 3)], next) };
}

function sideQuestion(key: string, next: Next): SideQuestion {
  const { ask, have, owe, why } = CASES[key](next);
  return { kind: "side", key: `side-${key}`, ask, side: sideOf(have, owe), why };
}

export type Mode = "terms" | "sums" | "sides" | "both";
export const ROUND = 10;
/** How many of each there are in a round */
const MIX: Record<Mode, { terms: number; sums: number; sides: number }> = {
  terms: { terms: ROUND, sums: 0, sides: 0 },
  sums: { terms: 0, sums: ROUND, sides: 0 },
  sides: { terms: 0, sums: 0, sides: ROUND },
  both: { terms: 4, sums: 4, sides: 2 },
};

/** Ten questions: the least-known terms first, and no kind of sum or story twice. */
export function round(mode: Mode, known: Known, next: Next): Question[] {
  const mix = MIX[mode];
  const sums = shuffle(SUM_KEYS, next).slice(0, mix.sums);
  const terms = shuffle(TERMS, next)
    .toSorted((a, b) => (known[a.id] ?? 0) - (known[b.id] ?? 0))
    .slice(0, mix.terms);
  const sides = shuffle(CASE_KEYS, next).slice(0, mix.sides);
  return shuffle<Question>(
    [
      ...terms.map((t) => termQuestion(t, next)),
      ...sums.map((k) => sumQuestion(k, next)),
      ...sides.map((k) => sideQuestion(k, next)),
    ],
    next,
  );
}

export function learn(known: Known, id: string, right: boolean): Known {
  return { ...known, [id]: right ? Math.min(4, (known[id] ?? 0) + 1) : 0 };
}

export function readKnown(value: unknown): Known | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return Object.values(value).every((v) => Number.isInteger(v)) ? (value as Known) : null;
}
