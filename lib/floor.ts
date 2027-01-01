import { hash, normal, random } from "@/lib/random";
import { DAILY_VOL, correlated, legsVar, mean, percentile, type Legs } from "@/lib/risk";
import { CPS, POWER_CO2, thermsFor, SEASON_HOURS } from "@/lib/units";

/*
 * The trading floor: one delivery period, traded in steps up to delivery. All
 * prices here are in £ for each MWh of power, so gas is the cost of the gas in
 * it and carbon the cost of the allowances. Positions are in MW of power, or
 * the gas or carbon that goes with that much.
 */
export type ScenarioKey = "wind" | "plant" | "desk";
export type Leg = keyof Legs;
export const LEGS: Record<Leg, { name: string; native: (mw: number, hours: number) => string }> = {
  power: { name: "Power", native: (mw) => `${mw} MW` },
  gas: {
    name: "Gas",
    native: (mw, hours) =>
      `${Math.round(thermsFor(mw * hours) / (hours / 24) / 100) / 10}k therms a day`,
  },
  carbon: {
    name: "Carbon",
    native: (mw, hours) => `${Math.round((mw * hours * POWER_CO2) / 100) / 10}kt`,
  },
};
export const LEG_KEYS = Object.keys(LEGS) as Leg[];

export type Scenario = {
  key: ScenarioKey;
  title: string;
  tag: string;
  brief: string[];
  product: string;
  hours: number;
  steps: number;
  step: "month" | "day";
  /** Trading days in each step */
  days: number;
  start: Legs;
  /** What the business owns or owes, in MW. A plant only runs if it pays */
  asset: { mw: number; runs: "always" | "if it pays" } | null;
  sizes: number[];
  /** How far a hedge should have got by each step, as shares of the asset */
  band?: (step: number) => [number, number];
  varLimit?: number;
  stop?: number;
};

const START: Legs = { power: 134, gas: 97, carbon: 25.5 };
/** Carbon Price Support for each MWh of power. A cost, but not one that can be traded */
const SUPPORT = CPS * POWER_CO2;

export const SCENARIOS: Record<ScenarioKey, Scenario> = {
  wind: {
    key: "wind",
    title: "Sell the wind",
    tag: "Hedge a wind farm’s winter over twelve months",
    brief: [
      "You have a wind farm that should average **250 MW** over Win-27. Delivery’s a year off. Each month you can sell some ahead, or wait.",
      "Sell [[baseload|power]] and the price is fixed, but it’s thinly traded and costs more to deal in. Sell [[nbp|gas]] and [[uka|carbon]] together instead and it’s cheaper, but you’re left with the [[cleanspark|spark spread]]. That’s a [[proxy|proxy hedge]].",
      "Keep your [[hedgeratio|hedge ratio]] inside the band, and watch [[par|Profit at Risk]] fall as you go. Sell more than the wind delivers and you’ll be buying it back.",
    ],
    product: "Win-27",
    hours: SEASON_HOURS,
    steps: 12,
    step: "month",
    days: 21,
    start: START,
    asset: { mw: 250, runs: "always" },
    sizes: [10, 25, 50],
    band: (s) => [Math.max(0, 0.065 * s - 0.05), Math.min(1, 0.2 + 0.065 * s)],
  },
  plant: {
    key: "plant",
    title: "Lock in the spark",
    tag: "Hedge a gas plant that only runs if it pays",
    brief: [
      "You run a **400 MW** gas plant. It makes money when power’s worth more than its gas and carbon: the [[cleanspark|clean spark spread]].",
      "To lock the spread in, **sell power and buy gas and carbon** in equal amounts. Do one without the others and you haven’t hedged. You’ve taken a position.",
      "At delivery the plant runs only if the spread is positive. If you’ve locked in a good one and it goes negative, you leave the plant off, unwind the hedge and keep the money. That’s [[swing|optionality]].",
    ],
    product: "Win-27",
    hours: SEASON_HOURS,
    steps: 12,
    step: "month",
    days: 21,
    start: { ...START, power: 139 },
    asset: { mw: 400, runs: "if it pays" },
    sizes: [25, 50, 100],
  },
  desk: {
    key: "desk",
    title: "The trading desk",
    tag: "Twenty days, a VaR limit and a stop-loss",
    brief: [
      "No wind farm this time, only a small [[prop|trading book]]. You start flat and have **twenty days** to make money on Win-27.",
      "Each day has a forecast of what might move tomorrow, with rough odds. The odds are honest but thin, and every trade costs you the [[bidoffer|bid-offer]].",
      "Stay under **£1.5m** of [[var|VaR]]. Lose **£2m** and you hit the [[stoploss|stop-loss]]: the book’s closed. Risk is watching. You know what they’re like.",
    ],
    product: "Win-27",
    hours: SEASON_HOURS,
    steps: 20,
    step: "day",
    days: 1,
    start: START,
    asset: null,
    sizes: [10, 25, 50],
    varLimit: 1.5e6,
    stop: 2e6,
  },
};

