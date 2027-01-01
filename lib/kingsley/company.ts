import { isStart, startOf, type StartKey } from "@/lib/kingsley/starts";
import {
  DAYS,
  FREEZE,
  THAW,
  WINTER,
  cold,
  freezeOf,
  hoursLeft,
  isFirst,
  monthOf,
  year,
} from "@/lib/kingsley/year";
import type { Answer } from "@/lib/marking";
import type { Person } from "@/lib/people";
import { hash, random, shuffle } from "@/lib/random";
import { simpleVar } from "@/lib/risk";
import type { Effect } from "@/lib/tasks";
import { CAP } from "@/lib/today";
import { POWER_CO2, pct } from "@/lib/units";

/* Kingsley Power, run a day at a time. All money is in £ million unless it says otherwise. */

export const SEATS = {
  desk: {
    name: "Trading desk",
    who: "Kris and his traders",
    cost: 1,
    wage: 0.01,
    why: "Sells next winter’s wind before it’s blown, at a price you know, so a fall can’t sink you.",
    term: "hedge",
  },
  office: {
    name: "Middle office",
    who: "Priya",
    cost: 1,
    wage: 0.008,
    why: "Checks every deal against the other side’s record. Without it, mistakes cost you money.",
    term: "middleoffice",
  },
  risk: {
    name: "Risk team",
    who: "Morag and Dev",
    cost: 1.5,
    wage: 0.01,
    why: "Shows how much you could lose, and whether you’ve sold too much or too little. Lenders like that, so a well-covered winter saves you half as much again.",
    term: "var",
  },
  board: {
    name: "Boardroom",
    who: "Ruth, Catriona, Euan and Alasdair",
    cost: 2,
    wage: 0.012,
    why: "Banks start to take you seriously, so you can set up a loan. Your last wind farm needs the board’s say-so, too.",
    term: "facility",
  },
} as const;
export type Seat = keyof typeof SEATS;
export const SEAT_KEYS = Object.keys(SEATS) as Seat[];

export const IDEAS = {
  forecast: {
    name: "A better wind forecast",
    know: 6,
    needs: null,
    does: "See a week ahead instead of three days, and halve what you pay for getting the wind wrong.",
    term: "imbalance",
  },
  hub: {
    name: "Wake steering",
    know: 4,
    needs: null,
    does: "Turn the front turbines slightly, so the slow air behind them misses the rest. Your wind farms make 2% more.",
    term: "wakesteering",
  },
  calls: {
    name: "Pick up the phone",
    know: 7,
    needs: null,
    does: "Answer customers in a minute. Trust goes up by 6 and gets easier to win.",
    term: null,
  },
  bands: {
    name: "A glide path",
    know: 6,
    needs: "desk",
    does: "Ruth warns you a week before she checks how much of the winter’s covered, if you’re not where she wants you.",
    term: "glidepath",
  },
  proxy: {
    name: "Proxy hedging",
    know: 8,
    needs: "desk",
    does: "Use gas and carbon where power’s thinly traded. Dealing costs you half as much.",
    term: "proxy",
  },
  matching: {
    name: "Matching by computer",
    know: 8,
    needs: "office",
    does: "Every deal’s checked the minute it’s done. Trust goes up by 3.",
    term: "reconciliation",
  },
  netting: {
    name: "Netting agreements",
    know: 7,
    needs: "office",
    does: "If a company you deal with goes bust, you lose half as much.",
    term: "netting",
  },
  quick: {
    name: "Faster starts",
    know: 9,
    needs: "plant",
    does: "The gas plant catches more of each evening’s best hours, and earns £1 more on every MWh.",
    term: "swing",
  },
  stress: {
    name: "Stress tests",
    know: 7,
    needs: "risk",
    does: "Shows what a very bad week would do to your cash, before you have one.",
    term: "stress",
  },
  facility: {
    name: "A bank facility",
    know: 9,
    needs: "board",
    does: "£40m you can draw when you’re short, and pay back after. It’s for getting through a bad week, so you can’t build anything big while you owe it. The banks want a £1m fee now.",
    term: "facility",
    fee: 1,
  },
  // For later on, when there’s know-how to spare
  smart: {
    name: "Smart charging",
    know: 24,
    needs: "homes",
    does: "Your homes charge their cars when it’s windy, and use 12% less of the power you have to find.",
    term: "flexibility",
  },
  village: {
    name: "A fund for the villages",
    know: 26,
    needs: null,
    fee: 1,
    does: "Some of what the turbines earn goes to the people who live near them. Trust goes up by 10. It costs £1m.",
    term: "community",
  },
  bigger: {
    name: "A bigger battery",
    know: 30,
    needs: "battery",
    fee: 1,
    does: "Twice the cells, so it makes half as much again. It costs £1m.",
    term: "battery",
  },
  repower: {
    name: "Repowering",
    know: 36,
    needs: null,
    fee: 3,
    does: "Swap the turbines on your oldest farm for new ones. It makes 30% more. It costs £3m.",
    term: "repowering",
  },
} as const satisfies Record<
  string,
  {
    name: string;
    know: number;
    needs: Seat | "plant" | "battery" | "homes" | null;
    does: string;
    term: string | null;
    fee?: number;
  }
>;
export type Idea = keyof typeof IDEAS;
export const IDEA_KEYS = Object.keys(IDEAS) as Idea[];
export const FACILITY = 40;

/** The best sites go first, so each one costs more than the last */
const FARM_COSTS = [8, 9, 11, 13];
export const MAX_FARMS = FARM_COSTS.length;
const FARM_MW = 120;
const PLANT_COST = 14;
export const PLANT_MW = 400;
/** What the gas plant costs a day whether it runs or not */
export const PLANT_UPKEEP = 0.085;
const BATTERY_COST = 6;
/** What it can buy and sell in a day, in MWh, and how much of that’s left at the end */
const BATTERY_MWH = 640;
const BATTERY_KEEPS = 0.82;
/** For when there's money to spare: a share of something out at sea, and a field of batteries */
export const SEA = { cost: 30, mw: 100, upkeep: 0.03, worth: 27 };
export const PARK = { cost: 22, mwh: 2000, upkeep: 0.015, worth: 19 };
/** Everyone wants gas in a freeze, so Firehill only gets enough to run at this much of what it could */
export const RATION = 0.35;
const BOOKED = 0.6;
/** Homes come fifty thousand at a time, and that many use this much on an average day */
const HOMES_COST = 1;
export const MAX_HOMES = 5;
export const HOMES_MW = 17;
export const TARIFF = 139;
const homesTrust = (homes: number) => 46 + homes * 6;

