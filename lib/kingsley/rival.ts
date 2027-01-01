import {
  MAX_FARMS,
  addFarm,
  costOf,
  drawn,
  has,
  needsBoard,
  newKingsley,
  tell,
  value,
  type Kingsley,
} from "@/lib/kingsley/company";
import type { Moment } from "@/lib/kingsley/crisis";
import { startOf } from "@/lib/kingsley/starts";
import { DAYS, FREEZE, THAW, dateOf, year } from "@/lib/kingsley/year";
import { hash, random } from "@/lib/random";
import { num } from "@/lib/units";

/*
 * Greenwatt Morton: the same size as Kingsley on the first day, and after the same
 * sites and the same homes. How it does is settled by the seed, plus whatever
 * the player lets it have.
 */
export const RIVAL = "Morton";
/** In full, for signs, vans and first mentions */
export const RIVAL_IN_FULL = "Greenwatt Morton";

/** What the seed says about it: how fast it grows, and what the freeze costs it, in £m. */
function luck(s: Kingsley) {
  const next = random(hash(`${s.seed}:rival`));
  const [low, high] = startOf(s).rival;
  return { grows: low + next() * (high - low), hit: 2 + next() * 20 };
}

/** What power's been fetching so far against what it usually does. It's mostly wind too, so a cheap year's as hard on it as on Kingsley. */
const USUAL = 122;
const FEELS_IT = 1.4;
const dearness = (s: Kingsley, from: number) => {
  const days = year(s.seed).slice(from, Math.max(s.day, from + 1));
  return days.reduce((n, d) => n + d.power, 0) / days.length / USUAL;
};

/** What it'd fetch today, in £m, on the same terms as Kingsley. */
export function rivalWorth(s: Kingsley): number {
  const { day } = startOf(s);
  const { grows, hit } = luck(s);
  const along = (s.day - day) / (DAYS - day);
  const frozen = Math.min(1, Math.max(0, (s.day - FREEZE) / 8));
  return Math.max(
    5,
    value(newKingsley(s.seed, s.start)) +
      grows * along * dearness(s, day) ** FEELS_IT +
      (s.rival?.farms ?? 0) * 9 +
      (s.rival?.homes ?? 0) * 4 -
      hit * frozen,
  );
}

const gains = (s: Kingsley, what: "farms" | "homes"): Kingsley => ({
  ...s,
  rival: { farms: 0, homes: 0, ...s.rival, [what]: (s.rival?.[what] ?? 0) + 1 },
});

/** What's said about it when the cold's over. */
export function rivalNews(s: Kingsley): Kingsley {
  if (s.day !== THAW + 2) return s;
  const { hit } = luck(s);
  return tell(
    s,
    hit > 12
      ? `${RIVAL} hadn’t covered its winter. The freeze cost it £${Math.round(hit)}m.`
      : `${RIVAL} got through the freeze without much trouble. Annoying.`,
  );
}

const tenth = (n: number) => Math.round(n * 10) / 10;
const m = (n: number) => `£${n.toFixed(1)}m`;

const CARD = 1;
const NOTICE = 21;
const canBid = (s: Kingsley) =>
  s.farms < MAX_FARMS &&
  !needsBoard(s) &&
  !s.ruth &&
  !drawn(s) &&
  s.cash >= costOf(s, "farm") + CARD;
/** Word that a site's coming up, in time to have the money ready. */
const warning = (id: string, day: number, name: string): Moment => ({
  id: `${id}-soon`,
  day: day - NOTICE,
  who: "isla",
  label: "A site’s coming up",
  rush: 18,
  quiet: true,
  also: (s) => s.farms < MAX_FARMS,
  facts: (s) => [Math.ceil(costOf(s, "farm") + CARD), needsBoard(s) ? 1 : 0],
  task: ([ready, board]) => ({
    id: `${id}-soon`,
    kind: "scene",
    title: "A site’s coming up",
    from: "isla",
    body: [
      `**${name}** comes up for sale on **${dateOf(day)}**. It’s one of the windiest spots I’ve seen, and it should go for less than it costs to start from nothing.`,
      `They’ll want to see that we’ve got the money. If we have about **£${ready}m** in the bank that morning, we can bid for it. **${RIVAL_IN_FULL}** want it too, so it’s us or them.${board ? " It’d be our last one, so we’ll need **the boardroom** open by then as well." : ""}`,
    ],
  }),
});