type News = { text: string; lean: Partial<Legs>; odds: number };
/** What's in the wind. `lean` is the move if it comes true, as a share of the price; it comes true `odds` of the time, and most of it reverses if not. */
const NEWS: News[] = [
  {
    text: "Forecasters see a cold spell building over Scandinavia.",
    lean: { power: 0.045, gas: 0.05, carbon: 0.01 },
    odds: 0.6,
  },
  {
    text: "Norwegian maintenance may overrun. The operator is due to say.",
    lean: { power: 0.035, gas: 0.045 },
    odds: 0.55,
  },
  {
    text: "Three LNG cargoes are heading for Milford Haven, if Asia doesn’t outbid us.",
    lean: { power: -0.035, gas: -0.045 },
    odds: 0.6,
  },
  {
    text: "Mild, wet and windy for the next fortnight, says the Met Office.",
    lean: { power: -0.045, gas: -0.035, carbon: -0.01 },
    odds: 0.6,
  },
  {
    text: "Talk that a nuclear reactor will be back late from its outage.",
    lean: { power: 0.04, gas: 0.01, carbon: 0.01 },
    odds: 0.6,
  },
  { text: "A new interconnector may start early.", lean: { power: -0.04 }, odds: 0.55 },
  {
    text: "Ministers are said to be close to a carbon deal with Brussels.",
    lean: { carbon: 0.07, power: 0.012 },
    odds: 0.55,
  },
  {
    text: "Weak factory figures. Analysts expect less demand for allowances.",
    lean: { carbon: -0.055, power: -0.01, gas: -0.01 },
    odds: 0.6,
  },
  {
    text: "European gas stores are filling faster than usual.",
    lean: { power: -0.03, gas: -0.04 },
    odds: 0.55,
  },
  { text: "Nothing much about. Brokers say it’s quiet.", lean: {}, odds: 1 },
];

export type Move = { step: number; prices: Legs; news: News; came: boolean | null };
export type Trade = {
  step: number;
  leg: Leg;
  mw: number;
  at: number;
  cost: number;
  ticket: number;
};
export type Game = {
  scenario: ScenarioKey;
  seed: number;
  step: number;
  trades: Trade[];
  ended: boolean;
};

export const newGame = (scenario: ScenarioKey, seed: number): Game => ({
  scenario,
  seed,
  step: 0,
  trades: [],
  ended: false,
});

export function readGame(value: unknown): Game | null {
  const v = value as Game | null;
  return v &&
    v.scenario in SCENARIOS &&
    Number.isInteger(v.step) &&
    Number.isFinite(v.seed) &&
    Array.isArray(v.trades)
    ? v
    : null;
}

const newsAt = (seed: number, step: number) =>
  NEWS[Math.floor(random(hash(`${seed}:news:${step}`))() * NEWS.length)];

/** Every price from the start to `step`. The same seed always gives the same market, whatever the player does. */
export function path(game: Pick<Game, "scenario" | "seed" | "step">): Move[] {
  const s = SCENARIOS[game.scenario];
  const moves: Move[] = [{ step: 0, prices: s.start, news: newsAt(game.seed, 0), came: null }];
  // A month is 21 days, but prices far from delivery move less than near ones
  const scale = Math.sqrt(s.days) * (s.step === "month" ? 0.5 : 0.7);
  for (let i = 1; i <= game.step; i++) {
    const next = random(hash(`${game.seed}:step:${i}`));
    const last = moves[i - 1];
    const came = next() < last.news.odds;
    const draw = correlated(normal(next), normal(next), normal(next));
    const prices = { ...last.prices };
    for (const leg of LEG_KEYS) {
      const lean = (last.news.lean[leg] ?? 0) * (came ? 1 : -0.8);
      prices[leg] = last.prices[leg] * Math.exp(draw[leg] * DAILY_VOL[leg] * scale + lean);
    }
    // Power can't wander far from what it costs a gas plant to make it, so the spread is pulled back
    const usual = s.start.power - s.start.gas - s.start.carbon;
    prices.power += 0.25 * (usual - (prices.power - prices.gas - prices.carbon));
    moves.push({
      step: i,
      prices,
      news: newsAt(game.seed, i),
      came: Object.keys(last.news.lean).length ? came : null,
    });
  }
  return moves;
}

/** Half the gap between bid and offer, and how much each MW dealt widens it. Power's the thinnest. */
const DEPTH: Record<Leg, { half: number; impact: number }> = {
  power: { half: 0.35, impact: 0.012 },
  gas: { half: 0.12, impact: 0.002 },
  carbon: { half: 0.05, impact: 0.001 },
};