export const LINES = {
  wind: "Wind power sold",
  cfd: "[[cfd|CfD]] top-ups, less what’s paid back",
  plant: "Gas plant, after its gas and carbon",
  battery: "Batteries",
  homes: "Homes, after buying their power",
  hedge: "Hedges",
  costs: "Wages, upkeep and loan payments",
  other: "One-offs",
} as const;
export type Line = keyof typeof LINES;
export const LINE_KEYS = Object.keys(LINES) as Line[];
type Lines = Record<Line, number>;
/** A month's profit by where it came from, and the cash that came and went without being profit: to and from the exchange, on building, and from banks. */
export type Month = Lines & { margin: number; spent: number; loans?: number };
const EMPTY: Month = {
  wind: 0,
  cfd: 0,
  plant: 0,
  battery: 0,
  homes: 0,
  hedge: 0,
  costs: 0,
  other: 0,
  margin: 0,
  spent: 0,
};
export const profitOf = (m: Month) => LINE_KEYS.reduce((s, k) => s + m[k], 0);
/** What came in and went out on winter deals. A finished deal's profit has been paid already, so it cancels out here. */
export const dealsCash = (m: Month) => m.hedge + m.margin;
/** What everything but the deals brought in, after costs. */
export const runningOf = (m: Month) => profitOf(m) - m.hedge;
export const changeOf = (m: Month) => profitOf(m) + m.margin + m.spent + (m.loans ?? 0);

type Live = { id: string; due: number | null };
export type Kingsley = {
  v: 1;
  seed: number;
  day: number;
  cash: number;
  profit: number;
  trust: number;
  know: number;
  farms: number;
  /** What one of the farms gets for each MWh under its CfD, in £ */
  cfd?: number;
  plant: boolean;
  plantOn: boolean;
  /** The day it's mended */
  plantBack: number;
  battery: boolean;
  homes: number;
  seats: Seat[];
  ideas: Idea[];
  /** A share of an offshore wind farm, and a battery park */
  sea?: boolean;
  park?: boolean;
  /** What's been got ready for a freeze */
  ready?: Measure[];
  /** Each day of the freeze, for the reckoning after it */
  cold?: ColdDay[];
  /** The year’s profit as the freeze began */
  chill?: number;
  /** What the exchange has taken a bank's word for, in £m, until the freeze is over */
  promised?: number;
  /** What’s on its way back next year, in £m */
  back?: number;
  /** Winter power sold ahead (or bought, if it's below nothing), what it was sold at on average, and last night's price */
  sold: number;
  soldAt: number;
  mark: number;
  traded: number;
  loan: number;
  /** What Ruth’s lent them out of her own pocket, in £m */
  ruth?: number;
  /** The day they were last warned that cash was short */
  low?: number;
  live: Live[];
  nextJob: number;
  answers: Record<string, Answer>;
  missed: string[];
  /** Numbers a job was built from, so it's the same job after a reload */
  facts: Record<string, number[]>;
  flags: string[];
  later: { day: number; flag: string }[];
  month: Month;
  months: Month[];
  news: { day: number; text: string }[];
  /** Things to stop the clock for */
  notices: string[];
  goal: number;
  /** The step of the tutorial they're on, if they're being shown round */
  lesson?: number | null;
  over: "sold" | "sacked" | "done" | null;
  /** What they were given on the first day, and a score somebody's sent them to beat, in £m */
  start?: StartKey;
  beat?: number;
  /** Everything the wind farms have made, in MWh */
  blown?: number;
  /** The last thing said over the tannoy, and which ones have been */
  said?: { day: number; text: string; had: number[] };
  /** How many times the cat and the sheep have been patted */
  pats?: number;
  /** The day the news last said what the exchange had paid or taken */
  settled?: number;
  /** What the other company's been allowed to have */
  rival?: { farms: number; homes: number };
};

export function newKingsley(seed: number, start: StartKey = "wind", beat?: number): Kingsley {
  const { day, news, set } = startOf({ start });
  const { winter } = year(seed)[day];
  return {
    v: 1,
    seed,
    cash: 20,
    profit: 0,
    trust: 50,
    know: 0,
    farms: 1,
    plant: false,
    plantOn: false,
    plantBack: 0,
    battery: false,
    homes: 0,
    seats: [],
    ideas: [],
    sold: 0,
    soldAt: 0,
    mark: winter,
    traded: 0,
    loan: 0,
    live: [],
    nextJob: day + 2,
    answers: {},
    missed: [],
    facts: {},
    flags: [],
    later: [],
    month: EMPTY,
    months: [],
    news: [{ day, text: news }],
    notices: ["hello"],
    goal: 0,
    lesson: null,
    over: null,
    blown: 0,
    ...set,
    ...(set.sold && { soldAt: winter }),
    day,
    start,
    beat,
  };
}

export function readKingsley(value: unknown): Kingsley | null {
  const s = value as Kingsley | null;
  return s?.v === 1 &&
    Number.isInteger(s.day) &&
    Number.isFinite(s.cash) &&
    Array.isArray(s.live) &&
    Array.isArray(s.notices) &&
    (s.start === undefined || isStart(s.start))
    ? { ...s, month: { ...EMPTY, ...s.month }, months: s.months.map((m) => ({ ...EMPTY, ...m })) }
    : null;
}

export const has = (s: Kingsley, what: Seat | Idea | "plant" | "battery" | "homes") =>
  what === "plant" || what === "battery"
    ? s[what]
    : what === "homes"
      ? s.homes > 0
      : (s.seats as string[]).includes(what) || (s.ideas as string[]).includes(what);
export const today = (s: Kingsley) => year(s.seed)[s.day];

const NEWS_KEPT = 12;
export const tell = (s: Kingsley, text: string): Kingsley => ({
  ...s,
  news: [{ day: s.day, text }, ...s.news].slice(0, NEWS_KEPT),
});
const trusted = (n: number) => Math.min(100, Math.max(0, n));

/** Money made or lost, on one line of the accounts. */
function book(s: Kingsley, line: Line, amount: number): Kingsley {
  return {
    ...s,
    cash: s.cash + amount,
    profit: s.profit + amount,
    month: { ...s.month, [line]: s.month[line] + amount },
  };
}
const spend = (s: Kingsley, amount: number): Kingsley => ({
  ...s,
  cash: s.cash - amount,
  month: { ...s.month, spent: s.month.spent - amount },
});

/** Cash that comes in without having been earned. */
export const borrow = (s: Kingsley, amount: number): Kingsley => ({
  ...s,
  cash: s.cash + amount,
  month: { ...s.month, loans: (s.month.loans ?? 0) + amount },
});

/** The better people already think of you, the harder it is to go up. */
const swayed = (s: Kingsley, by: number) =>
  trusted(s.trust + (by > 0 ? (by * (110 - s.trust)) / 55 : by));

