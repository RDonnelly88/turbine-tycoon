import { num } from "@/lib/units";

export const SIDES = ["long", "short", "flat"] as const;
export type Side = (typeof SIDES)[number];
/** What someone has, or will have, and what they've promised or will need. The difference is their position. */
type Case = { ask: string; have: number; owe: number; why: string };

type Next = () => number;
const upTo = (next: Next, low: number, high: number) =>
  low + 5 * Math.floor(next() * ((high - low) / 5 + 1));

/** Everyone who's long, short or flat without always knowing it. New numbers each time. */
export const CASES: Record<string, (n: Next) => Case> = {
  unsold: (n) => {
    const mw = upTo(n, 40, 120);
    return {
      ask: `A wind farm should make ${mw} MW next winter. It hasn’t sold any of it.`,
      have: mw,
      owe: 0,
      why: "It’ll have power to sell, so it wants a high price. It got there without making a single trade.",
    };
  },
  partsold: (n) => {
    const sold = upTo(n, 20, 60);
    const mw = sold + upTo(n, 20, 60);
    return {
      ask: `A wind farm should make ${mw} MW next winter. It’s sold ${sold} MW of that.`,
      have: mw,
      owe: sold,
      why: "Selling some of what you have only makes you less long. There’s still some left to sell.",
    };
  },
  oversold: (n) => {
    const mw = upTo(n, 40, 90);
    const sold = mw + upTo(n, 10, 40);
    return {
      ask: `A wind farm sold ${sold} MW for next winter. The new forecast says it’ll only make ${mw} MW.`,
      have: mw,
      owe: sold,
      why: "It’s promised power it won’t have, so it has to buy the rest.",
    };
  },
  soldout: (n) => {
    const mw = upTo(n, 40, 120);
    return {
      ask: `A hydro plant will make ${mw} MW next winter, and it’s sold all ${mw} MW.`,
      have: mw,
      owe: mw,
      why: "Its price is fixed already. The market can do what it likes.",
    };
  },
  supplier: (n) => {
    const mw = upTo(n, 30, 90);
    return {
      ask: `A supplier has promised its homes a fixed price. They’ll use ${mw} MW, and it hasn’t bought any yet.`,
      have: 0,
      owe: mw,
      why: "It still has to buy, so it’s hoping for a low price. This is what finished off a lot of suppliers in 2021.",
    };
  },
  partbought: (n) => {
    const got = upTo(n, 20, 50);
    const need = got + upTo(n, 10, 50);
    return {
      ask: `A supplier’s homes will use ${need} MW at a fixed price. It’s bought ${got} MW so far.`,
      have: got,
      owe: need,
      why: "It’s bought some of what it needs, but not all. The rest could still go up.",
    };
  },
  overbought: (n) => {
    const need = upTo(n, 30, 70);
    const got = need + upTo(n, 10, 40);
    return {
      ask: `A supplier bought ${got} MW for the winter. It’s turned out mild, and its homes will only use ${need} MW.`,
      have: got,
      owe: need,
      why: "It has some left over to sell, so now it wants a high price. That’s an odd feeling for a supplier.",
    };
  },
  bought: (n) => {
    const mw = upTo(n, 10, 50);
    return {
      ask: `A trader who holds nothing buys ${mw} MW of next winter’s power.`,
      have: mw,
      owe: 0,
      why: "They have it now, and they’ll want to sell it for more.",
    };
  },
  sold: (n) => {
    const mw = upTo(n, 10, 50);
    return {
      ask: `A trader who holds nothing sells ${mw} MW of next winter’s power.`,
      have: 0,
      owe: mw,
      why: "They’ve sold something they don’t have. They’ll need to buy it back, and they’re hoping it gets cheaper.",
    };
  },
  matched: (n) => {
    const mw = upTo(n, 10, 60);
    return {
      ask: `A trader buys ${mw} MW of next winter from one firm, and sells ${mw} MW of it to another.`,
      have: mw,
      owe: mw,
      why: "In and out. They’ve made or lost whatever the two prices were, and it won’t change now.",
    };
  },
  mostly: (n) => {
    const sold = upTo(n, 10, 40);
    const got = sold + upTo(n, 10, 40);
    return {
      ask: `A trader bought ${got} MW last week and has sold ${sold} MW of it today.`,
      have: got,
      owe: sold,
      why: "Their last trade was a sale, but it’s what’s left that counts.",
    };
  },
  buyback: (n) => {
    const got = upTo(n, 10, 30);
    const sold = got + upTo(n, 10, 40);
    return {
      ask: `A trader who held nothing sold ${sold} MW, and has bought back ${got} MW.`,
      have: got,
      owe: sold,
      why: "Their last trade was a purchase, but they still have more to buy back.",
    };
  },
  fuel: (n) => {
    const mw = upTo(n, 100, 400);
    return {
      ask: `A gas plant has sold its power for next winter. It’ll burn ${mw} MW of gas to make it, and hasn’t bought any. What is it in gas?`,
      have: 0,
      owe: mw,
      why: "It’s covered on the power and not on the fuel. If gas jumps, there goes the profit.",
    };
  },
  cavern: (n) => {
    const gwh = upTo(n, 200, 900);
    return {
      ask: `A gas store filled up over the summer with ${num(gwh)} GWh, and nobody’s agreed to buy it. What is it in gas?`,
      have: gwh,
      owe: 0,
      why: "It’s sitting on a lot of gas, and would love a cold winter.",
    };
  },
  factory: (n) => {
    const mw = upTo(n, 10, 60);
    return {
      ask: `A paper mill needs ${mw} MW all winter. It pays whatever the price is on the day.`,
      have: 0,
      owe: mw,
      why: "It has never traded anything. But it needs power it hasn’t bought, so a rise costs it money.",
    };
  },
  both: (n) => {
    const mw = upTo(n, 40, 80);
    return {
      ask: `A company’s wind farms should make ${mw} MW. Its own homes, on a fixed price, should use ${mw} MW.`,
      have: mw,
      owe: mw,
      why: "What it makes covers what it’s promised. That’s a [[naturalhedge|natural hedge]].",
    };
  },
  airline: () => ({
    ask: "An airline’s sold its summer tickets and hasn’t bought the fuel. What is it in fuel?",
    have: 0,
    owe: 1,
    why: "It’s promised the flights, so it has to buy the fuel. It’s not only power companies that do this.",
  }),
  farmer: () => ({
    ask: "A farmer has a field of wheat that’ll be ready in August, and no buyer yet. What are they in wheat?",
    have: 1,
    owe: 0,
    why: "They’ll have wheat to sell, so they want a high price. Farmers were doing this long before traders were.",
  }),
};
export const CASE_KEYS = Object.keys(CASES);
export const sideOf = (have: number, owe: number): Side =>
  have > owe ? "long" : have < owe ? "short" : "flat";
