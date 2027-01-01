import {
  type MEASURES,
  LINE_KEYS,
  OPTION,
  SEA,
  TARIFF,
  atSea,
  homesMw,
  stillDay,
  windMw,
  type ColdDay,
  type Kingsley,
  type Line,
} from "@/lib/kingsley/company";
import { startOf } from "@/lib/kingsley/starts";
import { FREEZE, freezeOf, year, type Freeze } from "@/lib/kingsley/year";
import { inMillions, num } from "@/lib/units";

/*
 * What the freeze did to them, worked out from what was written down each day.
 * Every figure here is the player's own, so the reasons are too.
 */

/** A MW all day at a price, in £m */
const worth = (mw: number, price: number) => (mw * 24 * price) / 1e6;
const sum = (days: ColdDay[], of: (d: ColdDay) => number) => days.reduce((n, d) => n + of(d), 0);

const KINDS: Record<Freeze, string> = {
  sharp: "It was short and vicious. A week of the worst prices anybody’s seen, and then it let go.",
  grey: "It never got quite as bad as the papers said, and it never got any better either. Eleven days of the same grey sky.",
  twice:
    "It came twice. Everyone put their hats away on the Friday, and by Monday it was back and worse.",
};

type Verdict = { key: "ahead" | "level" | "cost" | "hurt"; title: string; says: string };
const verdict = (total: number): Verdict =>
  total >= 2
    ? {
        key: "ahead",
        title: "You came out of it ahead",
        says: "“Everyone else lost their shirts, and we had some to sell them. Don’t look so surprised. You did this in October.”",
      }
    : total >= -4
      ? {
          key: "level",
          title: "You held on",
          says: "“Eleven days of that, and we’re about where we started. I’ve had worse holidays. I’ve had worse holidays in Largs.”",
        }
      : total >= -12
        ? {
            key: "cost",
            title: "It cost you",
            says: "“Well, that was dear. We’ll live. I’ve hidden the good biscuits until March.”",
          }
        : {
            key: "hurt",
            title: "It hurt",
            says: "“I’ve added it up twice, and then I went for a walk. We’re still here, which is more than Airdrie-Owe-Nians can say.”",
          };

export type Reckoning = {
  verdict: Verdict;
  kind: string;
  /** What it did to profit, in £m, and where that came from */
  total: number;
  parts: { name: string; is: number }[];
  /** The most the exchange was holding of theirs, and the least they had in the bank */
  held: number;
  low: number;
  /** The worst day for being short, and what filling the gap cost altogether */
  worst: ColdDay;
  bought: number;
  helped: string[];
  hurt: string[];
};

const NAMES: [string, Line[]][] = [
  ["Your wind farms", ["wind", "cfd"]],
  ["Firehill", ["plant"]],
  ["Batteries", ["battery"]],
  ["Your homes", ["homes"]],
  ["Power you’d dealt ahead", ["hedge"]],
  ["Wages and upkeep", ["costs"]],
];

export function reckon(s: Kingsley): Reckoning | null {
  const days = s.cold ?? [];
  if (!days.length) return null;
  const [first, last] = [days[0], days[days.length - 1]];
  const total = last.total - (s.chill ?? first.total - first.profit);
  const by = Object.fromEntries(LINE_KEYS.map((k) => [k, sum(days, (d) => d.by[k])])) as Record<
    Line,
    number
  >;
  const option = sum(days, (d) => worth(d.spare, d.power - OPTION.at));
  by.hedge -= option;
  const parts = NAMES.map(([name, keys]) => ({ name, is: keys.reduce((n, k) => n + by[k], 0) }));
  if (option) parts.splice(3, 0, { name: "The option", is: option });
  // Whatever’s left was a decision: what to buy, what was owed, and who went bust
  parts.push({
    name: "What you decided, and Airdrie-Owe-Nians",
    is: total - parts.reduce((n, p) => n + p.is, 0),
  });

  let owed = 0;
  let held = 0;
  for (const d of days) held = Math.min(held, (owed += d.exchange));
  const worst = days.reduce((a, d) => (d.short > a.short ? d : a));
  const low = Math.min(...days.map((d) => d.cash));
  // What a bank’s put in isn’t theirs, unless they were handed the loan on the first day
  const own = Math.min(...days.map((d) => d.cash - d.loan)) + (startOf(s).set.loan ?? 0);
  const bought = sum(days, (d) => d.bought);
  const power = sum(days, (d) => d.power) / days.length;
  return {
    verdict: verdict(total),
    kind: KINDS[freezeOf(s.seed)],
    total,
    parts: parts.filter((p) => Math.abs(p.is) >= 0.05),
    held: -held,
    low,
    worst,
    bought,
    helped: helped(s, days, by, option),
    hurt: hurt(s, days, { held: -held, low, own, worst, bought, power }),
  };
}