/** An effect as the written tasks have them: profit is cash too, but cash isn't always profit. */
export function apply(s: Kingsley, e: Effect): Kingsley {
  const after = e.profit ? book(s, "other", e.profit) : s;
  return { ...(e.cash ? borrow(after, e.cash) : after), trust: swayed(s, e.trust ?? 0) };
}

/** The first day of each month */
const MONTHS = [0, 30, 61, 91, 122, 153, 183, 214, 244, 275, 306];
const WINTER_MOST = 600;

/* What there is to sell, and how much is spoken for */

const reach = (s: Kingsley) => FARM_MW * (has(s, "hub") ? 1.02 : 1);
/** What the wind farms make in a given wind, in MW. New turbines on the oldest one make 30% more. */
export const windMw = (s: Kingsley, wind: number) =>
  (s.farms + (has(s, "repower") && s.farms ? 0.3 : 0)) * reach(s) * wind +
  (s.sea ? SEA.mw * atSea(wind) : 0);
/** It's windier out there, and it's never quite still. */
export const atSea = (wind: number) => 0.16 + 0.84 * wind;
/** What the homes use on a given day, in MW. */
export const homesMw = (s: Kingsley, need: number) =>
  s.homes * HOMES_MW * need * (has(s, "smart") ? 0.88 : 1);

/* What there is on a given day, once the weather and anything that's been got ready are counted */

const braced = (s: Kingsley, m: Measure) => !!s.ready?.includes(m);
/** The wind that gets through to the blades. Ice stops them, unless somebody's seen to it. */
const blowing = (s: Kingsley, day: number) =>
  year(s.seed)[day].wind * (braced(s, "ice") ? (cold(day) ? 1.5 : 1.02) : 1);
export const windOn = (s: Kingsley, day: number) => windMw(s, blowing(s, day));
export const homesOn = (s: Kingsley, day: number) =>
  homesMw(s, year(s.seed)[day].need) * (braced(s, "lofts") ? (cold(day) ? 0.8 : 0.92) : 1);
/** What Firehill could make, in MW, with the gas it can get. */
export const gasOn = (s: Kingsley, day: number) =>
  s.plant && day >= s.plantBack
    ? PLANT_MW * (cold(day) ? (braced(s, "gas") ? BOOKED : RATION) : 1)
    : 0;
/** What there's a right to buy at a price agreed in the autumn. */
export const spareOn = (s: Kingsley, day: number) =>
  cold(day) && braced(s, "option") ? OPTION.mw : 0;

/** What a freezing, windless day would ask for, and what there'd be to give it. In MW. */
export function stillDay(s: Kingsley) {
  const owed = homesMw(s, 1.65) * (braced(s, "lofts") ? 0.8 : 1) + Math.max(0, s.sold);
  const wind = windMw(s, 0.08 * (braced(s, "ice") ? 1.5 : 1));
  const gas = gasOn(s, FREEZE + 1);
  const spare = spareOn(s, FREEZE + 1) + Math.max(0, -s.sold);
  return { owed, wind, gas, spare, short: owed - wind - gas - spare };
}

/** What the wind farms should average over the winter, in MW. */
export const windAhead = (s: Kingsley) => windMw(s, 0.43);
/** The part of it that a CfD has fixed the price of, in MW. */
export const fixedAhead = (s: Kingsley) => (s.cfd ? reach(s) * 0.43 : 0);
/** What the homes should use over the winter, in MW. */
export const homesAhead = (s: Kingsley) => homesMw(s, 1.24);
/** Wind that's got no price on it yet, in MW. Below nothing means more's been promised than the wind should make. */
export const open = (s: Kingsley) => windAhead(s) - fixedAhead(s) - homesAhead(s) - s.sold;
/** Power promised for the winter or on a CfD, and power that's coming: wind, and anything bought. In MW. */
const owed = (s: Kingsley) => fixedAhead(s) + homesAhead(s) + Math.max(0, s.sold);
export const coming = (s: Kingsley) => windAhead(s) + Math.max(0, -s.sold);
/** Promised, with nothing at all to keep the promise with */
export const NOTHING = 9.99;
/** The share of what's coming that's spoken for. */
export const covered = (s: Kingsley) =>
  coming(s) > 0 ? Math.min(NOTHING, owed(s) / coming(s)) : owed(s) > 0 ? NOTHING : 0;
/** How much the winter’s price moves in a day here, so that VaR’s beaten about one day in twenty. The tests hold it to that. */
const WINTER_VOL = 0.013;
/** What tomorrow could take off the value of the winter, on the worst day in twenty. */
export const varNow = (s: Kingsley) =>
  simpleVar(open(s) * hoursLeft(s.day), today(s).winter, WINTER_VOL) / 1e6;
export const VAR_LIMIT = 2;
/** How far the winter's price falls or rises on a bad day, in £. */
export const badDay = (s: Kingsley) => simpleVar(1, today(s).winter, WINTER_VOL);
/** What the exchange would ask for if the price rose by this much. */
export const marginFor = (s: Kingsley, rise: number) =>
  Math.max(0, (s.sold * hoursLeft(s.day) * rise) / 1e6);
/** What a move in the price would send to the exchange, or bring back from it, that night. */
export const swing = (s: Kingsley, by: number) => (Math.abs(s.sold) * hoursLeft(s.day) * by) / 1e6;
/** What a day costs before anything's earned. */
const dailyCosts = (s: Kingsley) =>
  (s.sea ? SEA.upkeep : 0) +
  (s.park ? PARK.upkeep : 0) +
  0.022 +
  0.05 * s.farms +
  (s.plant ? PLANT_UPKEEP : 0) +
  (s.battery ? 0.006 : 0) +
  s.seats.reduce((n, k) => n + SEATS[k].wage, 0) +
  s.loan * 0.0002;
/* Getting ready for the winter */