/** The price you'd get for this much. Positive MW buys, negative sells. */
export function quote(prices: Legs, leg: Leg, mw: number) {
  const slip = DEPTH[leg].half + DEPTH[leg].impact * Math.abs(mw);
  return prices[leg] + Math.sign(mw) * slip;
}

const nextTicket = (game: Game) => (game.trades.at(-1)?.ticket ?? 0) + 1;

export function deal(
  game: Game,
  prices: Legs,
  leg: Leg,
  mw: number,
  ticket = nextTicket(game),
): Game {
  const at = quote(prices, leg, mw);
  const cost = Math.abs(at - prices[leg]) * Math.abs(mw) * SCENARIOS[game.scenario].hours;
  return { ...game, trades: [...game.trades, { step: game.step, leg, mw, at, cost, ticket }] };
}

/** Something to deal in: one leg, or several at once. −1 is a leg that goes the other way from the rest. */
export type Product = {
  key: string;
  name: string;
  legs: Partial<Record<Leg, 1 | -1>>;
  buy: string;
  sell: string;
};
const POWER: Product = {
  key: "power",
  name: "Power",
  legs: { power: 1 },
  buy: "Buy",
  sell: "Sell",
};
const GAS: Product = { key: "gas", name: "Gas", legs: { gas: 1 }, buy: "Buy", sell: "Sell" };
const CARBON: Product = {
  key: "carbon",
  name: "Carbon",
  legs: { carbon: 1 },
  buy: "Buy",
  sell: "Sell",
};
export const PRODUCTS: Record<ScenarioKey, Product[]> = {
  wind: [
    POWER,
    { key: "proxy", name: "Gas + carbon", legs: { gas: 1, carbon: 1 }, buy: "Buy", sell: "Sell" },
  ],
  plant: [
    {
      key: "spread",
      name: "The spread",
      legs: { power: 1, gas: -1, carbon: -1 },
      buy: "Unwind",
      sell: "Lock in",
    },
    POWER,
    GAS,
    CARBON,
  ],
  desk: [POWER, GAS, CARBON],
};

const legsOf = (product: Product) =>
  LEG_KEYS.filter((leg) => product.legs[leg]).map((leg) => ({ leg, way: product.legs[leg]! }));

/** What a product costs or fetches, for this many MW. */
export const quoteProduct = (prices: Legs, product: Product, mw: number) =>
  legsOf(product).reduce((sum, { leg, way }) => sum + way * quote(prices, leg, way * mw), 0);

export function dealProduct(game: Game, prices: Legs, product: Product, mw: number): Game {
  const ticket = nextTicket(game);
  return legsOf(product).reduce((g, { leg, way }) => deal(g, prices, leg, way * mw, ticket), game);
}

/** Takes back the last deal, if it was done on this step. */
export function undo(game: Game): Game {
  const last = game.trades.at(-1);
  return last?.step === game.step
    ? { ...game, trades: game.trades.filter((t) => t.ticket !== last.ticket) }
    : game;
}

export function held(trades: readonly Trade[]): Legs {
  const total: Legs = { power: 0, gas: 0, carbon: 0 };
  for (const t of trades) total[t.leg] += t.mw;
  return total;
}

/** What the trades have made or lost at these prices. */
export const worth = (trades: readonly Trade[], prices: Legs, hours: number) =>
  trades.reduce((sum, t) => sum + t.mw * hours * (prices[t.leg] - t.at), 0);

/** The last step's profit or loss, split by what moved. New deals only count for what they cost to do. */
export function explain(game: Game, moves: readonly Move[]) {
  if (game.step === 0) return null;
  const { hours } = SCENARIOS[game.scenario];
  const before = moves[game.step - 1].prices;
  const now = moves[game.step].prices;
  const mw = held(game.trades.filter((t) => t.step < game.step));
  const by = (leg: Leg) => mw[leg] * hours * (now[leg] - before[leg]);
  return { power: by("power"), gas: by("gas"), carbon: by("carbon") };
}

export function deskVar(game: Game, prices: Legs) {
  const { hours } = SCENARIOS[game.scenario];
  const mw = held(game.trades);
  return legsVar({
    power: mw.power * hours * prices.power,
    gas: mw.gas * hours * prices.gas,
    carbon: mw.carbon * hours * prices.carbon,
  });
}

/** Sold ahead as a share of the asset: power outright, and gas and carbon only where they're sold as a pair. */
export function cover(game: Game) {
  const { asset } = SCENARIOS[game.scenario];
  if (!asset) return { power: 0, proxy: 0, total: 0 };
  const mw = held(game.trades);
  const power = -mw.power / asset.mw;
  const proxy = Math.max(0, Math.min(-mw.gas, -mw.carbon)) / asset.mw;
  return { power, proxy, total: power + proxy };
}

