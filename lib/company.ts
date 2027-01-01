import type { Answer } from "@/lib/marking";
import { GAUGE_KEYS, type Effect, type Gauge, type Task } from "@/lib/tasks";

export type Company = Record<Gauge, number>;
/** Where Kingsley stands on the first morning of the crisis, before what the player brings with them. */
export const START: Company = { cash: 105, profit: 160, trust: 60 };

/** What was decided in the other seats, and what's come of it by February. */
const CARRIED: { flag: string; text: string; effect: Effect }[] = [
  {
    flag: "stopped",
    text: "You stopped the gas plant when it rattled. The bearing was changed in two days, and it’s running at full power this week.",
    effect: { trust: 3 },
  },
  {
    flag: "nursed",
    text: "You kept the gas plant running through the rattle. The bearing went in December and took the shaft with it. It was running again by New Year, £18m later.",
    effect: { profit: -18 },
  },
  {
    flag: "published",
    text: "You had the outage published before anyone traded. The regulator checked, and had no questions.",
    effect: { trust: 3 },
  },
  {
    flag: "tipped",
    text: "You told the desk about the outage before the market. The regulator has written to ask about the times.",
    effect: { trust: -12, profit: -2 },
  },
  {
    flag: "desk-clean",
    text: "You ran a trading book without going over a limit.",
    effect: { trust: 2 },
  },
  {
    flag: "desk-over",
    text: "You ran a trading book and went over your limits. People remember.",
    effect: { trust: -4 },
  },
  {
    flag: "checked-bank",
    text: "You rang Airdrie-Owe-Nians about the new bank details. It was a fraud, and the £4.2m stayed put.",
    effect: { trust: 3 },
  },
  {
    flag: "paid-fraud",
    text: "You paid £4.2m to a bank account that wasn’t Airdrie-Owe-Nians’. It hasn’t come back.",
    effect: { cash: -4.2, trust: -6 },
  },
  {
    flag: "halden-told",
    text: "You said early on that Airdrie-Owe-Nians were paying late. Credit has made them put up a £4m bank guarantee.",
    effect: {},
  },
  {
    flag: "halden-quiet",
    text: "You noticed Airdrie-Owe-Nians paying late in December, and it went no further.",
    effect: {},
  },
  {
    flag: "reported",
    text: "You reported January’s VaR breach the morning it happened.",
    effect: { trust: 5 },
  },
  { flag: "held", text: "You sat on January’s VaR breach for a day.", effect: { trust: -8 } },
];

export const carried = (flags: readonly string[]) => CARRIED.filter((c) => flags.includes(c.flag));

/** What a task has done to the company, once it's been dealt with. */
export function effectsOf(task: Task, answer: Answer | undefined): Effect[] {
  const option = task.kind === "choice" ? task.options[answer?.picks?.[0] ?? -1] : undefined;
  return [task.effect, option?.effect].filter((e) => e !== undefined);
}

export function add(company: Company, effects: readonly Effect[]): Company {
  const next = { ...company };
  for (const e of effects) for (const k of GAUGE_KEYS) next[k] += e[k] ?? 0;
  next.trust = Math.min(100, Math.max(0, next.trust));
  return next;
}

/** How the winter ends. Cash comes first, because it does. */
export function ending({ cash, trust }: Company): { title: string; text: string } {
  if (cash < 15) {
    return {
      title: "Kingsley is sold",
      text: "The hedges would have come good by October. The wages were due on Friday. The bank’s advisers found a buyer over the weekend, and the new owners are keeping the name on the vans.",
    };
  }
  if (trust < 45) {
    return {
      title: "The lights stayed on",
      text: "Kingsley got through the week with money in the bank and very few friends. The regulator’s first letter runs to nine pages. Ruth has asked you to draft the reply.",
    };
  }
  if (trust < 80) {
    return {
      title: "Kingsley came through",
      text: "The wind picked up on Thursday and prices fell by a third. It wasn’t pretty, but everyone was paid, and the customers barely noticed. That’s what a power company is for.",
    };
  }
  return {
    title: "Kingsley came through, and people noticed",
    text: "The wind picked up on Thursday and prices fell by a third. Two of the banks have rung to offer better terms, and Ofgem has asked if Kingsley would write up how it was done. Ruth said you would.",
  };
}
