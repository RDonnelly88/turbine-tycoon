import {
  FACILITY,
  IDEAS,
  PARK,
  PLANT_UPKEEP,
  RATION,
  SEA,
  TARIFF,
  has,
  type Buy,
  type Idea,
  type Kingsley,
} from "@/lib/kingsley/company";
import { WINTER } from "@/lib/kingsley/year";
import type { Person } from "@/lib/people";
import { pct } from "@/lib/units";

/** Something to buy that comes with somebody. Morag has a sheet of her own, as she's got VaR to explain. */
export type Met = Exclude<Buy, Idea | "risk">;
type Intro = {
  who: Person;
  title: string;
  says: (s: Kingsley) => string[];
  /** What to do about it, and where */ next: (s: Kingsley) => {
    text: string;
    open?: "trade" | "build" | "ideas";
  };
};

/** What whoever's in charge says, the first time you buy what they look after. */
export const INTROS: Record<Met, Intro> = {
  farm: {
    who: "skye",
    title: "Meet Skye",
    says: () => [
      "“Skye Muirhead. I look after the wind farms, so I’ve got the best view in the company.”",
      "“This one will make about **50 MW** on average, and more than that in winter. It doesn’t need any fuel, so the wind does the work and I mostly tell people how tall it is.”",
    ],
    next: (s) =>
      has(s, "desk")
        ? {
            text: "You’ve more of the winter to sell now, so have another look at how much is covered.",
            open: "trade",
          }
        : {
            text: "To sell winter’s wind before it’s blown, you’ll need a trading desk.",
            open: "build",
          },
  },
  desk: {
    who: "kris",
    title: "Meet Kris",
    says: (s) => [
      "“Kris Wilson. That’s my team, and yes, we do need all those screens.”",
      "“You make the power, and we sell the winter’s before it’s blown. You say how much, and when. We’ll tell you it’s a great idea either way.”",
      ...(s.day < WINTER
        ? [
            "“**Why only the winter?** It’s windier, everyone’s cold, and the price jumps about, so that’s where most of the money is. Summer’s power just gets sold day by day. Bigger desks sell summers too, and years ahead. We’ve one winter and one kettle, so let’s start there.”",
          ]
        : []),
    ],
    next: (s) =>
      s.farms
        ? {
            text: "Try selling **20 MW** of the winter. No cash comes in on the day, but you’ll know what price you’re getting.",
            open: "trade",
          }
        : {
            text: "Buy some of the winter for your homes, so you know what it’ll cost.",
            open: "trade",
          },
  },
  office: {
    who: "priya",
    title: "Meet Priya",
    says: () => [
      "“Priya Craigen. I check every deal against what the other side thinks we agreed. You’d be amazed.”",
      "“Until today nobody was looking, so every few weeks one went wrong and cost you money. That stops now.”",
    ],
    next: () => ({
      text: "There’s nothing to do. But look out for **Netting agreements** in Ideas, which halve what you lose if a company we deal with goes bust.",
    }),
  },
  board: {
    who: "catriona",
    title: "Meet the board",
    says: (s) => [
      "“Catriona Ashcroft. I look after the money, Euan talks to the banks, and Alasdair asks the awkward questions. Ruth brings the biscuits.”",
      s.loan
        ? "“We owe a bank already, so nobody’s going to lend us any more. But the hard decisions will come to this table, and you’ll be glad of the company.”"
        : `“The banks will talk to us now. A [[facility|bank facility]] is **£${FACILITY}m** you can draw on if you’re caught short of cash. Get it agreed while you don’t need it, because they’re much less keen once you do.”`,
    ],
    next: (s) =>
      s.loan
        ? { text: "There’s nothing to do for now." }
        : {
            text: `It’s in Ideas, for ${IDEAS.facility.know} know-how and a £${IDEAS.facility.fee}m fee.`,
            open: "ideas",
          },
  },
  plant: {
    who: "mark",
    title: "Meet Mark",
    says: () => [
      "“Mark Doolan. Welcome to **Firehill**. Mind your head. And that. And that.”",
      "“When the wind drops, we’re your cover. We run when power’s worth more than the gas and carbon it takes to make it, and sit quiet when it isn’t. A quiet day here means your turbines are busy, and that’s fine by me.”",
      `“One thing. In a proper freeze **everybody** wants gas. We’d get enough to run at about **${pct(RATION)}**, unless somebody books it. I’m not saying who.”`,
    ],
    next: () => ({
      text: `It runs itself. If there’s steam coming off the chimneys, it’s on. Looking after it costs about **£${Math.round(PLANT_UPKEEP * 1000)}k** a day either way.`,
    }),
  },
  battery: {
    who: "isla",
    title: "The battery’s in",
    says: () => [
      "“I’ve wanted one of these since my first day. Can I name it?”",
      "“It fills up when power’s cheap, which is often when it’s windy, and sells it back when it’s dear. The bigger the gap between the two, the more it makes.”",
    ],
    next: () => ({ text: "It runs itself. What it makes is in Accounts, on its own line." }),
  },
  sea: {
    who: "skye",
    title: "Thistle Bank",
    says: () => [
      `“We’ve bought **${SEA.mw} MW** of a wind farm twelve miles out to [[offshore|sea]]. I went to see it. I was sick twice and I’d go back tomorrow.”`,
      "“It blows harder out there, and it’s hardly ever still. When ours are standing about on a calm day, that one’s usually turning. The seals don’t seem to mind.”",
    ],
    next: (s) =>
      has(s, "desk")
        ? {
            text: "That’s a lot more of the winter to sell. Have a look at how much is covered.",
            open: "trade",
          }
        : { text: "To sell its winter power ahead you’d need a trading desk.", open: "build" },
  },
  park: {
    who: "isla",
    title: "The battery park’s in",
    says: () => [
      `“**${PARK.mwh.toLocaleString("en-GB")} MWh**. That’s every kettle in Glasgow, for an evening. I’ve named them all after left backs.”`,
      "“It’s the same trick as the first one, only more of it. It does best when prices are all over the place, so it’s the one thing here that’s looking forward to the cold.”",
    ],
    next: () => ({
      text: "It runs itself, and there’s nobody left on the site who can hear properly.",
    }),
  },
  homes: {
    who: "fiona",
    title: "Meet Fiona",
    says: () => [
      "“Fiona Bannigan. I send out the bills, so 50,000 people now know my name.”",
      `“They pay a fixed **£${TARIFF}** a MWh, whatever their power costs us that day. So cheap days are good, dear days aren’t, and having wind of our own evens it out.”`,
    ],
    next: (s) =>
      s.farms
        ? {
            text: "Their winter power counts as covered, so you’ll need to sell a bit less of it ahead.",
          }
        : {
            text: "They’ll need power this winter, whatever it costs. Find it ahead if you can.",
            open: "build",
          },
  },
};
export const isMet = (key: string): key is Met => key in INTROS;