export const OPTION = { mw: 70, at: 150 };
export const MEASURES = {
  ice: {
    name: "Get the turbines ready for ice",
    who: "skye",
    cost: 1.2,
    does: "New seals, hot air for the blades and a very long brush. They make **half as much again in a freeze**, and 2% more the rest of the time.",
    suits: (s) => s.farms > 1,
  },
  gas: {
    name: "Book Firehill’s gas",
    who: "mark",
    cost: 2,
    does: `In a freeze everybody wants gas, so Firehill only gets enough to run at **${pct(RATION)}**. Pay to have some kept for it, and it’s **${pct(BOOKED)}**.`,
    suits: (s) => s.plant,
  },
  option: {
    name: "Buy an option",
    who: "kris",
    cost: 2,
    does: `The right to buy **${OPTION.mw} MW** at **£${OPTION.at}** on any day of a freeze. If power’s cheaper than that you tear it up, and all you’ve lost is what you paid. Word to know: [[option|Option]].`,
    suits: () => true,
  },
  letter: {
    name: "Get a letter of credit",
    who: "euan",
    cost: 0.4,
    does: "The exchange takes the bank’s word for **half** of what it asks for in a freeze, until the freeze is over. It won’t make you a penny. It stops you running out of them. Word to know: [[letterofcredit|Letter of credit]].",
    suits: (s) => s.sold > 0,
  },
  lofts: {
    name: "Lag some lofts",
    who: "fiona",
    cost: 0.7,
    does: "Your homes use **8% less** all winter and **20% less** in a freeze. Trust goes up by 5, as warm people are nicer.",
    suits: (s) => s.homes > 0,
  },
  fill: {
    name: "Save the battery for the cold",
    who: "isla",
    cost: 0.3,
    does: "It earns 5% less until the freeze, as it’s always kept nearly full. Then it earns **40% more**.",
    suits: (s) => s.battery,
  },
} as const satisfies Record<
  string,
  { name: string; who: Person; cost: number; does: string; suits: (s: Kingsley) => boolean }
>;
export type Measure = keyof typeof MEASURES;
export const MEASURE_KEYS = Object.keys(MEASURES) as Measure[];
/** The third of October, November, December and January, once the month's figures are out of the way. The later it's left, the dearer it gets. */
const PLAN_DAYS = [185, 216, 246, 277];
const DEARER = [1, 1.15, 1.35, 1.6];
const planning = (day: number) =>
  Math.max(
    0,
    PLAN_DAYS.findLastIndex((d) => d <= day),
  );
export const priceOf = (s: Kingsley, m: Measure) =>
  Math.round(MEASURES[m].cost * DEARER[planning(s.day)] * 10) / 10;
/** The three they can choose between this month. */
export const offered = (s: Kingsley): Measure[] =>
  shuffle(MEASURE_KEYS, random(hash(`${s.seed}:plan:${planning(s.day)}`)))
    .filter((m) => !braced(s, m) && MEASURES[m].suits(s))
    .slice(0, 3);
export function getReady(s: Kingsley, m: Measure): Kingsley {
  if (braced(s, m) || s.cash < priceOf(s, m)) return s;
  const paid = book(s, "other", -priceOf(s, m));
  return tell(
    { ...paid, ready: [...(s.ready ?? []), m], trust: m === "lofts" ? swayed(s, 5) : s.trust },
    `Ready for the winter: ${MEASURES[m].name.toLowerCase().replace("firehill", "Firehill")}.`,
  );
}

/** One day of the freeze. Power's in MW and money's in £m. */
export type ColdDay = {
  day: number;
  owed: number;
  wind: number;
  gas: number;
  spare: number;
  short: number;
  power: number;
  bought: number;
  profit: number;
  /** The year’s profit by that night */ total: number;
  exchange: number;
  cash: number;
  loan: number;
  /** Where the day’s profit came from */ by: Record<Line, number>;
};
/** When it's all over, and there's time to work out what happened */
const RECKONING = THAW + 3;

/** What's worth keeping in the bank: two weeks of costs, and enough for the price to go the wrong way by £10. */
export const cushion = (s: Kingsley) => dailyCosts(s) * 14 + swing(s, 10);
export const soldGain = (s: Kingsley) =>
  ((s.soldAt - today(s).winter) * s.sold * hoursLeft(s.day)) / 1e6;

/* The rules, and when they're checked */

export const SACKED = 15;
/** The least of the winter that Ruth wants covered: nothing in April, 60% by October. She never wants more than all of it. */
export const least = (day: number) => 0.6 * Math.min(1, day / WINTER);
export const wellCovered = (s: Kingsley, day: number) =>
  covered(s) >= least(day) && covered(s) <= 1;
/** How long before her first look Ruth says what she'll be looking for. */
const FAIR_WARNING = 21;
const RUTH_LOOKS = MONTHS.filter((d) => d > 100 && d < FREEZE);
/** The next day that Ruth looks at the cover, or null if she's finished for the winter. */
export const ruthLooks = (day: number) => RUTH_LOOKS.find((d) => d > day) ?? null;
const FORTNIGHT = 14;
/** The next day that Morag looks at the VaR, or null once the freeze is on and it's too late. */
export function moragLooks(day: number): number | null {
  const next = (Math.floor(day / FORTNIGHT) + 1) * FORTNIGHT;
  return next < FREEZE ? next : null;
}

/** The smallest deal that would put something right, in the tens that Trade deals in. Below nothing is a purchase, and null means no deal would do it. */
export function putRight(s: Kingsley, right: (s: Kingsley) => boolean): number | null {
  for (let mw = 0; mw <= WINTER_MOST; mw += 10) {
    const way = [mw, -mw].find(
      (by) => Math.abs(s.sold + by) <= WINTER_MOST && right({ ...s, sold: s.sold + by }),
    );
    if (way !== undefined) return way;
  }
  return null;
}

/* What the player can do */

const canBuy = (s: Kingsley, cost: number) => s.cash >= cost;
export const gap = (s: Kingsley) => (has(s, "proxy") ? 0.3 : 0.6);

/** Sells winter power, or buys it if `mw` is below nothing. It starts out worth what it cost, less half the gap between the prices. */
export function deal(s: Kingsley, mw: number): Kingsley {
  if (!has(s, "desk") || Math.abs(s.sold + mw) > WINTER_MOST) return s;
  const price = today(s).winter;
  const hours = hoursLeft(s.day);
  const sold = s.sold + mw;
  const shrinks = s.sold * mw < 0;
  // Dealing against what's there takes the gain or loss on that much of it
  const closed = shrinks ? Math.sign(s.sold) * Math.min(Math.abs(s.sold), Math.abs(mw)) : 0;
  const taken = ((s.soldAt - price) * closed * hours) / 1e6;
  const cost = (Math.abs(mw) * (gap(s) / 2) * hours) / 1e6;
  const soldAt = shrinks
    ? s.sold * sold > 0
      ? s.soldAt
      : price
    : (s.sold * s.soldAt + mw * price) / sold;
  const next = book(s, "hedge", taken - cost);
  // The gain's already been paid, a day at a time, as margin
  return {
    ...next,
    cash: next.cash - taken,
    month: { ...next.month, margin: next.month.margin - taken },
    sold,
    soldAt,
    mark: price,
    traded: s.traded + 1,
  };
}

