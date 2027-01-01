/*
 * The real figures behind "Why's power so expensive?", each with who said it
 * and when. They go out of date: the cap changes every three months, and the
 * grid's costs are added up every spring. Change them here and nowhere else.
 */
export type Source = { name: string; href: string };

export const OFGEM: Source = {
  name: "Ofgem, price cap for January to March 2027 (November 2026)",
  href: "https://www.ofgem.gov.uk/news/changes-energy-price-cap-between-1-january-and-31-march-2027",
};
export const NESO: Source = {
  name: "NESO, balancing costs for 2025/26",
  href: "https://www.neso.energy/document/390086/download",
};
export const UCL: Source = {
  name: "UCL (December 2026)",
  href: "https://www.ucl.ac.uk/news/2026/dec/gas-sets-uk-electricity-prices-far-less-often-previously-thought",
};
export const SPICE: Source = {
  name: "Scottish Parliament’s research service (December 2026)",
  href: "https://spice-spotlight.scot/2026/12/02/watts-next-the-outlook-for-energy-prices-in-2027/",
};
export const REVIEW: Source = {
  name: "UK Government, market review (July 2025)",
  href: "https://www.gov.uk/government/publications/review-of-electricity-market-arrangements-rema-summer-update-2025",
};
export const ECIU: Source = {
  name: "Energy & Climate Intelligence Unit (January 2026)",
  href: "https://eciu.net/media/press-releases/wind-farms-cut-power-prices-by-almost-a-third-in-2025",
};
export const WORTH: Source = {
  name: "UCL, what wind’s saved since 2010 (October 2025)",
  href: "https://journals.uclpress.co.uk/ucloe/article/id/3584/",
};
export const PLAN: Source = {
  name: "UK Government, national pricing plan (April 2026)",
  href: "https://www.gov.uk/government/publications/reformed-national-pricing-rnp-delivery-plan",
};

/** A typical home on the cap, paying by Direct Debit. Gas and electricity together, £ a year. */
export const CAP = {
  now: 2166,
  before: 1723,
  /** Electricity: pence a kWh, pence a day, and how much a typical home uses in a year */
  unit: 32.69,
  daily: 54.77,
  kwh: 2500,
  /** Of every £100. The last is VAT on the gas and a couple of small adjustments */
  split: [
    { name: "Buying the gas and power", share: 56 },
    { name: "Pipes and wires", share: 19 },
    { name: "Running the supplier", share: 14 },
    { name: "Green and social schemes", share: 4 },
    { name: "The supplier’s profit", share: 2.5 },
    { name: "VAT and the rest", share: 4.5 },
  ],
} as const;

/** What onshore wind could ask for at most in the summer 2026 CfD round, and what it got in the one before, in £/MWh of 2024 money. */
export const CFD = { cap: 92, last: 72 } as const;

/** The grid's year to March 2026: £bn in all, £bn on full wires, and how much of that bought replacement power. */
export const GRID = { all: 3.1, wires: 2, replacing: 0.75 } as const;

/** What full wires might cost at their worst, in 2030/31, and what three cables finished a year early would save, £bn. */
export const AHEAD = { peak: 7, saved: 4 } as const;

/** The average day-ahead price in 2025, £/MWh, and what it's thought it would have been with no wind farms. */
export const WIND = {
  with: 83,
  without: 121,
  /** Of Britain's power that year, % */ made: 30,
} as const;

/** What wind's thought to have cost in support and saved after that, 2010 to 2023, £bn. */
export const SAVED = { support: 43, net: 104 } as const;

/** How often gas set the price in 2025, counted two ways, and how much of the power it made. */
export const GAS = { most: 85, least: 50, made: 26 } as const;
