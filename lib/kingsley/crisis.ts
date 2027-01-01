import {
  apply,
  borrow,
  FACILITY,
  covered,
  deal,
  draw,
  gasOn,
  has,
  homesOn,
  marginFor,
  soldGain,
  spareOn,
  stillDay,
  tell,
  today,
  windOn,
  type Kingsley,
} from "@/lib/kingsley/company";
import type { Job } from "@/lib/kingsley/jobs";
import { FREEZE, hoursLeft, year } from "@/lib/kingsley/year";
import { STEPS } from "@/lib/steps";
import { money, num, price } from "@/lib/units";

/*
 * The coldest week in years. Each of these stops the clock on its own day, and
 * most of them are worked out from what the player has built, sold and saved.
 */
export type Moment = Job & {
  day: number;
  /** The day it comes up in a given year, if that depends on the weather. Below nothing means it doesn't */
  when?: (seed: number) => number;
  /** Waits in its bubble, instead of stopping the clock */
  quiet?: boolean;
  /** What happens if it can’t come up on the day, or nobody answers */
  otherwise?: (s: Kingsley) => Kingsley;
};

const BOARD = new Map(STEPS.flatMap((s) => s.days.flatMap((d) => d.tasks)).map((t) => [t.id, t]));
const from = (
  id: string,
  day: number,
  who: Job["who"],
  label: string,
  more: Partial<Job> = {},
): Moment => ({ id, day, who, label, rush: 5, task: () => BOARD.get(id)!, ...more });

/** What the grid charges anyone who turns up short that night. */
const SYSTEM = 1900;

const told = (s: Kingsley) => s.flags.includes("halden-told");
const spareRoom = (s: Kingsley) =>
  Math.max(0, s.cash) + (has(s, "facility") && !s.loan ? FACILITY : 0);

const HALDEN_MW = 60;
const HALDEN_AT = 174.3;
const HALDEN_DAYS = 26;