export type Buy = Seat | Idea | "farm" | "plant" | "battery" | "homes" | "sea" | "park";
export const costOf = (s: Kingsley, what: Buy): number =>
  what === "farm"
    ? (FARM_COSTS[s.farms] ?? 0)
    : what === "plant"
      ? PLANT_COST
      : what === "battery"
        ? BATTERY_COST
        : what === "sea"
          ? SEA.cost
          : what === "park"
            ? PARK.cost
            : what === "homes"
              ? HOMES_COST
              : what in SEATS
                ? SEATS[what as Seat].cost
                : what in IDEAS && "fee" in IDEAS[what as Idea]
                  ? (IDEAS[what as Idea] as { fee: number }).fee
                  : 0;

/** The last farm's the dearest, and the board has to agree to it however it's come by. */
export const needsBoard = (s: Kingsley) => s.farms === MAX_FARMS - 1 && !has(s, "board");
/** Nothing that's bought in the last fortnight would have time to do any good */
const LAST_ORDERS = DAYS - 14;

/** Why it can't be bought, or null if it can. */
export function blocked(s: Kingsley, what: Buy): string | null {
  if (what === "farm" && s.farms >= MAX_FARMS) return "All built";
  if (
    (what === "plant" && s.plant) ||
    (what === "battery" && s.battery) ||
    (what === "sea" && s.sea) ||
    (what === "park" && s.park) ||
    (what in SEATS && has(s, what as Seat)) ||
    (what in IDEAS && has(s, what as Idea))
  ) {
    return "Done";
  }
  if (what === "homes" && s.homes >= MAX_HOMES) return "That’s as many as you can look after";
  if (what === "homes" && s.trust < homesTrust(s.homes)) {
    return `Needs trust of ${homesTrust(s.homes)}`;
  }
  if (
    s.day >= LAST_ORDERS &&
    (what === "farm" ||
      what === "plant" ||
      what === "battery" ||
      what === "homes" ||
      what === "sea" ||
      what === "park")
  ) {
    return "Too late for this winter";
  }
  if ((what === "farm" && needsBoard(s)) || (what === "sea" && !has(s, "board"))) {
    return "Needs the boardroom";
  }
  if (what === "park" && !s.battery) return "Needs the battery first";
  if (what in IDEAS) {
    const { needs, know } = IDEAS[what as Idea];
    if (needs === "homes" && !s.homes) return "Needs some homes";
    if (what === "repower" && !s.farms) return "Needs a wind farm";
    if (needs && !has(s, needs)) {
      return `Needs the ${needs in SEATS ? SEATS[needs as Seat].name.toLowerCase() : needs === "plant" ? "gas plant" : needs}`;
    }
    if (s.know < know) return `Needs ${know} know-how`;
  }
  if (what === "village" && s.trust >= 95) return "They like you plenty already";
  if (what === "bands" && ruthLooks(s.day) === null) return "Ruth’s done checking";
  if (what === "facility" && s.loan > 0) return "You owe a bank already";
  if (s.ruth && what !== "facility" && costOf(s, what) > 0) return "Pay Ruth back first";
  if (drawn(s) && BIG.has(what)) return "Pay the bank back first";
  return canBuy(s, costOf(s, what)) ? null : "Not enough cash";
}

/** Whoever looks after it says hello, the first time. Morag goes straight on to the VaR. */
function greeted(s: Kingsley, what: Buy): Kingsley {
  if (what === "risk") return explain(s, "var");
  if (what in IDEAS || s.flags.includes(`met:${what}`) || (what === "homes" && s.homes > 0)) {
    return s;
  }
  return { ...s, flags: [...s.flags, `met:${what}`], notices: [...s.notices, `meet:${what}`] };
}

const OPENED: Record<Exclude<Buy, Idea>, string> = {
  farm: "A new wind farm’s turning.",
  plant: "Firehill is yours. Mark Doolan comes with it, and so does the bill for looking after it.",
  battery: "The battery’s switched on. It fills up when power’s cheap and empties when it’s dear.",
  homes: "Another 50,000 homes have joined Kingsley.",
  sea: "Kingsley’s got a share of Thistle Bank, twelve miles out. Skye’s bought a bigger flask.",
  park: "The battery park’s switched on. It hums a bit. Isla says it’s in B flat.",
  desk: "Kris Wilson and his traders have moved in. You can sell the winter ahead now.",
  office: "Priya Craigen has started in the middle office. She’s already found something.",
  risk: "Morag Hardie and Dev Balatoni have started. You can see what you could lose now.",
  board: "The boardroom’s open. Euan Lawless has the banks’ phone numbers.",
};

export function buy(s: Kingsley, what: Buy): Kingsley {
  if (blocked(s, what)) return s;
  const paid = greeted(spend(s, costOf(s, what)), what);
  if (what in IDEAS) {
    const idea = what as Idea;
    const trust = idea === "calls" ? 6 : idea === "village" ? 10 : idea === "matching" ? 3 : 0;
    return tell(
      {
        ...paid,
        know: s.know - IDEAS[idea].know,
        ideas: [...s.ideas, idea],
        trust: swayed(s, trust),
      },
      `New idea in use: ${IDEAS[idea].name.toLowerCase()}.`,
    );
  }
  const place = what as Exclude<Buy, Idea>;
  const built =
    place === "farm"
      ? { farms: s.farms + 1 }
      : place === "plant"
        ? { plant: true }
        : place === "battery"
          ? { battery: true }
          : place === "sea"
            ? { sea: true }
            : place === "park"
              ? { park: true }
              : place === "homes"
                ? { homes: s.homes + 1 }
                : { seats: [...s.seats, place], nextJob: Math.min(s.nextJob, s.day + 2) };
  return tell({ ...paid, ...built }, OPENED[place]);
}

/** A wind farm that was bought at a price of its own. */
export const addFarm = (s: Kingsley, cost: number): Kingsley => ({
  ...greeted(spend(s, cost), "farm"),
  farms: s.farms + 1,
});

/** The facility's for getting through a bad week. The banks won't have it spent on building, or whoever drew it on the first day would win every time. */
export const drawn = (s: Kingsley) => s.loan > 0 && has(s, "facility");
const BIG = new Set<Buy>(["farm", "plant", "battery", "sea", "park"]);
export const canRepay = (s: Kingsley) => drawn(s) && s.cash >= s.loan + 1;
export const repay = (s: Kingsley): Kingsley =>
  canRepay(s)
    ? tell(
        { ...borrow(s, -s.loan), loan: 0 },
        "Kingsley’s paid its banks back. Euan’s framed the receipt.",
      )
    : s;
export function draw(s: Kingsley): Kingsley {
  if (!has(s, "facility") || s.loan > 0) return s;
  return tell(
    { ...borrow(s, FACILITY), loan: FACILITY },
    `Kingsley has drawn £${FACILITY}m from its banks.`,
  );
}

/* The day itself */

