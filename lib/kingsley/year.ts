import { hash, normal, random, shuffle } from "@/lib/random";
import { carbonLeg, gasLeg } from "@/lib/units";

/*
 * One year of weather and prices, a day at a time, from 1 April 2026. The same
 * seed always gives the same year, whatever the player does with it.
 */
export const DAYS = 334;
/** Winter is what the desk trades: 1 October to 31 March */
export const WINTER = 183;
const WINTER_END = 365;
/** The cold week: Monday 1 to Thursday 11 February */
export const FREEZE = 306;
export const THAW = 317;
/** A calm week in November, when there's a chance to see what's coming */
const LULL = [232, 239] as const;

const START = Date.UTC(2026, 3, 1);
const at = (day: number) => new Date(START + day * 86_400_000);
const show = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
  return (day: number) => f.format(at(day));
};
export const dateOf = show({ weekday: "short", day: "numeric", month: "short" });
export const monthOf = show({ month: "long" });
export const isFirst = (day: number) => at(day).getUTCDate() === 1;

/** Hours of winter still to be delivered, counting today. */
export const hoursLeft = (day: number) => Math.max(0, WINTER_END - Math.max(day, WINTER)) * 24;
export const cold = (day: number) => day >= FREEZE && day < THAW;

/** No two winters freeze the same way. How hard each day is, from the first to the last: 0 is an ordinary winter's day. */
const FREEZES = {
  /** Vicious for a week, and then it lets go */
  sharp: [0.6, 1.25, 1.3, 1.3, 1.25, 1.2, 1, 0.55, 0.4, 0.3, 0.25],
  /** Never quite as bad, and never ends */
  grey: [0.5, 0.9, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 0.95, 0.9],
  /** Looks as if it's over, and isn't */
  twice: [0.5, 1, 1.1, 1, 0.45, 0.3, 0.5, 1.15, 1.2, 1.2, 1],
} as const;
export type Freeze = keyof typeof FREEZES;
const KINDS = Object.keys(FREEZES) as Freeze[];
export const freezeOf = (seed: number): Freeze =>
  KINDS[Math.floor(random(hash(`${seed}:freeze`))() * KINDS.length)];

export type Today = {
  /** What the wind farms make, as a share of what they could */
  wind: number;
  /** How much power homes use, against an average day */
  need: number;
  /** Pence a therm, £ a tonne, £/MWh */
  gas: number;
  carbon: number;
  power: number;
  /** What a MWh from the gas plant earns after its gas and carbon */
  spark: number;
  /** £/MWh for the winter, or what's left of it */
  winter: number;
  /** The wires south can't carry any more, so the grid pays the wind farms to stop */
  full: boolean;
  /** The gap between the day's dearest and cheapest hours */
  spread: number;
};

/** It takes a gale to fill the wires, and it isn't news every time it happens. */
const GALE = 0.7;
const NEWS_AGAIN = 45;

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

function make(seed: number): Today[] {
  const next = random(hash(`${seed}:year`));
  const draw = () => normal(next);
  // Some years a glut or a scare moves the whole market between the summer and the winter, and nobody knows which in April
  const depth = FREEZES[freezeOf(seed)];
  const [turn] = shuffle([-0.6, -0.45, -0.25, 0.1, 0.2], next);
  let gas = 0;
  let carbon = 0;
  let blow = 0;
  let mood = 0;
  let far = 0;
  let lastFull = -20;
  return Array.from({ length: DAYS + 1 }, (_, d) => {
    // +1 in the middle of January, −1 in the middle of July
    const season = Math.cos((2 * Math.PI * (d - 289)) / 365);
    const deep = cold(d) ? depth[d - FREEZE] : 0;
    const lull = d >= LULL[0] && d < LULL[1];

    const jump = draw();
    gas = gas * 0.975 + jump * 0.024;
    carbon = carbon * 0.98 + draw() * 0.014;
    blow = blow * 0.62 + draw() * 0.16;
    mood = mood * 0.5 + draw() * 4;
    // Prices further off move with today's, but not as far
    far = far * 0.99 + jump * 0.011 + draw() * 0.006;

    const turned = Math.exp(turn * clamp((d - 110) / 120, 0, 1));
    const wind = deep
      ? 0.07 + 0.03 * Math.abs(blow) + 0.26 * Math.max(0, 1 - deep / 0.8)
      : lull
        ? 0.1 + 0.1 * Math.abs(blow)
        : clamp(0.41 + 0.1 * season + blow, 0.04, 0.96);
    const gasNow = (126 + 14 * season) * Math.exp(gas) * turned * (1 + 0.45 * deep);
    const carbonNow = 65 * Math.exp(carbon);
    const spark =
      5 + 11 * season + 55 * (0.42 - wind) + mood + (lull ? 14 : 0) + deep * (180 + 12 * mood);
    const power = gasLeg(gasNow) + carbonLeg(carbonNow) + spark;
    const calm = (38 + 96 * turned) * Math.exp(far) + (d >= THAW ? -14 : 0);
    const winter = calm + 78 * deep + (lull ? 7 : 0);
    const full = wind > GALE && !deep && d - lastFull > NEWS_AGAIN && d < FREEZE - 10;
    if (full) lastFull = d;
    return {
      wind,
      full,
      need: 1 + 0.32 * season + 0.35 * deep,
      gas: gasNow,
      carbon: carbonNow,
      power,
      spark,
      winter,
      spread: 38 + 3 * Math.abs(mood) + 205 * deep,
    };
  });
}

const made = new Map<number, Today[]>();
export function year(seed: number): Today[] {
  let y = made.get(seed);
  if (!y) made.set(seed, (y = make(seed)));
  return y;
}
