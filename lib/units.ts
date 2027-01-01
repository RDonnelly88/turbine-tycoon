/** The conversions the whole business runs on. Gas is quoted in pence a therm, power in £/MWh, carbon in £ a tonne. */
export const MWH_PER_THERM = 0.0293071;
/** How much of the gas's energy a standard plant turns into power: the figure GB spark spreads are quoted at */
export const EFFICIENCY = 0.4913;
/** Tonnes of CO2 from burning one MWh of gas */
const GAS_CO2 = 0.184;
/** Tonnes of CO2 for each MWh of power from that plant */
export const POWER_CO2 = GAS_CO2 / EFFICIENCY;
/** Carbon Price Support, £ a tonne on top of the allowance. It ends in April 2028 */
export const CPS = 18;

/** Six months, summer or winter, in hours */
export const SEASON_HOURS = 4392;

/** Pence a therm to £/MWh of gas. */
export const gasMwh = (pence: number) => pence / 100 / MWH_PER_THERM;
/** What the gas for one MWh of power costs, in £. */
export const gasLeg = (pence: number) => gasMwh(pence) / EFFICIENCY;
/** What the carbon for one MWh of power costs, in £. `support` is the tax on top. */
export const carbonLeg = (uka: number, support = CPS) => (uka + support) * POWER_CO2;
/** What a gas plant makes on one MWh once it's paid for its gas and carbon. */
export const cleanSpark = (power: number, pence: number, uka: number, support = CPS) =>
  power - gasLeg(pence) - carbonLeg(uka, support);
/** Therms of gas that make this much power. */
export const thermsFor = (mwh: number) => mwh / EFFICIENCY / MWH_PER_THERM;

const grouped = (n: number, dp: number) =>
  n.toLocaleString("en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp });
/** The sign to show, once rounded: never a minus in front of nothing. */
const signOf = (n: number, plus: boolean, dp = 2) => {
  const shown = Number(n.toFixed(dp));
  return shown < 0 ? "−" : plus && shown > 0 ? "+" : "";
};

export const num = (n: number, dp = 0) => signOf(n, false, dp) + grouped(Math.abs(n), dp);
export const signed = (n: number, dp = 2) => signOf(n, true, dp) + grouped(Math.abs(n), dp);
/** £, to the penny: for prices. */
export const price = (n: number) => `${signOf(n, false)}£${grouped(Math.abs(n), 2)}`;
/** £, in millions or thousands: for P&L and exposures. */
export function money(n: number, plus = false) {
  const a = Math.abs(n);
  const s = signOf(n, plus);
  if (a >= 999_500) {
    return `${s}£${grouped(a / 1e6, a >= 99.95e6 ? 0 : a >= 9.995e6 ? 1 : 2).replace(/(\.\d)0$/, "$1")}m`;
  }
  if (a >= 1000) return `${s}£${grouped(a / 1000, 0)}k`;
  return `${s}£${grouped(a, 0)}`;
}
/** An amount that’s in £m already. */
export const inMillions = (n: number, plus = false) =>
  `${n < 0 ? "−" : plus ? "+" : ""}£${Math.abs(n).toLocaleString("en-GB", { maximumFractionDigits: 1 })}m`;
export const pct = (n: number, dp = 0) => `${num(n * 100, dp)}%`;

/** An answer the way it's said: £150k, £58.01/MWh, 43%, 2.1 m therms. */
export function withUnit(n: number, dp: number, unit: string): string {
  const said = num(Math.abs(n), dp);
  const less = n < 0 && Number(Math.abs(n).toFixed(dp)) > 0 ? "−" : "";
  if (unit.startsWith("£")) return `${less}£${said}${unit.slice(1)}`;
  return `${less}${said}${unit === "%" ? "" : " "}${unit}`;
}
