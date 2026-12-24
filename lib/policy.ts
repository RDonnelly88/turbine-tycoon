import { LIMITS } from "@/lib/book";
import { money, pct } from "@/lib/units";

/** Kingsley's rules, on hand all through the game. Made up, but built the way these policies usually are. */
export const POLICY: { title: string; rules: string[] }[] = [
  {
    title: "Limits",
    rules: [
      `Trading [[var|VaR]] (one day, 95%): ${money(LIMITS.var)}. [[warning|Early warning]] at ${pct(LIMITS.warn)} of any limit in £.`,
      "Wind and hydro [[hedgeratio|hedge ratio]]: next month 80–100%, next season 65–90%, the season after 45–70%, the one after that 25–50%. A band has no early warning: you’re in it or you aren’t.",
      "Never sell more than 100% of expected output for any period.",
      "[[credit|Unsecured credit]] to any one counterparty: £25m, or £10m if it’s rated below BBB−.",
    ],
  },
  {
    title: "When a limit is broken",
    rules: [
      "**Early warning:** tell the Head of Trading and the head of the risk team the same day.",
      "**[[activebreach|Active breach]]**, caused by a trade: report it within the hour. Nothing that adds risk until it’s cured. CFO told the same day.",
      "**[[passivebreach|Passive breach]]**, caused by the market or a forecast: report it the same day. Trading gives a plan within one working day.",
      "Only the executive risk committee, chaired by the CFO, can approve a temporary increase. Trading can’t, and nor can Risk.",
      "Every breach goes on the log, even one that’s cured by the close.",
    ],
  },
  {
    title: "Numbers",
    rules: [
      `Unexplained P&L over ${money(LIMITS.unexplained)} is investigated before the report goes out, or the report says it’s unexplained.`,
      `A reconciliation break over ${money(LIMITS.materialBreak)} is reported the same day. Smaller ones are logged and fixed within five days.`,
      "Every figure in a report traces to a named system and a time.",
      "Model and parameter changes need independent testing and committee approval first.",
    ],
  },
  {
    title: "Conduct",
    rules: [
      "[[insideinfo|Inside information]] is published before anyone trades on it. If in doubt, stop trading and call Compliance.",
      "Group Risk doesn’t trade, approve trades or give the desk a view on prices.",
    ],
  },
];

export const CRIB: [string, string][] = [
  ["1 therm", "0.0293071 MWh"],
  ["p/therm to £/MWh of gas", "÷ 100 ÷ 0.0293071"],
  ["£/MWh of gas to £/MWh of power", "÷ 0.4913"],
  ["Carbon for 1 MWh of gas power", "0.3745 tonnes"],
  ["Carbon Price Support", "£18 a tonne"],
  ["Hours in February / a season", "672 / 4,392"],
  ["95% one-sided", "1.645 standard deviations"],
];