/** A site that both of them want. The figures are kept with the job, as the price of a farm goes up with each one. */
function site(id: string, day: number, label: string, name: string, rising: boolean): Moment {
  const lost = (s: Kingsley) =>
    tell(
      gains(s, "farms"),
      `${name} went to ${RIVAL}.${s.farms < MAX_FARMS && !canBid(s) ? (needsBoard(s) ? " You couldn’t bid without a board." : " You hadn’t the money to bid.") : ""}`,
    );
  return {
    id,
    day,
    who: "isla",
    label,
    rush: 8,
    quiet: true,
    also: canBid,
    otherwise: lost,
    facts: (s) => {
      const next = random(hash(`${s.seed}:${id}`));
      const own = costOf(s, "farm");
      const base = own * (0.66 + next() * 0.06);
      if (rising) {
        const past = [base, base + 0.5, base + 1].map(tenth);
        return [own, ...past, tenth(base + 1.5), tenth(base + 1.2), tenth(base + 1.9), own + 1];
      }
      const past = [base + 0.6, base, base + 0.9].map(tenth);
      return [
        own,
        ...past,
        tenth(base + 0.6 + next() * 0.2),
        tenth(base + 0.3),
        tenth(base + 1.2),
        own + 1,
      ];
    },
    does: (s, picked) => {
      const [own, , , , , , mid, high] = s.facts[id];
      const bid = picked.flag === `${id}-high` ? high : picked.flag === `${id}-mid` ? mid : null;
      if (bid === null) return lost(s);
      if (s.cash < bid + 0.5 || s.farms >= MAX_FARMS) {
        return tell(
          lost(s),
          `Kingsley won ${name}, and couldn’t pay for it. The bank’s been quite sharp with Ruth.`,
        );
      }
      return tell(
        addFarm(s, bid),
        `Kingsley’s won ${name} for ${m(bid)}${bid < own ? `. That’s ${m(own - bid)} less than starting from nothing` : ""}.`,
      );
    },
    task: ([own, a, b, c, theirs, low, mid, high]) => ({
      id,
      kind: "choice",
      title: rising ? "Another site" : "A site for sale",
      from: "isla",
      body: [
        `“**${name}**’s up for sale, and it’s between us and **${RIVAL_IN_FULL}**. It’s windy, it’s got planning permission, and there’s room on the wires. We each put in **one bid** without seeing the other’s, and the higher one gets it. Building our next farm from nothing would cost **${m(own)}**.”`,
        `“${rising ? `${RIVAL} hate losing, so they go up each time.` : `${RIVAL} are careful with money.`} Their last three bids were **${m(a)}**, **${m(b)}** and **${m(c)}**. What do we write down?”`,
      ],
      options: [
        {
          text: `“${m(low)}. It’s ${rising ? "more than they paid last time" : "about what these go for"}, and there’s no sense in paying over the odds.”`,
          marks: { judgement: 1 },
          reply: `They bid **${m(theirs)}**, and it’s theirs. ${rising ? "Look at the three bids again. Each one’s about £0.5m more than the last, so the next one was easy to guess." : "They’d gone higher than that before, so they might again. The site was worth more to us than the money we saved."}`,
          flag: `${id}-low`,
        },
        {
          text: `“${m(mid)}. That should be just enough to beat them, and it’s still a good bit cheaper than starting from nothing.”`,
          marks: { judgement: 2 },
          reply: `They bid **${m(theirs)}**. It’s ours! You worked out what it was worth to us, then what it was worth to them, and paid something in between.`,
          flag: `${id}-mid`,
        },
        {
          text: `“${m(high)}. I don’t care what it costs, I’m not having them put their turbines up where we can see them from the office.”`,
          marks: { judgement: 0 },
          reply: `It’s ours. They bid **${m(theirs)}**. You’ve paid more than it’d cost to build one from nothing, and that’s the [[winnerscurse|winner’s curse]].`,
          flag: `${id}-high`,
        },
      ],
    }),
  };
}