/** What yesterday's decisions come to, a day or a month on. */
const COMES_OF: Record<string, { days: number; text: string; effect: Effect; out?: number }> = {
  stopped: {
    days: 3,
    text: "The gas plant’s bearing has been changed. It took three days and £0.3m.",
    effect: { profit: -0.3, trust: 3 },
  },
  nursed: {
    days: 24,
    text: "The bearing you ran on has gone, and taken the shaft with it. Insurance paid for some. £9m wasn’t covered.",
    effect: { profit: -9 },
    out: 40,
  },
  published: {
    days: 9,
    text: "The regulator looked at how the outage was announced, and had no questions.",
    effect: { trust: 3 },
  },
  tipped: {
    days: 14,
    text: "The regulator has fined Kingsley £2m. The desk traded on the outage before the market knew.",
    effect: { trust: -12, profit: -2 },
  },
  "checked-bank": {
    days: 2,
    text: "The new bank details were a fraud. The £4.2m stayed where it was.",
    effect: { trust: 3 },
  },
  "paid-fraud": {
    days: 2,
    text: "The £4.2m went to a fraudster, and it isn’t coming back.",
    effect: { profit: -4.2, trust: -6 },
  },
  reported: {
    days: 3,
    text: "Catriona says she likes hearing bad news early. She’s told the board so.",
    effect: { trust: 5 },
  },
  held: {
    days: 6,
    text: "It’s come out that a limit was broken and nobody was told for a day.",
    effect: { trust: -8 },
  },
  copied: {
    days: 20,
    text: "The desk’s own figure was wrong for three weeks, and Risk had been copying it.",
    effect: { trust: -5, profit: -0.6 },
  },
  independent: {
    days: 20,
    text: "The risk team’s own sums caught an error in the desk’s position. It was put right by lunch.",
    effect: { trust: 3 },
  },
};
export const remember = (s: Kingsley, flag: string): Kingsley => ({
  ...s,
  flags: [...s.flags, flag],
  plantBack: flag === "stopped" ? s.day + COMES_OF.stopped.days : s.plantBack,
  later: flag in COMES_OF ? [...s.later, { day: s.day + COMES_OF[flag].days, flag }] : s.later,
});

const HEADLINES: Record<number, string> = {
  14: "Greenwatt Morton say they’ll be twice our size by February. We’ll see.",
  36: "Nine in ten people like wind farms, says a survey. The tenth was holding an umbrella.",
  52: "Clydro have said sorry about the puddle.",
  60: "Mild and calm. Forecasters expect a quiet summer for prices.",
  81: "It’s the longest day of the year. The solar farms are being unbearable about it.",
  88: "Ron the office cat has been found asleep on the server. It’s the warmest seat in the building.",
  104: "St Mirrenergy have switched on a wind farm in the hills above Paisley. Ruth’s sent a card. The more the merrier.",
  107: "It’s the Glasgow Fair, so it’s raining. Clydro are thrilled.",
  120: "Norway starts its summer maintenance. Gas is a bit dearer.",
  139: "Greenwatt Morton have launched an app that tells you if it’s windy. So does a window.",
  150: "Hedging season: big suppliers are buying their winter power now.",
  171: "Dunfirmline have promised to supply firm power, firmly.",
  [WINTER]: "Winter’s here. What you’ve sold ahead is being delivered, a day at a time.",
  205: "Everyone’s in red and yellow today. Ruth says there’s a match on, and nobody’s to book a meeting after two.",
  207: "The clocks went back, so today’s got 25 hours in it. The turbines got paid for all of them.",
  232: "The wind’s dropped right across Britain, and could stay down for a week.",
  239: "The wind’s back, and power’s cheaper already.",
  245: "Shops are busy, turbines are turning, and nobody’s talking about power prices.",
  268: "Happy Christmas! Power use jumped at two o’clock. It’s thought to be sprouts.",
  275: "Happy New Year! Forecasters are watching the cold air over Scandinavia.",
  292: "Gas stores in Europe are down to two-fifths full, which is low for January.",
  299: "It’s Burns Night. Someone’s addressed the haggis, and it’s been put through to accounts.",
  [FREEZE - 8]: "Snow showers in Aberdeen, and supermarkets are out of de-icer.",
  [FREEZE]: "The freeze is here. The wind’s gone, and power’s dearer by the hour.",
  [FREEZE + 5]:
    "The grid’s asked big factories to use less this evening. One’s sent everybody home with a blanket.",
  [THAW]:
    "The wind’s back! Turbines are flat out from Shetland to Cornwall, and prices are tumbling.",
};

/** When it looks as if it's over, and isn't */
const TWICE: Record<number, string> = {
  [FREEZE + 4]:
    "It’s three degrees and people are in shorts. Forecasters say it isn’t over, and nobody’s listening.",
  [FREEZE + 5]: "It’s nearly pleasant out. The ice cream van’s been seen in Maryhill.",
  [FREEZE + 7]: "It’s back, and it’s worse. The ice cream van’s stuck.",
};

/** They're paid about what they'd have made, so it's the same day's money either way. */
const FULL =
  "What a wind! But the wires south are full, so the grid’s paying some wind farms to turn down.";

/** What the wind's earning today, in £, with any CfD counted. */
export function windToday(s: Kingsley): number {
  const { power } = today(s);
  return (
    24 * (windOn(s, s.day) * power + (s.cfd ? reach(s) * blowing(s, s.day) * (s.cfd - power) : 0))
  );
}

const START_COST = 0.04;
/** What the plant gets on top of the day’s average, by running in the dearest hours, in £/MWh */
const EVENINGS = 2;
/** The least the exchange has to move for it to be news, in £m, and how many days before it's news again */
const WORTH_SAYING = 0.4;
const SAID_AGAIN = 7;
function overnight(s: Kingsley, paid: number, moved: number) {
  const by =
    Math.abs(moved) >= 1
      ? `£${Math.round(Math.abs(moved))}`
      : `${Math.round(Math.abs(moved) * 100)}p`;
  const amount = `£${Math.abs(paid).toFixed(1)}m`;
  return `Winter power went ${moved > 0 ? "up" : "down"} ${by} overnight, so the exchange ${paid < 0 ? `took ${amount} from` : `paid ${amount} to`} you on the winter you’ve ${s.sold > 0 ? "sold" : "bought"}.`;
}
/** Stops the clock to explain a rule, the first time it matters. */
const explain = (s: Kingsley, rule: "cover" | "var"): Kingsley =>
  s.flags.includes(`told:${rule}`)
    ? s
    : { ...s, flags: [...s.flags, `told:${rule}`], notices: [...s.notices, rule] };
