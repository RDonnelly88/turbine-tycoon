import { CPS, EFFICIENCY, MWH_PER_THERM, POWER_CO2, SEASON_HOURS, num } from "@/lib/units";

/** A number nobody should have to remember, ready to be tapped into a sum. */
export type Handy = { tap: string; what: string };

const HANDY = {
  day: { tap: "× 24", what: "hours in a day" },
  season: { tap: `× ${num(SEASON_HOURS)}`, what: "hours in a season" },
  halfHour: { tap: "÷ 2", what: "MW for half an hour, in MWh" },
  pounds: { tap: "÷ 100", what: "pence into pounds" },
  therm: { tap: `÷ ${MWH_PER_THERM}`, what: "MWh in a therm" },
  plant: { tap: `÷ ${EFFICIENCY}`, what: "share of the gas that becomes power" },
  carbon: { tap: `× ${POWER_CO2.toFixed(4)}`, what: "tonnes of carbon in a MWh of power" },
  tax: { tap: `+ ${CPS}`, what: "carbon tax, £ a tonne" },
  var: { tap: "× 1.645", what: "a normal day’s move into 95% VaR" },
  root: { tap: "× √", what: "square root: type the days next" },
  share: { tap: "÷ 100", what: "takes off a % sign" },
  percent: { tap: "× 100", what: "into a percentage" },
  kilo: { tap: "× 1,000", what: "£k into pounds" },
  millions: { tap: "× 1,000,000", what: "in a million" },
  twh: { tap: "× 1,000,000", what: "MWh in a TWh" },
  thousand: { tap: "÷ 1,000", what: "into thousands" },
  million: { tap: "÷ 1,000,000", what: "into millions" },
} satisfies Record<string, Handy>;

type HandyKey = keyof typeof HANDY;
/** One from the list, or a number of hours that's different every time. */
export type Help = HandyKey | { hours: number };

export const handy = (h: Help): Handy =>
  typeof h === "string" ? HANDY[h] : { tap: `× ${num(h.hours)}`, what: "hours left of winter" };

/** What a tap adds to what's already there: the sign's left off when there's nothing for it to act on. */
export function tapped(before: string, tap: string): string {
  const bare = /^\s*$|[(+\-−×÷*/x√]\s*$/.test(before);
  const text = bare ? tap.replace(/^[+×÷]\s*/, "") : tap;
  return `${before === "" || /[\s(√]$/.test(before) ? "" : " "}${text}${text.endsWith("√") ? "" : " "}`;
}

/** × and ÷ go before + and −, which catches people out when there aren't any brackets. */
export const needsBrackets = (text: string) =>
  !text.includes("(") && /[\d%]\s*[+\-−][^+\-−]*[×÷*/x]/.test(text);