const STAY = 0.2;
const LEAVE = 1.2;
const MATCH = 3;
/** The homes they'd like to have. One for the long game and one for the short one. */
const poach = (id: string, day: number): Moment => ({
  id,
  day,
  who: "ruth",
  label: "They want our homes",
  rush: 8,
  quiet: true,
  also: (s) => s.homes > 0,
  facts: (s) => [s.homes],
  does: (s, picked) => (picked.flag === `${id}-gone` ? gains(s, "homes") : s),
  task: ([homes]) => ({
    id,
    kind: "choice",
    title: "They want our homes",
    from: "ruth",
    body: [
      `“${RIVAL} are writing to all **${num(homes * 50)},000** of our homes. **£60 off** if they switch. When they tried it on someone else, about **one in five** went.”`,
      `“Losing that many would cost us about **${m(LEAVE * homes)}**. What do we do?”`,
    ],
    options: [
      {
        text: "“Give everyone £60 off as well, today. Nobody’s going to leave us for an offer that we’ve already matched.”",
        marks: { judgement: 1, people: 1 },
        effect: { profit: -MATCH * homes },
        reply: `Nobody left. It cost **${m(MATCH * homes)}**, to save ${m(LEAVE * homes)}. Four in five of them were never going anywhere.`,
      },
      {
        text: "“Ring the ones whose deals are nearly up, and offer them the same price for another year. Leave the rest alone.”",
        marks: { judgement: 2, people: 2 },
        effect: { profit: -tenth(STAY * homes), trust: 3 },
        reply: `It took a week on the phones and cost **${m(STAY * homes)}**. Hardly anyone left, and a few said it was the first time a power company had ever rung them with good news.`,
      },
      {
        text: "“Do nothing. It’s a hassle to switch and it’s only £60, so I’d be surprised if we lost more than a handful of them.”",
        marks: { judgement: 0, people: 0 },
        effect: { profit: -tenth(LEAVE * homes), trust: -4 },
        reply:
          "One in five, just as Ruth said. It isn’t a hassle any more: it takes about four minutes on a phone.",
        flag: `${id}-gone`,
      },
    ],
  }),
});

export const RIVALRY: Moment[] = [
  warning("r-hill", 90, "Jaggy Hill"),
  site("r-hill", 90, "A site for sale", "Jaggy Hill", false),
  poach("r-homes", 124),
  warning("r-hill-two", 190, "Thistle Brae"),
  site("r-hill-two", 190, "Another site", "Thistle Brae", true),
  {
    id: "r-kris",
    day: 208,
    who: "kris",
    label: "I’ve had an offer",
    needs: "desk",
    rush: 8,
    quiet: true,
    also: (s) => has(s, "desk"),
    task: () => ({
      id: "r-kris",
      kind: "choice",
      title: "I’ve had an offer",
      from: "kris",
      body: [
        `“I wanted you to hear it from me. **${RIVAL_IN_FULL}** have offered me half as much again. I like it here. But I’ve been in the same seat for six years, and my wife’s seen the letter.”`,
      ],
      options: [
        {
          text: "“I’ll give you double. Don’t tell anyone else, sign here, and we’ll say no more about it. I can’t lose you before winter.”",
          marks: { judgement: 0, people: 1 },
          effect: { profit: -0.9 },
          reply:
            "He signed. By Friday the whole desk knew, and three of them had letters of their own. Yours was the first office secret to last under an hour.",
        },
        {
          text: "“I’d hate to lose you. Let’s talk about what you’d like to be doing next, and I’ll get your pay looked at properly.”",
          marks: { judgement: 2, people: 2 },
          effect: { profit: -0.2, trust: 3 },
          reply:
            "He wanted to train the new ones, and nobody had ever asked. He’s staying, for a fair rise and a title. The letter’s in the recycling.",
        },
        {
          text: "“Then you should take it. Nobody’s that special, and there are plenty of traders about who’d love to have your seat.”",
          marks: { judgement: 0, people: 0 },
          effect: { profit: -0.8, trust: -4 },
          reply: `He took it. The new head of trading started in three weeks and was good by February. ${RIVAL} had Kris, and everything he knew, by Monday.`,
        },
      ],
    }),
  },
  poach("r-homes-winter", 283),
];