/** One day's trading, and everything that happens overnight. */
export function tick(was: Kingsley): Kingsley {
  if (was.over) return was;
  let s = was;
  const y = year(s.seed);
  const now = y[s.day];
  const luck = random(hash(`${s.seed}:day:${s.day}`));
  const worth = (mw: number, price: number) => (mw * 24 * price) / 1e6;

  // Power
  const freezing = cold(s.day);
  const before = s;
  const made = windOn(s, s.day);
  s = { ...s, blown: (s.blown ?? 0) + made * 24 };
  s = book(s, "wind", worth(made, now.power) - worth(made, 1) * (has(s, "forecast") ? 1.7 : 3.4));
  if (s.cfd) s = book(s, "cfd", worth(reach(s) * blowing(s, s.day), s.cfd - now.power));
  const spark = now.spark + EVENINGS + (has(s, "quick") ? 1 : 0);
  const on = s.plant && s.day >= s.plantBack && spark > 0;
  const gas = on ? gasOn(s, s.day) : 0;
  if (on) s = book(s, "plant", worth(gas, spark) - (s.plantOn ? 0 : START_COST));
  s = { ...s, plantOn: on };
  if (s.battery) {
    s = book(
      s,
      "battery",
      ((BATTERY_MWH * (has(s, "bigger") ? 1.5 : 1) + (s.park ? PARK.mwh : 0)) *
        now.spread *
        BATTERY_KEEPS *
        (braced(s, "fill") ? (freezing ? 1.4 : 0.95) : 1)) /
        1e6,
    );
  }
  const need = homesOn(s, s.day);
  if (s.homes) s = book(s, "homes", worth(need, TARIFF - now.power));
  // Nobody uses the right to buy when it's going for less
  const spare = now.power > OPTION.at ? spareOn(s, s.day) : 0;
  if (spare) s = book(s, "hedge", worth(spare, now.power - OPTION.at));
  s = book(s, "costs", -dailyCosts(s));

  let paid = 0;
  // Hedges: today's part is settled, and the rest is valued at tonight's price
  if (s.sold) {
    const delivers = s.day >= WINTER;
    const settled = delivers ? worth(s.sold, s.soldAt - now.power) : 0;
    const inCash = delivers ? worth(s.sold, s.mark - now.power) : 0;
    const tonight = y[s.day + 1].winter;
    const margin = (s.sold * hoursLeft(s.day + 1) * (s.mark - tonight)) / 1e6;
    s = book(s, "hedge", settled);
    // With a letter of credit, half of what the exchange wants in a freeze waits until it's over
    const waits = freezing && braced(s, "letter") ? margin / 2 : 0;
    const only = inCash - settled + margin - waits;
    s = {
      ...s,
      promised: (s.promised ?? 0) + waits,
      cash: s.cash + only,
      month: { ...s.month, margin: s.month.margin + only },
    };
    paid = margin - waits;
  }
  if (s.promised && !cold(s.day + 1)) {
    s = {
      ...s,
      cash: s.cash + s.promised,
      month: { ...s.month, margin: s.month.margin + s.promised },
      promised: 0,
    };
  }
  if (freezing) {
    const owed = need + Math.max(0, s.sold);
    const short = Math.max(0, owed - made - gas - spare - Math.max(0, -s.sold));
    s = {
      ...s,
      cold: [
        ...(s.cold ?? []),
        {
          day: s.day,
          owed,
          wind: made,
          gas,
          spare,
          short,
          power: now.power,
          bought: worth(short, now.power),
          profit: s.profit - before.profit,
          total: s.profit,
          exchange: paid,
          cash: s.cash,
          loan: s.loan,
          by: Object.fromEntries(LINE_KEYS.map((k) => [k, s.month[k] - before.month[k]])) as Record<
            Line,
            number
          >,
        },
      ],
    };
  }
  s = { ...s, day: s.day + 1, mark: y[s.day + 1].winter };

  // What's come of earlier decisions
  for (const l of s.later.filter((x) => x.day <= s.day)) {
    const { text, effect, out } = COMES_OF[l.flag];
    s = tell(apply(s, effect), text);
    if (out) s = { ...s, plantBack: s.day + out };
  }
  s = { ...s, later: s.later.filter((x) => x.day > s.day) };

  // Without a middle office, some deals go wrong and nobody notices
  if (s.traded && !has(s, "office") && s.day % 17 === 0) {
    const lost = 0.2 + luck() * 0.5;
    s = tell(
      book(s, "other", -lost),
      `A deal was booked the wrong way round, and it cost £${lost.toFixed(1)}m to put right. A middle office would have caught it.`,
    );
  }
  // Nobody's marked down for a rule they haven't been told
  if (
    s.flags.includes("told:var") &&
    has(s, "risk") &&
    moragLooks(s.day - 1) === s.day &&
    varNow(s) > VAR_LIMIT
  ) {
    s = tell(
      { ...s, trust: trusted(s.trust - 1) },
      `Morag has reported you over your VaR limit: £${varNow(s).toFixed(1)}m against £${VAR_LIMIT}m. That’s cost you 1 trust.`,
    );
  }
  if (has(s, "risk")) s = explain(s, "var");
  if (y[s.day].full && s.farms) s = tell(s, FULL);
  if (
    Math.abs(paid) >= WORTH_SAYING &&
    s.day - (s.settled ?? -SAID_AGAIN) >= SAID_AGAIN &&
    s.day < FREEZE - 9
  ) {
    s = { ...tell(s, overnight(s, paid, s.mark - was.mark)), settled: s.day };
  }
  // The first time it's a lot, the clock stops for it
  if (
    paid < 0 &&
    dealsCash(s.month) < -WORTH_SAYING &&
    !s.flags.includes("told:cash") &&
    s.day < FREEZE - 9
  ) {
    s = { ...s, flags: [...s.flags, "told:cash"], notices: [...s.notices, "cash"] };
  }
  // And the first time the homes cost more than they pay
  if (s.homes && now.power > TARIFF + 4 && !s.flags.includes("told:homes") && s.day < FREEZE - 9) {
    s = {
      ...tell(
        s,
        `Power’s £${Math.round(now.power)} today and your homes pay £${TARIFF}, so you’re losing money on them. ${s.farms ? "Your wind’s earning more, though." : "Some wind of your own would help."}`,
      ),
      flags: [...s.flags, "told:homes"],
    };
  }
  const headline =
    freezeOf(s.seed) === "twice" ? (TWICE[s.day] ?? HEADLINES[s.day]) : HEADLINES[s.day];
  if (headline) s = tell(s, headline);

  if (s.cash < 0 && has(s, "facility") && !s.loan) s = draw(s);
  if (s.cash < 0 && !s.flags.includes("rescued")) s = rescued(s);
  if (s.cash < 0) return { ...s, over: "sold", live: [], notices: ["end"] };
  if (s.trust < SACKED) return { ...s, over: "sacked", live: [], notices: ["end"] };
  if (s.ruth && s.cash > s.ruth + cushion(s) + 4) {
    s = tell(
      { ...borrow(s, -s.ruth), ruth: undefined },
      `Kingsley’s paid Ruth back her £${s.ruth}m. The boat’s back on.`,
    );
  }
  if (
    short(s) &&
    s.day - (s.low ?? -WARN_AGAIN) >= WARN_AGAIN &&
    s.day < FREEZE - 9 &&
    !s.notices.some((n) => n === "cash" || n === "rescued")
  ) {
    s = { ...s, low: s.day, notices: [...s.notices, "low"] };
  }
  if (has(s, "desk")) {
    const cover = covered(s);
    const looks = ruthLooks(s.day);
    if (
      s.flags.includes("told:cover") &&
      ruthLooks(s.day - 1) === s.day &&
      !wellCovered(s, s.day)
    ) {
      s = tell(
        { ...s, trust: trusted(s.trust - 3) },
        `${cover < least(s.day) ? `Only ${pct(cover)} of the winter’s covered, and Ruth wanted ${pct(least(s.day))}.` : cover >= NOTHING ? "Ruth’s asking where the homes’ winter power is coming from. You haven’t bought any, and you don’t make any." : `Ruth’s asking why you’ve promised ${pct(cover)} of the power you’ve got coming.`} That’s cost you 3 trust.`,
      );
    } else if (s.farms && ruthLooks(s.day - 1) === s.day && wellCovered(s, s.day)) {
      s = tell(
        book(s, "costs", lenders(s) * s.farms),
        `${pct(cover)} of the winter’s covered, so the lenders have taken £${(lenders(s) * s.farms).toFixed(1)}m off this month’s payments.`,
      );
    }
    if (looks && looks - s.day <= FAIR_WARNING) s = explain(s, "cover");
    if (
      looks &&
      looks - s.day === 7 &&
      has(s, "bands") &&
      !wellCovered(s, looks) &&
      !s.notices.includes("cover")
    ) {
      s = { ...s, notices: [...s.notices, "warned"] };
    }
  }
  if (s.day === FREEZE) s = { ...s, chill: s.profit };
  if (PLAN_DAYS.includes(s.day) && offered(s).length) s = { ...s, notices: [...s.notices, "plan"] };
  if (s.day === RECKONING && s.cold?.length) s = { ...s, notices: [...s.notices, "thawed"] };
  if (isFirst(s.day)) {
    s = {
      ...s,
      months: [...s.months, s.month],
      month: EMPTY,
      notices: [...s.notices, `month:${s.months.length}`],
    };
  }
  if (s.day >= DAYS) return { ...s, over: "done", live: [], notices: [...s.notices, "end"] };
  return s;
}