/** What got them through it, the biggest first. */
function helped(s: Kingsley, days: ColdDay[], by: Record<Line, number>, option: number): string[] {
  const y = year(s.seed);
  const had = (m: keyof typeof MEASURES) => !!s.ready?.includes(m);
  const wind = (scale: number, d: ColdDay) => windMw({ ...s, sea: false }, y[d.day].wind * scale);
  const ice = had("ice") ? sum(days, (d) => worth(wind(1.5, d) - wind(1, d), d.power)) : 0;
  const lofts = had("lofts")
    ? sum(days, (d) => worth(homesMw(s, y[d.day].need) * 0.2, d.power - TARIFF))
    : 0;
  const sea = s.sea ? sum(days, (d) => worth(SEA.mw * atSea(y[d.day].wind), d.power)) : 0;
  const all = [
    {
      is: by.plant,
      text: `**Firehill** made ${inMillions(by.plant)}, even on short rations. ${had("gas") ? "Booking its gas in the autumn is what kept it going." : "With its gas booked, it’d have made nearly twice that."}`,
    },
    {
      is: by.battery,
      text: `**${s.park ? "The battery park" : "The battery"}** made ${inMillions(by.battery)}, filling up in the small hours and selling at teatime.`,
    },
    {
      is: option,
      text: `**The option** paid out ${inMillions(option)}. You had the right to buy at £${OPTION.at} while everyone else was paying £${Math.round(sum(days, (d) => d.power) / days.length)}.`,
    },
    {
      is: sea,
      text: `**Thistle Bank** kept turning, and what it made was worth ${inMillions(sea)}. It’s never quite still out there.`,
    },
    {
      is: ice,
      text: `**Getting the turbines ready for ice** was worth ${inMillions(ice)}. Morton’s were wearing icicles.`,
    },
    {
      is: lofts,
      text: `**Lagging those lofts** saved you buying ${inMillions(lofts)} of power. And people were warm, which is the point.`,
    },
  ];
  const said = all
    .filter((a) => a.is >= 0.3)
    .toSorted((a, b) => b.is - a.is)
    .slice(0, 3)
    .map((a) => a.text);
  if (had("letter") && s.sold > 0) {
    said.push(
      "**The letter of credit** meant the exchange only took half of what it wanted, until the thaw.",
    );
  }
  if (!sum(days, (d) => d.short)) {
    said.push(
      "You **never had to buy any power** on the worst days. You’d promised less than you could make.",
    );
  }
  return said.length ? said : ["Luck, mostly. You’d nothing in place for a day with no wind."];
}

/** What did the damage, or would have with a bit less luck. */
function hurt(
  s: Kingsley,
  days: ColdDay[],
  {
    held,
    low,
    own,
    worst,
    bought,
    power,
  }: Pick<Reckoning, "held" | "low" | "worst" | "bought"> & { own: number; power: number },
): string[] {
  const said: string[] = [];
  if (bought >= 0.05) {
    said.push(
      `**You’d promised more than you had.** On the worst day you owed ${num(worst.owed)} MW and had ${num(worst.owed - worst.short)}, so you bought the other ${num(worst.short)} at £${num(worst.power)}. Filling the gap cost **${inMillions(bought)}** over the freeze.`,
    );
  }
  const more = worth(
    50 * days.length,
    power - (s.sold > 0 ? s.soldAt : year(s.seed)[FREEZE - 10].winter),
  );
  said.push(
    `${s.sold > 0 ? "Every MW you sell ahead has to be there, whether it’s windy or not. " : ""}Selling **another 50 MW** ahead would have cost you about **${inMillions(more)}** more.`,
  );
  if (!s.plant && !s.ready?.includes("option") && bought >= 1) {
    said.push(
      `**Nothing stood in for the wind.** A gas plant, an option or more batteries would have taken the edge off, and so would ${s.sold > 0 ? "selling less" : "fewer homes"}.`,
    );
  }
  if (held >= 0.5) {
    said.push(
      `**The exchange was holding ${inMillions(held)}** of your money at one point. ${s.over === "sold" ? "It would have come back. You couldn’t wait for it." : `It came back, as it does. ${own < 0.5 ? "But **without the bank’s money you’d have run out** before it did, and been leaning on Ruth." : own < 10 ? `But you got down to **${inMillions(own)}** of your own, and running out would have finished you before it did.` : `You’d **${inMillions(own)}** of your own left at the lowest, so you could wait for it. Someone with less couldn’t.`}`}`,
    );
  } else if (low < 6) {
    said.push(
      `**You got down to ${inMillions(low)}.** One more bad day and Ruth would have been selling the boat.`,
    );
  }
  return said;
}

/** Whether they'd get through a day with no wind, for the plan and the countdown. */
export function readiness(s: Kingsley): string {
  const { short } = stillDay(s);
  return `On a freezing day with no wind you’d ${short <= 0 ? `have **${num(-short)} MW to spare**` : `be **${num(short)} MW short**, and you’d buy it at whatever it costs`}.`;
}
