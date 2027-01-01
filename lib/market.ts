import { CPS, carbonLeg, cleanSpark, gasLeg, SEASON_HOURS } from "@/lib/units";

/** What Kingsley trades: next month and the three seasons after it. */
export const PERIODS = {
  feb: { name: "Feb-27", hours: 672, support: CPS },
  s27: { name: "Sum-27", hours: SEASON_HOURS, support: CPS },
  w27: { name: "Win-27", hours: SEASON_HOURS, support: CPS },
  s28: { name: "Sum-28", hours: SEASON_HOURS, support: 0 },
} as const;
export type Period = keyof typeof PERIODS;
export const PERIOD_KEYS = Object.keys(PERIODS) as Period[];

/*
 * Two weeks of closing prices, written by hand to tell the story: a Norwegian
 * outage, a cold snap, a wind drought, then a fall. Starts near where the GB
 * market stood in late December 2026. Row 0 is Thursday 7 January; row N is
 * the close on the screen on the morning of day N.
 */
const GAS: Record<Period, number[]> = {
  feb: [168, 170, 181, 178, 214, 228, 205, 198, 196, 188, 185],
  s27: [125, 126, 130, 129, 140, 145, 139, 137, 137, 135, 134],
  w27: [138, 139, 142, 141, 149, 153, 149, 147, 147, 146, 145],
  s28: [100, 100.5, 102, 101.5, 105, 107, 105, 104, 104, 103.5, 103],
};
const CARBON = [66, 66.5, 67, 66, 68, 69, 67.5, 67, 66.5, 65, 65.5];
const CARRY: Record<Period, number> = { feb: 1, s27: 1.01, w27: 1.03, s28: 1.05 };
/** The clean spark spread each close leaves, which is what sets the power price */
const SPARK: Record<Period, number[]> = {
  feb: [8, 8, 9, 8, 24, 28, 15, 10, 9, 10, 9],
  s27: [0, 0, 0, 0, 1, 1, 0, 0, -4, -4, -3],
  w27: [5, 5, 5, 5, 7, 8, 6, 6, 1, 1, 2],
  s28: [-2, -2, -2, -2, -2, -1, -2, -2, -4, -4, -4],
};

const pennies = (n: number) => Math.round(n * 100) / 100;

export const gasOn = (day: number, p: Period) => GAS[p][day];
export const carbonOn = (day: number, p: Period) => pennies(CARBON[day] * CARRY[p]);
export const powerOn = (day: number, p: Period) =>
  pennies(gasLeg(gasOn(day, p)) + carbonLeg(carbonOn(day, p), PERIODS[p].support) + SPARK[p][day]);
export const sparkOn = (day: number, p: Period) =>
  cleanSpark(powerOn(day, p), gasOn(day, p), carbonOn(day, p), PERIODS[p].support);

/** The morning screen: every price, and how far it moved. */
export function screen(day: number) {
  return PERIOD_KEYS.map((p) => {
    const row = (f: (d: number, p: Period) => number) => ({
      now: f(day, p),
      move: f(day, p) - f(day - 1, p),
    });
    return {
      key: p,
      name: PERIODS[p].name,
      power: row(powerOn),
      gas: row(gasOn),
      carbon: row(carbonOn),
      spark: row(sparkOn),
    };
  });
}

/** A baseload volume in MW, over a whole delivery period, in MWh. */
export const volume = (mw: number, p: Period) => mw * PERIODS[p].hours;
