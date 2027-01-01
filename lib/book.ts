import type { Period } from "@/lib/market";

/**
 * Kingsley's wind and hydro, in TWh: what it expects to generate, and what it has
 * sold ahead, either as power or as the gas and carbon that stand in for it.
 */
export const OUTPUT: Record<
  Period,
  { expected: number; power: number; proxy: number; band: [number, number] }
> = {
  feb: { expected: 1.1, power: 0.96, proxy: 0.05, band: [0.8, 1] },
  s27: { expected: 3.3, power: 1.9, proxy: 0.75, band: [0.65, 0.9] },
  w27: { expected: 5.6, power: 2.1, proxy: 1.3, band: [0.45, 0.7] },
  s28: { expected: 3.5, power: 0.5, proxy: 0.8, band: [0.25, 0.5] },
};
/** What February's forecast falls to when the wind drops, on day six */
export const FEB_CUT = 0.93;

export const hedged = (p: Period, expected = OUTPUT[p].expected) =>
  (OUTPUT[p].power + OUTPUT[p].proxy) / expected;

/** The trading desk's one big position, in MW: long summer power */
export const DESK_MW = 150;

export const LIMITS = {
  var: 6e6,
  /** Early warning, as a share of any limit */
  warn: 0.8,
  unexplained: 0.25e6,
  materialBreak: 0.5e6,
};
