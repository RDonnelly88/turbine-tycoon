/** One-sided 95%: the loss that's beaten on one day in twenty. */
const Z95 = 1.645;

/** How far a normal day moves each leg, as a share of its price, and how closely they move together. */
export const DAILY_VOL = { power: 0.028, gas: 0.032, carbon: 0.022 };
const CORRELATION = { powerGas: 0.85, powerCarbon: 0.45, gasCarbon: 0.25 };

export type Legs = { power: number; gas: number; carbon: number };

/** One-day 95% VaR of a single position. */
export const simpleVar = (mwh: number, price: number, vol: number) =>
  Math.abs(mwh) * price * vol * Z95;

/** One-day 95% VaR across the three legs, from what each is worth in £. Long and short offset only as far as they move together. */
export function legsVar(value: Legs, vol: Legs = DAILY_VOL) {
  const p = value.power * vol.power;
  const g = value.gas * vol.gas;
  const c = value.carbon * vol.carbon;
  const { powerGas, powerCarbon, gasCarbon } = CORRELATION;
  const variance =
    p * p + g * g + c * c + 2 * (powerGas * p * g + powerCarbon * p * c + gasCarbon * g * c);
  return Z95 * Math.sqrt(Math.max(0, variance));
}

/** Three draws that move together as the legs do: the correlation matrix's square root, worked by hand. */
export function correlated(a: number, b: number, c: number): Legs {
  const { powerGas, powerCarbon, gasCarbon } = CORRELATION;
  const l22 = Math.sqrt(1 - powerGas ** 2);
  const l32 = (gasCarbon - powerCarbon * powerGas) / l22;
  const l33 = Math.sqrt(1 - powerCarbon ** 2 - l32 ** 2);
  return { power: a, gas: powerGas * a + l22 * b, carbon: powerCarbon * a + l32 * b + l33 * c };
}

/** The value a share of the way up a list of outcomes. */
export function percentile(outcomes: number[], share: number) {
  const sorted = [...outcomes].toSorted((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(share * sorted.length)))];
}

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