export const CRISIS: Moment[] = [
  {
    id: "z-warning",
    day: FREEZE - 9,
    who: "isla",
    label: "It’s coming",
    rush: 8,
    facts: (s) => [
      Math.round(marginFor(s, 80) * 10) / 10,
      Math.round(spareRoom(s) * 10) / 10,
      Math.round(covered(s) * 100),
      has(s, "facility") ? 1 : 0,
      Math.round(stillDay(s).short),
    ],
    task: ([margin, cash, share, bank, short]) => ({
      id: "z-warning",
      kind: "scene",
      title: "It’s coming",
      from: "isla",
      body: [
        "You’ll want to see this. All the forecasts agree now: a big high, sitting right over us from **Monday 1 February**. Hard frost, no wind, and everyone in Europe wanting the same gas.",
        margin > 0
          ? `If the winter price jumps **£80**, the exchange will want **£${margin}m** from us for what we’ve sold. We can lay hands on **£${cash}m**${bank ? ", counting the bank" : ""}. ${margin > cash ? "**That isn’t enough.** You’ve got a week to buy some back, or find a bank." : "So we’d get through that."}`
          : "We haven’t sold any of the winter ahead, so nobody can ask us for margin. But every home we supply will cost us a fortune that week.",
        share >= 500
          ? "And the homes will want **far more** than we’ve got coming. We’ll be buying it on the worst days of the year."
          : share > 100
            ? `And **${share}%** of our power is promised. That’s more than we’ll make even in a normal week.`
            : `**${share}%** of our wind is promised. In a normal week that’s comfortable. This won’t be a normal week.`,
        ...(short === undefined
          ? []
          : [
              short > 0
                ? `On a day with no wind we’d be **${num(short)} MW short**. You can still buy some back in Trade.`
                : "On a day with no wind we’d **still have enough of our own**. I’ve checked it three times, because I didn’t believe it either.",
            ]),
      ],
    }),
  },
  {
    id: "z-cover",
    day: FREEZE,
    who: "kris",
    label: "The freeze",
    rush: 1,
    facts: (s) => {
      const next = year(s.seed)[s.day + 1];
      const owed = Math.round(homesOn(s, s.day + 1) + Math.max(0, s.sold));
      const made = Math.round(
        windOn(s, s.day + 1) + gasOn(s, s.day + 1) + spareOn(s, s.day + 1) + Math.max(0, -s.sold),
      );
      return [owed, made, Math.round(next.power)];
    },
    // Nobody said to buy it, so nobody did
    otherwise: (s) => {
      const [owed, made, at] = s.facts["z-cover"] ?? [0, 0, 0];
      const lost = Math.round((Math.max(0, owed - made) * 24 * (SYSTEM - at)) / 1e5) / 10;
      return lost > 0
        ? tell(
            apply(s, { profit: -lost, trust: -6 }),
            `Nobody told Kris to buy tomorrow’s power, so he didn’t. The grid found the rest and sent a bill for £${lost.toFixed(1)}m.`,
          )
        : s;
    },
    task: ([owed, made, at]) => {
      const short = owed - made;
      const base = { id: "z-cover", title: "The freeze", from: "kris" as const };
      if (short <= 0) {
        return {
          ...base,
          kind: "scene",
          body: [
            `Minus nine, and not a breath of wind. Day-ahead’s at **£${at}**. I’ve never seen that, and I’ve been here nineteen years.`,
            `But we’ve promised **${num(owed)} MW** for tomorrow and we’ll make **${num(made)}**. We’ve got power to spare, on the day that everyone wants it. Whoever built all this, I’d like to shake their hand.`,
          ],
        };
      }
      const mwh = short * 24;
      const worse = (mwh * (SYSTEM - at)) / 1e6;
      const dp = (n: number) => Math.round(n * 10) / 10;
      return {
        ...base,
        kind: "choice",
        body: [
          "“Minus nine, and not a breath of wind.”",
          `“Tomorrow we’ve promised **${num(owed)} MW** and we’ll make **${num(made)}**. So we’re **${num(short)} MW [[short]]**, and that’s ${num(mwh)} MWh over the day. Day-ahead’s at **£${at}**, and I’ve never seen it that high. The auction shuts in twenty minutes. Do we pay it?”`,
        ],
        options: [
          {
            text: `“Yes, all of it. ${money(mwh * at)} is a bad day. Being short in this could be a bad year.”`,
            marks: { judgement: 2 },
            reply: `The [[systemprice|system price]] touched £${num(SYSTEM)} the next evening. You weren’t there to see it.`,
          },
          {
            text: "“Buy half. The forecast’s been wrong all week, so there’s a fair chance that the wind picks up by tomorrow.”",
            marks: { judgement: 1 },
            effect: { profit: -dp(worse / 2) },
            reply: `It didn’t pick up. The half you left open cost £${num(SYSTEM)} a MWh, and you’d turned it down at £${at}.`,
          },
          {
            text: `“No. At £${at} they’re robbing us. We’ll go in short and settle up with the grid at whatever it comes to.”`,
            marks: { judgement: 0 },
            effect: { profit: -dp(worse), trust: -6 },
            reply: `It came to £${num(SYSTEM)}. The grid operator also rang Ruth, to ask why we’d turned up short on the coldest night of the year.`,
          },
        ],
      };
    },
  },
  {
    id: "z-margin",
    day: FREEZE + 2,
    who: "euan",
    label: "Margin call",
    rush: 2,
    also: (s) => s.sold > 0,
    facts: (s) => {
      const y = year(s.seed);
      return [s.sold, hoursLeft(s.day), Math.round(y[s.day].winter - y[FREEZE - 1].winter)];
    },
    task: ([mw, hours, rise]) => ({
      id: "z-margin",
      kind: "sum",
      title: "The ten o’clock call",
      from: "euan",
      body: [
        `“The exchange has been on. We’ve [[short|sold]] **${mw} MW** of what’s left of winter, **${num(hours)} hours** of it, and it’s up **£${rise}** since Sunday. That’s what’s been leaving the account. How much is it, in **£ millions**?”`,
      ],
      answer: (mw * hours * rise) / 1e6,
      unit: "£m",
      dp: 1,
      hint: "MW × hours × the rise. We sold, so when it goes up, we pay.",
      help: [{ hours }, "million"],
      steps: [
        `${mw} × ${num(hours)} = ${num(mw * hours)} MWh`,
        `${num(mw * hours)} × £${rise} = ${money(mw * hours * rise)}`,
      ],
      so: "It’s gone already: look at the cash. But we haven’t **lost** it. It’s [[variationmargin|margin]], and it comes back when the price falls, or as we deliver. What matters is still being here when it does.",
    }),
  },
  {
    id: "z-cash",
    day: FREEZE + 3,
    who: "euan",
    label: "The cupboard",
    rush: 2,
    also: (s) => s.loan === 0,
    facts: (s) => [
      Math.round(s.cash * 10) / 10,
      has(s, "facility") ? 1 : 0,
      s.sold,
      Math.round(soldGain(s) * 10) / 10,
    ],
    does: (s, picked) => {
      if (picked.flag === "drew") return draw(s);
      if (picked.flag === "closed") return deal(s, -s.sold);
      if (picked.flag === "rang") {
        return tell({ ...borrow(s, 20), loan: 20 }, "A bank has lent Kingsley £20m, at a price.");
      }
      return { ...s, ideas: s.ideas.filter((i) => i !== "facility") };
    },
    task: ([cash, bank, sold, gain]) => ({
      id: "z-cash",
      kind: "choice",
      title: "The cupboard",
      from: "euan",
      body: [
        `“We’ve **£${cash}m** left, and it’s colder tomorrow. ${bank ? `There’s the **£${FACILITY}m** bank [[facility]] we’ve never touched.` : "We never set up a bank [[facility]], and today’s a bad day to ask."} What do you think?”`,
      ],
      options: [
        bank
          ? {
              text: "“Draw it today, all of it. Banks lend umbrellas when it’s dry. I’d rather have it and not need it.”",
              marks: { judgement: 2 },
              reply:
                "Euan had the form filled in already. By the end of the week two other companies were asking the same banks, and the answers were slower.",
              flag: "drew",
            }
          : {
              text: "“Ring them now, before it gets worse. It’ll be dear, but running out of cash is dearer.”",
              marks: { judgement: 2 },
              effect: { profit: -3 },
              reply:
                "You got £20m, for a £3m fee and a lecture. In October it would’ve been twice as much for a third of the price.",
              flag: "rang",
            },
        ...(sold > 0
          ? [
              {
                text: "“Close all the hedges. If there aren’t any hedges then there aren’t any margin calls, and that’s the end of it.”",
                marks: { judgement: 0 },
                reply: `The calls stopped. So did the protection. You bought back at the very top, and turned a ${gain < 0 ? `${price(-gain).replace(".00", "")}m loss on paper` : "gain"} into the real thing, days before the price fell.`,
                flag: "closed",
              },
            ]
          : [
              {
                text: "“Stop paying the smaller bills for a week or two. They can wait until the price comes down, and nobody’ll mind.”",
                marks: { judgement: 0 },
                effect: { trust: -5 },
                reply:
                  "They minded. Two of them rang Ruth, one rang the papers, and by Friday the banks had heard that Kingsley wasn’t paying its bills.",
                flag: "waited",
              },
            ]),
        {
          text: "“Wait and see. There’s no point in paying a bank for money that we might not need. Ask me again on Friday.”",
          marks: { judgement: 0 },
          effect: { trust: -4 },
          reply:
            "Euan wrote down the time. On Friday the bank said it would “need to take that to committee”.",
          flag: "waited",
        },
      ],
    }),
  },
  {
    id: "z-halden",
    day: FREEZE + 4,
    who: "priya",
    label: "They’ve gone bust",
    rush: 2,
    facts: (s) => [
      told(s) ? 1 : 0,
      has(s, "netting") ? 1 : 0,
      s.flags.includes("halden-quiet") ? 1 : 0,
    ],
    task: ([was, net, quiet]) => {
      const loss = (HALDEN_MW * HALDEN_DAYS * 24 * (262 - HALDEN_AT)) / 1e6;
      return {
        id: "z-halden",
        kind: "scene",
        title: "They’ve gone bust",
        from: "priya",
        effect: { profit: -Math.round(loss * (net ? 5 : 10)) / 10 + (was ? 1.6 : 0) },
        body: [
          `**Airdrie-Owe-Nians** stopped trading at seven this morning. They’d sold us **${HALDEN_MW} MW** for the rest of the month at **${price(HALDEN_AT)}**. It won’t turn up, and it costs **£262** to buy again. That’s **${money(loss * 1e6)}**, and it’s called [[counterparty|counterparty risk]].`,
          net
            ? "The [[netting]] agreement’s in place, so what we owe them comes off what they owe us. That halves it."
            : "Without a [[netting]] agreement we still have to pay what we owe them, and queue up for what they owe us.",
          was
            ? "And you told Credit about them in December, so there’s a [[guarantee|bank guarantee]]. I rang the bank at five past. It’s ours."
            : quiet
              ? "They’d been late with their collateral since the autumn. Credit are asking who knew, and why there’s no [[guarantee|bank guarantee]]."
              : "Someone in a middle office might have noticed they’d been paying late, and got a [[guarantee|bank guarantee]] while they still could.",
        ],
      };
    },
  },
  from("b2-next", FREEZE + 5, "morag", "Who’s next?", {
    needs: "risk",
    also: (s) => has(s, "risk"),
  }),
  from("b2-homes", FREEZE + 6, "ruth", "70,000 homes", {
    also: (s) => s.cash > 25,
    does: (s, picked) => (picked.effect?.cash ? { ...s, back: -picked.effect.cash } : s),
  }),
  from("b3-hold", FREEZE + 7, "kris", "An idea", { also: (s) => s.plant && has(s, "desk") }),
  from("b3-paper", FREEZE + 8, "ruth", "The papers"),
  from("b3-never", FREEZE + 9, "alasdair", "“Never again”", { also: (s) => s.sold > 0 }),
  {
    id: "z-thaw",
    day: FREEZE + 12,
    who: "isla",
    label: "It’s raining!",
    rush: 8,
    facts: (s) => [
      Math.round(year(s.seed)[s.day - 3].winter - today(s).winter),
      Math.round(Math.max(0, marginFor(s, year(s.seed)[s.day - 3].winter - today(s).winter)) * 10) /
        10,
    ],
    task: ([fall, back]) => ({
      id: "z-thaw",
      kind: "scene",
      title: "It’s raining!",
      from: "isla",
      body: [
        `Look outside! It’s seven degrees and blowing a gale. Winter’s down **£${fall}** in three days, and every turbine in Scotland’s flat out. That’s what’s bringing the price down.`,
        back > 0
          ? `The exchange has sent **£${back}m** back. That’s the margin Euan was losing sleep over. It was ours all along.`
          : "Everyone’s gone home for a sleep. You should too.",
      ],
    }),
  },
];