/** How much of a gas plant's spread is locked in: only as much as its smallest leg. */
export function locked(game: Game) {
  const { asset } = SCENARIOS[game.scenario];
  const mw = held(game.trades);
  return asset ? Math.max(0, Math.min(-mw.power, mw.gas, mw.carbon)) / asset.mw : 0;
}

type Delivery = { prices: Legs; wind: number };

/** How a windy winter turns out: more wind than usual, and what it earns is further below the average price. */
const captured = (power: number, wind: number) => power * (0.92 - 0.5 * (wind - 1));

/** What the asset earns on its own, before any hedges. */
export function assetEarns(s: Scenario, { prices, wind }: Delivery) {
  if (!s.asset) return 0;
  const mwh = s.asset.mw * s.hours;
  if (s.asset.runs === "always") return mwh * wind * captured(prices.power, wind);
  return mwh * Math.max(0, prices.power - prices.gas - prices.carbon - SUPPORT);
}

/** How the wind blew over the winter, as a share of what was expected. */
const windOf = (seed: number) =>
  Math.min(1.25, Math.max(0.75, 1 + 0.1 * normal(random(hash(`${seed}:wind`)))));

const DRAWS = 400;

/** Where profit could land by delivery, simulated from here with these trades held. */
export function outlook(game: Game, prices: Legs, trades: readonly Trade[] = game.trades) {
  const s = SCENARIOS[game.scenario];
  const left = (s.steps - game.step) * s.days;
  const next = random(hash(`${game.seed}:outlook:${game.step}`));
  const outcomes: number[] = [];
  for (let i = 0; i < DRAWS; i++) {
    const draw = correlated(normal(next), normal(next), normal(next));
    // Less wind, dearer power: the two are drawn together
    const wind = Math.min(1.3, Math.max(0.7, 1 + 0.1 * (0.8 * normal(next) - 0.6 * draw.power)));
    const end = { ...prices };
    for (const leg of LEG_KEYS) {
      const vol = DAILY_VOL[leg] * 0.5 * Math.sqrt(left);
      end[leg] = prices[leg] * Math.exp(draw[leg] * vol - (vol * vol) / 2);
    }
    outcomes.push(assetEarns(s, { prices: end, wind }) + worth(trades, end, s.hours));
  }
  const expected = mean(outcomes);
  const low = percentile(outcomes, 0.05);
  return { expected, low, atRisk: expected - low };
}

/** Steps on which the player was outside the band, or over the VaR limit. */
export function breaches(game: Game, moves: readonly Move[]) {
  const s = SCENARIOS[game.scenario];
  let count = 0;
  for (let i = 0; i < Math.min(game.step, s.steps); i++) {
    const then: Game = { ...game, step: i, trades: game.trades.filter((t) => t.step <= i) };
    if (s.band) {
      const [low, high] = s.band(i);
      const { total } = cover(then);
      if (total < low - 1e-9 || total > high + 1e-9) count++;
    }
    if (s.varLimit && deskVar(then, moves[i].prices) > s.varLimit) count++;
  }
  return count;
}

const stopped = (game: Game, prices: Legs) => {
  const s = SCENARIOS[game.scenario];
  return s.stop !== undefined && worth(game.trades, prices, s.hours) <= -s.stop;
};

/** On to the next step, ending the game at delivery or on the stop-loss. */
export function advance(game: Game): Game {
  const s = SCENARIOS[game.scenario];
  const next = { ...game, step: game.step + 1 };
  const moves = path(next);
  return { ...next, ended: next.step >= s.steps || stopped(next, moves[next.step].prices) };
}

/** How it ended, beside what doing nothing or doing it all on day one would have made. */
export function result(game: Game) {
  const s = SCENARIOS[game.scenario];
  const moves = path(game);
  const { prices } = moves[game.step];
  const wind = windOf(game.seed);
  const asset = assetEarns(s, { prices, wind });
  const hedges = worth(game.trades, prices, s.hours);
  let allAtOnce = asset;
  if (s.asset) {
    let g = newGame(game.scenario, game.seed);
    g = deal(g, s.start, "power", -s.asset.mw);
    if (s.asset.runs === "if it pays") {
      g = deal(deal(g, s.start, "gas", s.asset.mw), s.start, "carbon", s.asset.mw);
    }
    allAtOnce += worth(g.trades, prices, s.hours);
  }
  return {
    prices,
    wind,
    asset,
    hedges,
    total: asset + hedges,
    allAtOnce,
    costs: game.trades.reduce((c, t) => c + t.cost, 0),
    breaches: breaches(game, moves),
  };
}