/** What the lenders take off the month's payments on each wind farm if the winter's well covered, in £m. It's more if somebody's watching the risk. */
export const lenders = (s: Kingsley) => (has(s, "risk") ? 0.9 : 0.6);
const LENT = 10;
/** The first time there's no money left, Ruth finds some. She only does it once. */
function rescued(s: Kingsley): Kingsley {
  const lent = Math.max(LENT, Math.ceil(LENT - s.cash));
  return tell(
    {
      ...borrow(s, lent),
      ruth: lent,
      trust: trusted(s.trust - 6),
      flags: [...s.flags, "rescued"],
      notices: [...s.notices, "rescued"],
    },
    `Kingsley ran out of cash. Ruth’s lent it £${lent}m of her own.`,
  );
}
const WARN_AGAIN = 21;
/** Whether a bad few weeks could empty the bank. */
const short = (s: Kingsley) => s.cash < cushion(s) * 0.7;

/** The name of a company's nth month, and whether there's another after it. */
export const monthName = (s: Kingsley, n: number) =>
  monthOf(MONTHS[MONTHS.indexOf(startOf(s).day) + n]);
export const isLast = (s: Kingsley, n: number) =>
  MONTHS.indexOf(startOf(s).day) + n >= MONTHS.length - 1;

/** What the wind farms did for everyone else: homes they'd have kept going for a year, and tonnes of CO2 a gas plant would have made instead. */
export const good = (s: Kingsley) => ({
  homes: ((s.blown ?? 0) * 1000) / CAP.kwh,
  co2: (s.blown ?? 0) * POWER_CO2,
});

/* How it ends */

const built = (s: Kingsley) =>
  s.farms * 12 +
  (has(s, "repower") ? 3 : 0) +
  (s.plant ? 12 : 0) +
  (s.battery ? 6 : 0) +
  (has(s, "bigger") ? 2 : 0) +
  (s.sea ? SEA.worth : 0) +
  (s.park ? PARK.worth : 0) +
  s.homes * 2;
/** What Kingsley would fetch, in £m. Whatever it owes comes off all of it, so nobody can borrow, build and forget the loan. */
export const value = (s: Kingsley) =>
  Math.max(
    0,
    s.cash + (s.promised ?? 0) + (s.back ?? 0) - s.loan - (s.ruth ?? 0) + built(s) + s.trust * 0.4,
  );

export function endingOf(s: Kingsley): { title: string; text: string } {
  if (s.over === "sold") {
    const why =
      s.sold > 0 && s.day >= FREEZE - 4
        ? "The hedges would have come good in the end. But the exchange wanted its money by noon, and there wasn’t any."
        : "The bills came in faster than the money did.";
    return {
      title: "Kingsley has been sold",
      text: `${why} A bigger company has bought it for a pound and its debts. They’re keeping the name on the vans.`,
    };
  }
  if (s.over === "sacked") {
    return {
      title: "Ruth’s taken the keys back",
      text: "The customers, the banks and the regulator had all stopped returning your calls. Ruth’s going to run it herself for a while. She was very nice about it, which was worse.",
    };
  }
  if (s.trust < 45) {
    return {
      title: "The lights stayed on",
      text: "Kingsley got through the winter with money in the bank and very few friends. The regulator’s letter runs to nine pages, and Ruth would like you to draft the reply.",
    };
  }
  if (value(s) < startOf(s).best || s.trust < 75) {
    return {
      title: "Kingsley came through",
      text: "The wind picked up, prices fell by a third because of it, and everyone was paid. The customers barely noticed, which is what a power company’s for.",
    };
  }
  if (value(s) >= startOf(s).legend) {
    return {
      title: "They’ll be singing about this one",
      text: "There’s talk of a statue. It’d be of the turbine, but you’d be allowed to stand next to it. Three bigger companies have asked how you did it, and Ruth’s told them it was mostly the biscuits.",
    };
  }
  return {
    title: "Kingsley came through, and people noticed",
    text: "Two of the banks have rung with better terms. Ofgem has asked if you’d write up how it was done. Ruth has said you would.",
  };
}
