import {
  MAX_FARMS,
  addFarm,
  costOf,
  needsBoard,
  tell,
  today,
  type Kingsley,
} from "@/lib/kingsley/company";
import type { Moment } from "@/lib/kingsley/crisis";
import { RIVAL_IN_FULL } from "@/lib/kingsley/rival";
import { dateOf } from "@/lib/kingsley/year";
import { hash, random } from "@/lib/random";
import { CFD } from "@/lib/today";

/*
 * The summer's CfD round. The contract's won before the farm's built, and a lender
 * will put up far more against a price that's fixed. Everyone who wins gets the
 * same price, so the best thing to ask for is the least you'd be happy with.
 */
const DAY = 112;
const NOTICE = 12;
/** What's left for Kingsley to find once the lender's put its share in, in £m */
const SHARE = 3;
const TOO_LOW = 45;

const room = (s: Kingsley) => s.farms < MAX_FARMS;
const canEnter = (s: Kingsley) => room(s) && !needsBoard(s) && !s.ruth && s.cash >= SHARE + 1;
const passed = (s: Kingsley) =>
  room(s)
    ? tell(
        s,
        `The CfD round’s closed. You ${needsBoard(s) ? "couldn’t go in for it without a board" : "hadn’t the money to go in for it"}.`,
      )
    : s;

export const ROUND: Moment[] = [
  {
    id: "c-soon",
    day: DAY - NOTICE,
    who: "isla",
    label: "A CfD round’s opening",
    rush: 10,
    quiet: true,
    also: room,
    facts: (s) => [costOf(s, "farm"), needsBoard(s) ? 1 : 0],
    task: ([own, board]) => ({
      id: "c-soon",
      kind: "scene",
      title: "A CfD round’s opening",
      from: "isla",
      body: [
        "The next [[cfd|CfD]] round’s about to open, and we’ve got a site with planning permission that we could bid in. A CfD fixes what a **new** wind farm earns for each MWh, for **20 years**. If power’s cheaper than that, it’s topped up. If it’s dearer, it **pays the extra back**.",
        `Lenders love a fixed price, so they’d put up nearly all the money. Our share would be **£${SHARE}m**, instead of **£${own}m**. Bids go in on **${dateOf(DAY)}**, so have **£${SHARE + 1}m** in the bank by then.${board ? " It’d be our last farm, so we’ll need **the boardroom** open too." : ""}`,
      ],
    }),
  },
  {
    id: "c-round",
    day: DAY,
    who: "isla",
    label: "What do we ask for?",
    rush: 8,
    quiet: true,
    also: canEnter,
    otherwise: passed,
    facts: (s) => {
      const next = random(hash(`${s.seed}:cfd`));
      const settles = 70 + Math.floor(next() * 9);
      return [settles - 5 - Math.floor(next() * 4), settles, Math.round(today(s).power)];
    },
    does: (s, picked) => {
      if (picked.flag !== "c-won") return s;
      if (s.cash < SHARE + 0.5 || !room(s)) {
        return tell(
          s,
          `Kingsley won a CfD, and couldn’t ${room(s) ? "pay for its share of the farm" : "find a site to use it on"}. Ruth’s had to give it back.`,
        );
      }
      const strike = s.facts["c-round"][1];
      return tell(
        { ...addFarm(s, SHARE), cfd: strike },
        `Kingsley’s won a CfD. The new wind farm gets £${strike} a MWh, whatever power costs.`,
      );
    },
    task: ([least, settles, power]) => ({
      id: "c-round",
      kind: "choice",
      title: "What do we ask for?",
      from: "isla",
      body: [
        "“The [[allocation|CfD round]]’s today. We put down the lowest price we’d take for each MWh, and the cheapest bids win. **Everyone who wins gets the same price**, which is set by the dearest bid that got in.”",
        `“The most we can ask for is **£${CFD.cap}**. Last time it came out at **£${CFD.last}**. With the lender paid, we’d want at least **£${least}** to be glad we built it. Power’s **£${power}** today. What do we put?”`,
      ],
      options: [
        {
          text: `“£${CFD.cap}. If that’s the most they’ll let us ask for, let’s ask for it.”`,
          marks: { judgement: 0 },
          reply: `So did ${RIVAL_IN_FULL}, and neither of you got one. It came out at **£${settles}**. Plenty of others could build for less than £${CFD.cap}, and said so.`,
        },
        {
          text: `“£${least}. It’s the least we’d be happy with, and we’ll get more than that if the others ask for more.”`,
          marks: { judgement: 2 },
          reply: `You’re in, and it came out at **£${settles}**. That’s your [[strike|strike price]]. When everyone gets the same, you can’t lose by saying what you really need. The farm earns £${settles} from now on. When power’s dearer than that, the extra goes back towards people’s bills.`,
          flag: "c-won",
        },
        {
          text: `“£${TOO_LOW}. Nobody’s going to go lower than that, so we’re sure to get one.”`,
          marks: { judgement: 1 },
          reply: `You’re in, and you got away with it. It came out at **£${settles}**, and everyone gets the same. If enough of the others had been as keen, it’d have come out at £${TOO_LOW}, and we’d have lost money on that site for 20 years.`,
          flag: "c-won",
        },
        {
          text: "“Nothing. I’d sooner take whatever the market’s paying than be stuck at seventy-odd.”",
          marks: { judgement: 1 },
          reply: `It came out at **£${settles}**. You’ll be glad you kept out while power’s dear. But nobody knows what it’ll be in five years, never mind twenty, and it’s the fixed price that gets a lender to pay for most of the farm. We’ve still got the site.`,
        },
      ],
    }),
  },
];
