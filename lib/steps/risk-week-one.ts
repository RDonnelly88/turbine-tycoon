import { DESK_MW, LIMITS, hedged } from "@/lib/book";
import { PERIODS, carbonOn, gasOn, powerOn, sparkOn, volume } from "@/lib/market";
import { simpleVar } from "@/lib/risk";
import type { DayPlan } from "@/lib/tasks";
import {
  CPS,
  EFFICIENCY,
  MWH_PER_THERM,
  POWER_CO2,
  carbonLeg,
  gasLeg,
  gasMwh,
  money,
  num,
  pct,
  price,
} from "@/lib/units";

const HOURS = num(PERIODS.s27.hours);
const deskMwh = volume(DESK_MW, "s27");
const m = (n: number) => n / 1e6;

/* Day two: the desk's profit, and the deal that was put in at the wrong price */
const move2 = powerOn(2, "s27") - powerOn(1, "s27");
const explained = deskMwh * move2;
const SLIP = 2.35;
const slipMw = 40;
const unexplained = volume(slipMw, "s27") * SLIP;
const paidPrice = powerOn(1, "s27") + 0.35;

/* Day three: a gas deal in the wrong units */
const THERMS = 40_000;
const realValue = (THERMS * 28 * gasOn(3, "feb")) / 100;
const shownValue = THERMS * 28 * gasMwh(gasOn(3, "feb"));

/* Days three and four: the same position, before and after the cold snap */
const VOL = { before: 0.038, after: 0.046 };
const var3 = simpleVar(deskMwh, powerOn(3, "s27"), VOL.before);
export const var4 = simpleVar(deskMwh, powerOn(4, "s27"), VOL.after);

/* Day five: margin on the cleared sales */
const CLEARED = 200;
export const marginCall = volume(CLEARED, "s27") * (powerOn(5, "s27") - powerOn(3, "s27"));

export const WEEK_ONE: DayPlan[] = [
  {
    date: "Monday 11 January",
    title: "First morning",
    weather: "calm",
    aim: "What the second line is for, and why it keeps its own numbers.",
    tasks: [
      {
        id: "1-hello",
        kind: "scene",
        title: "The second line",
        from: "morag",
        people: ["morag", "dev", "kris", "priya", "euan", "fiona", "catriona", "alasdair"],
        body: [
          "Morning. Prices can move Kingsley’s profit by hundreds of millions, so most of what the wind, the hydro and the gas plant will make is sold ahead. That’s the [[hedge|hedging]]. Our job is to know if it’s working.",
          "Kris’s desk does the trades. They’re the first line: they take the risk and manage it. **You’re the [[threelines|second line]].** You don’t trade. You work out what the exposure really is, check it against the limits, and tell the CFO and the board in words they can use.",
          "Tap any underlined word for what it means. The policy and a crib sheet of conversions are at the top of the page whenever you need them.",
        ],
      },
      {
        id: "1-over",
        kind: "scene",
        title: "I found your name",
        from: "dev",
        when: (f) => f.includes("desk-over"),
        body: [
          "Awkward one. I was reading back through the breach log, to learn the format, and there’s a small trading book in November that went over its limits. It’s got your initials on it.",
          "Nobody’s cross. But that’s what one looks like from this side: a time, a number, and no reason written down. It’s the missing reason that costs us the afternoon.",
        ],
      },
      {
        id: "1-clean",
        kind: "scene",
        title: "I looked you up",
        from: "dev",
        when: (f) => f.includes("desk-clean"),
        body: [
          "I was reading back through the breach log, to learn the format, and saw that the small trading book in November isn’t in it. Twenty days and not one line. That was you, wasn’t it?",
          "From here that looks like nothing at all. Most of what we do is making sure that there’s nothing to see, and being able to prove it.",
        ],
      },
      {
        id: "1-screen",
        kind: "scene",
        market: true,
        title: "The morning screen",
        from: "dev",
        body: [
          "Every day starts here: last night’s closes, and the move since the night before. **Feb-27** is next month. **Sum-27** and **Win-27** are six-month [[season|seasons]].",
          "Gas is in pence a [[therm]], power in £/MWh and carbon in £ a tonne. The last column is the [[cleanspark|clean spark spread]]: what a gas plant earns on each MWh once it’s paid for gas and carbon. Gas plants tend to set the power price, so the first three move together.",
        ],
      },
      {
        id: "1-therms",
        kind: "sum",
        title: "Pence to pounds",
        from: "dev",
        body: [
          `Half our reports are in £/MWh and gas comes in pence a therm. February gas closed at **${gasOn(1, "feb")}p a therm**. What’s that in £/MWh of gas?`,
        ],
        answer: gasMwh(gasOn(1, "feb")),
        unit: "£/MWh",
        dp: 2,
        hint: `Turn pence into pounds, then divide by how many MWh there are in a therm: ${MWH_PER_THERM}.`,
        help: ["pounds", "therm"],
        steps: [
          `${gasOn(1, "feb")}p ÷ 100 = £${(gasOn(1, "feb") / 100).toFixed(2)} a therm`,
          `£${(gasOn(1, "feb") / 100).toFixed(2)} ÷ ${MWH_PER_THERM} = ${price(gasMwh(gasOn(1, "feb")))}/MWh`,
        ],
        so: "A quick check for your head: pence a therm times 0.34 gives £/MWh. If a gas number looks about three times too big, someone’s left it in pence a therm.",
      },
      {
        id: "1-recon",
        kind: "recon",
        title: "Your first reconciliation",
        from: "dev",
        body: [
          "Friday’s deals. On the left is what’s in the trading system, on the right the [[confirmation]] the other side sent. They should match. Tap any deal that doesn’t, and say what’s wrong with it.",
        ],
        deals: [
          {
            id: "K-4101",
            system: {
              side: "Sell",
              size: "25 MW",
              what: "Sum-27 power",
              price: "£118.40",
              party: "Clydro",
            },
            paper: {
              side: "Sell",
              size: "25 MW",
              what: "Sum-27 power",
              price: "£118.40",
              party: "Clydro",
            },
          },
          {
            id: "K-4102",
            system: {
              side: "Sell",
              size: "5 MW",
              what: "Win-27 power",
              price: "£134.10",
              party: "Airdrie-Owe-Nians",
            },
            paper: {
              side: "Sell",
              size: "50 MW",
              what: "Win-27 power",
              price: "£134.10",
              party: "Airdrie-Owe-Nians",
            },
            fault: {
              cause: "Wrong volume",
              why: `A zero was dropped. The report shows 45 MW less sold than there is, which over a winter is ${num(volume(45, "w27"))} MWh, about ${money(volume(45, "w27") * 134.1)} of power.`,
            },
          },
          {
            id: "K-4103",
            system: {
              side: "Buy",
              size: "30 MW",
              what: "Feb-27 power",
              price: "£156.75",
              party: "Dunfirmline",
            },
            paper: {
              side: "Buy",
              size: "30 MW",
              what: "Feb-27 power",
              price: "£156.75",
              party: "Dunfirmline",
            },
          },
          {
            id: "K-4104",
            system: {
              side: "Sell",
              size: "20 kt",
              what: "Dec-27 UKA",
              price: "£67.90",
              party: "Exchange",
            },
            paper: {
              side: "Sell",
              size: "20 kt",
              what: "Dec-27 UKA",
              price: "£67.90",
              party: "Exchange",
            },
          },
        ],
        so: "The system isn’t the truth. It’s one record of it. A [[reconciliation]] only works because the second source is independent of the first.",
      },
      {
        id: "1-shortcut",
        kind: "choice",
        title: "A friendly offer",
        from: "kris",
        body: [
          "“Welcome aboard! Listen, your predecessor and I had a tidy arrangement. My desk sends you our exposure figure at eight, you drop it in the pack, and we both get a coffee. Saves you rebuilding it every morning. Deal?”",
        ],
        options: [
          {
            text: "“Send it over, please. I’ll still build mine from the deal data, and we can go through any difference before the pack goes out.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "Right on both counts. You keep an independent number, and Kris hears about differences from you first and not from the CFO. That’s most of the relationship.",
            flag: "independent",
          },
          {
            text: "“Sounds good. You’re closer to the positions than I am, and one agreed number is better for the CFO than two that don’t match. I’ll check it over before it goes out.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "Easy, and fatal. If your number is Kris’s number, there’s no second line. Any mistake on the desk goes straight to the CFO with your name on it.",
            flag: "copied",
          },
          {
            text: "“Thanks, but no. Risk has to be independent, so I can’t take figures from Trading. Please don’t send me anything, and I’ll let you know if I find a problem.”",
            marks: { judgement: 1, people: 0 },
            reply:
              "You’ve kept your independence but thrown away a useful check. Two numbers built separately and compared are better than one. And you’ll need Kris’s help by Wednesday.",
          },
        ],
      },
    ],
    learned: [
      "The first line owns the risk. The second line measures it independently and says so out loud.",
      "A reconciliation needs two sources that don’t share a mistake.",
      "Pence a therm × 0.34 ≈ £/MWh.",
    ],
  },
  {
    date: "Tuesday 12 January",
    title: "Where did the money go?",
    weather: "windy",
    aim: "Explaining a day’s profit from the position and the price move.",
    tasks: [
      {
        id: "2-copied",
        kind: "scene",
        title: "About yesterday",
        from: "morag",
        when: (f) => f.includes("copied"),
        body: [
          "A word. Yesterday’s pack used the desk’s own exposure figure, which still had that 5 MW deal in it. You’d found the error an hour before. The CFO read the wrong number.",
          "I’ve told Catriona it’s corrected. Build it yourself from now on.",
        ],
      },
      {
        id: "2-screen",
        kind: "scene",
        market: true,
        title: "Gas is up",
        from: "dev",
        body: [
          "A Norwegian gas field went down overnight. February gas is up 11p. Look how much less the summer moved: the market thinks it’ll be fixed by then.",
        ],
      },
      {
        id: "2-spark",
        kind: "sum",
        title: "What’s a gas plant making?",
        from: "morag",
        body: [
          `Catriona will ask whether dearer gas hurts our plant. Work out February’s [[cleanspark|clean spark spread]]. Power is **${price(powerOn(2, "feb"))}**, gas **${gasOn(2, "feb")}p a therm**, carbon **${price(carbonOn(2, "feb"))}** plus **£${CPS}** of [[cps|Carbon Price Support]].`,
        ],
        answer: sparkOn(2, "feb"),
        unit: "£/MWh",
        dp: 2,
        hint: `Gas for 1 MWh of power: convert to £/MWh, then ÷ ${EFFICIENCY}. Carbon for 1 MWh of power: 0.3745 × (allowance + £${CPS}). Take both off the power price. You can type the whole sum in the box.`,
        help: ["pounds", "therm", "plant", "tax", "carbon"],
        steps: [
          `Gas: ${gasOn(2, "feb")} ÷ 100 ÷ ${MWH_PER_THERM} ÷ ${EFFICIENCY} = ${price(gasLeg(gasOn(2, "feb")))}`,
          `Carbon: (${carbonOn(2, "feb").toFixed(2)} + ${CPS}) × ${POWER_CO2.toFixed(4)} = ${price(carbonLeg(carbonOn(2, "feb")))}`,
          `${price(powerOn(2, "feb"))} − ${price(gasLeg(gasOn(2, "feb")))} − ${price(carbonLeg(carbonOn(2, "feb")))} = ${price(sparkOn(2, "feb"))}`,
        ],
        so: "Gas went up 6% and the plant’s margin barely moved, because power went up with it. The plant’s risk is the spread. The wind farms’ risk is the whole power price.",
      },
      {
        id: "2-explain",
        kind: "sum",
        title: "Explain the profit",
        from: "priya",
        body: [
          `Trading was [[long]] **${DESK_MW} MW** of Sum-27 power all day. That’s ${HOURS} hours. The price went from **${price(powerOn(1, "s27"))}** to **${price(powerOn(2, "s27"))}**. How much should they have made, in £ millions?`,
        ],
        answer: m(explained),
        unit: "£m",
        dp: 2,
        hint: "MW × hours gives MWh. MWh × the price move gives £. Then divide by a million.",
        help: ["season", "million"],
        steps: [
          `${DESK_MW} MW × ${HOURS} h = ${num(deskMwh)} MWh`,
          `${price(powerOn(2, "s27"))} − ${price(powerOn(1, "s27"))} = ${price(move2)}`,
          `${num(deskMwh)} × ${price(move2)} = ${money(explained)}`,
        ],
        so: "That’s [[delta]] times the move, and it should account for most of the day.",
      },
      {
        id: "2-gap",
        kind: "choice",
        title: `The desk says ${money(explained + unexplained)}`,
        from: "priya",
        body: [
          `“The system has the desk up **${money(explained + unexplained)}**, so there’s **${money(unexplained)}** we can’t explain. The pack’s due at 9:30 and it’s 9:05. What do you want to do?”`,
        ],
        options: [
          {
            text: "Send it on time with the gap shown as unexplained, and get Dev and Priya looking for the cause now.",
            marks: { judgement: 2, people: 1 },
            reply: `The policy says exactly this: over ${money(LIMITS.unexplained)}, find it first or say it’s unexplained. The CFO gets a number on time and knows which part not to lean on.`,
          },
          {
            text: "Send it on time with the gap under “other movements” so the total ties, and have Dev look into it once the morning’s out of the way.",
            marks: { judgement: 0, people: 1 },
            reply:
              "A plug. The report now looks clean, which is worse than looking wrong: nobody will ask. This is how small errors get to be big ones.",
          },
          {
            text: "Hold the pack until the gap’s been found, and tell Catriona it’ll be late. She’d sooner have it right than on time.",
            marks: { judgement: 1, people: 0 },
            reply:
              "You can’t send what you can’t stand behind, but nobody asked you to. Everything else in the pack is sound, and the CFO is now making decisions with nothing at all.",
          },
        ],
      },
      {
        id: "2-recon",
        kind: "recon",
        title: "Find the gap",
        from: "priya",
        body: [
          `Monday’s new deals. One of these is worth **${money(unexplained)}** too much. Which, and why?`,
        ],
        deals: [
          {
            id: "K-4110",
            system: {
              side: "Buy",
              size: "15 MW",
              what: "Sum-27 power",
              price: price(paidPrice - 0.2),
              party: "Airdrie-Owe-Nians",
            },
            paper: {
              side: "Buy",
              size: "15 MW",
              what: "Sum-27 power",
              price: price(paidPrice - 0.2),
              party: "Airdrie-Owe-Nians",
            },
          },
          {
            id: "K-4111",
            system: {
              side: "Sell",
              size: "15 MW",
              what: "Sum-27 power",
              price: price(paidPrice + 0.1),
              party: "Exchange",
            },
            paper: {
              side: "Sell",
              size: "15 MW",
              what: "Sum-27 power",
              price: price(paidPrice + 0.1),
              party: "Exchange",
            },
          },
          {
            id: "K-4112",
            system: {
              side: "Buy",
              size: `${slipMw} MW`,
              what: "Sum-27 power",
              price: price(paidPrice - SLIP),
              party: "Clydro",
            },
            paper: {
              side: "Buy",
              size: `${slipMw} MW`,
              what: "Sum-27 power",
              price: price(paidPrice),
              party: "Clydro",
            },
            fault: {
              cause: "Wrong price",
              why: `Bought at ${price(paidPrice)}, recorded as ${price(paidPrice - SLIP)}. The system thinks the desk got it £${SLIP} cheaper than it did: ${slipMw} MW × ${HOURS} h × £${SLIP} = ${money(unexplained)} of profit that isn’t there.`,
            },
          },
          {
            id: "K-4113",
            system: {
              side: "Sell",
              size: `${slipMw} MW`,
              what: "Sum-27 power",
              price: price(paidPrice + 0.05),
              party: "Dunfirmline",
            },
            paper: {
              side: "Sell",
              size: `${slipMw} MW`,
              what: "Sum-27 power",
              price: price(paidPrice + 0.05),
              party: "Dunfirmline",
            },
          },
          {
            id: "K-4114",
            system: {
              side: "Buy",
              size: "10 MW",
              what: "Win-27 power",
              price: "£136.60",
              party: "Airdrie-Owe-Nians",
            },
            paper: {
              side: "Buy",
              size: "10 MW",
              what: "Win-27 power",
              price: "£136.60",
              party: "Airdrie-Owe-Nians",
            },
          },
        ],
        so: "A profit on the day a deal’s done needs a reason. Deals are struck at the market price, so on day one they should be worth about nothing.",
      },
      {
        id: "2-fix",
        kind: "choice",
        title: "Who fixes it?",
        from: "dev",
        body: [
          "“Found it! I’ve got admin rights on the trading system from my old job. Shall I just correct the price? Two minutes.”",
        ],
        options: [
          {
            text: "“No. Send Priya the evidence, she corrects it, and we check tomorrow. And let’s get those rights taken off you.”",
            marks: { judgement: 2, people: 1 },
            reply:
              "Whoever checks a record mustn’t be able to change it. That’s [[segregation|segregation of duties]], and an auditor would have found Dev’s access sooner or later.",
          },
          {
            text: "“Go on then, but take a screenshot before and after, and note down what you changed and why so there’s a proper trail.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "Now the second line is editing the first line’s book. Next time there’s an odd number, you’re one of the people who might have caused it.",
          },
          {
            text: "“Leave it. It’s under half a million, so under the policy it isn’t material, and Priya’s team has enough on.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "Below the level for same-day reporting, yes, but the policy still says log it and fix it within five days. A wrong deal price stays wrong until delivery.",
          },
        ],
      },
    ],
    learned: [
      "Volume × price move should explain most of a day’s profit. Chase what’s left.",
      "Never plug a gap. Label it.",
      "The people who check records don’t edit them.",
    ],
  },
  {
    date: "Wednesday 13 January",
    title: "Out by thirty-four",
    weather: "calm",
    aim: "Three kinds of break, reading a limits page, and where numbers come from.",
    tasks: [
      {
        id: "3-recon",
        kind: "recon",
        title: "Three things wrong",
        from: "dev",
        body: ["A busier one. Three of these don’t agree."],
        deals: [
          {
            id: "K-4120",
            system: {
              side: "Buy",
              size: "20 MW",
              what: "Feb-27 power",
              price: "£163.20",
              party: "Dunfirmline",
            },
            paper: {
              side: "Buy",
              size: "20 MW",
              what: "Feb-27 power",
              price: "£163.20",
              party: "Dunfirmline",
            },
          },
          {
            id: "K-4121",
            system: {
              side: "Sell",
              size: "40,000 MWh/d",
              what: "Feb-27 gas",
              price: "178.00p",
              party: "Airdrie-Owe-Nians",
            },
            paper: {
              side: "Sell",
              size: "40,000 th/d",
              what: "Feb-27 gas",
              price: "178.00p",
              party: "Airdrie-Owe-Nians",
            },
            fault: {
              cause: "Wrong units",
              why: "40,000 therms a day went in as 40,000 MWh a day. One MWh is 34 therms, so the deal is 34 times too big.",
            },
          },
          {
            id: "K-4122",
            system: {
              side: "Sell",
              size: "35 MW",
              what: "Win-27 power",
              price: "£137.45",
              party: "Clydro",
            },
            paper: {
              side: "Sell",
              size: "35 MW",
              what: "Win-27 power",
              price: "£137.45",
              party: "Clydro",
            },
          },
          {
            id: "K-4123",
            system: {
              side: "Buy",
              size: "25 MW",
              what: "Sum-27 power",
              price: "£121.05",
              party: "Exchange",
            },
            paper: {
              side: "Sell",
              size: "25 MW",
              what: "Sum-27 power",
              price: "£121.05",
              party: "Exchange",
            },
            fault: {
              cause: "Wrong direction",
              why: `A sale recorded as a purchase. The position is out by twice the deal, 50 MW: once for the sale that isn’t there and once for the purchase that shouldn’t be.`,
            },
          },
          {
            id: "K-4124",
            system: {
              side: "Sell",
              size: "10 kt",
              what: "Dec-27 UKA",
              price: "£67.15",
              party: "Exchange",
            },
            paper: {
              side: "Sell",
              size: "10 kt",
              what: "Dec-27 UKA",
              price: "£67.15",
              party: "Exchange",
            },
          },
          {
            id: "K-4125",
            system: {
              side: "Sell",
              size: "35 MW",
              what: "Win-27 power",
              price: "£137.45",
              party: "Clydro",
            },
            paper: null,
            fault: {
              cause: "Booked twice",
              why: "The same as K-4122 in every detail, with no confirmation of its own. It’s been entered twice, so the report shows 35 MW more sold than there is.",
            },
          },
        ],
        so: "Most breaks are one of a handful of kinds: volume, direction, units, price, period, missing or doubled. Learn the kinds and you’ll spot them by their size.",
      },
      {
        id: "3-size",
        kind: "sum",
        title: "How big is the gas deal really?",
        from: "morag",
        body: [
          `The system values that gas deal at **${money(shownValue)}**. What’s it really worth? **${num(THERMS)} therms a day** for February’s **28 days** at **${gasOn(3, "feb")}p a therm**. In £ millions.`,
        ],
        answer: m(realValue),
        unit: "£m",
        dp: 2,
        hint: "Therms a day × days × pence, then ÷ 100 for pounds and ÷ a million.",
        help: ["pounds", "million"],
        steps: [
          `${num(THERMS)} × 28 = ${num(THERMS * 28)} therms`,
          `${num(THERMS * 28)} × £${(gasOn(3, "feb") / 100).toFixed(2)} = ${money(realValue)}`,
        ],
        so: `${money(shownValue)} against ${money(realValue)}. Far over the ${money(LIMITS.materialBreak)} line, so it’s reported today even though it’ll be fixed by lunch.`,
      },
      {
        id: "3-limits",
        kind: "limits",
        title: "The limits page",
        from: "dev",
        body: [
          "Your first limits page. For each line, is it within its limit, at early warning, or in breach? The policy at the top of the page has the rules.",
        ],
        lines: [
          {
            id: "var",
            name: "Trading VaR",
            used: money(var3),
            limit: money(LIMITS.var),
            share: var3 / LIMITS.var,
            status: "Early warning",
            why: `${pct(var3 / LIMITS.var)} of the limit. Early warning starts at ${pct(LIMITS.warn)}, which is ${money(LIMITS.var * LIMITS.warn)}.`,
          },
          {
            id: "s27",
            name: "Hedge ratio, Sum-27",
            used: pct(hedged("s27")),
            limit: "65–90%",
            share: hedged("s27"),
            status: "Within",
            why: "Next season’s band is 65–90%.",
          },
          {
            id: "w27",
            name: "Hedge ratio, Win-27",
            used: pct(hedged("w27")),
            limit: "45–70%",
            share: hedged("w27"),
            status: "Within",
            why: "The season after next has a band of 45–70%.",
          },
          {
            id: "halden",
            name: "Credit, Airdrie-Owe-Nians (rated BB+)",
            used: "£11.4m",
            limit: "£10m",
            share: 1.14,
            status: "Breach",
            why: "BB+ is below BBB−, so the limit is £10m and not £25m. Easy to miss if you only look at the number.",
          },
        ],
        so: "A limits page is quick to fill in and easy to misread. The work is in knowing which limit applies.",
      },
      {
        id: "3-warning",
        kind: "choice",
        title: "Early warning",
        from: "morag",
        body: [
          `“VaR’s at ${money(var3)} against ${money(LIMITS.var)}. It isn’t a breach. What do we do with it?”`,
        ],
        options: [
          {
            text: "Tell Kris and Morag today, and ask Kris what would take it over and what he’d do then.",
            marks: { judgement: 2, people: 2 },
            reply:
              "That’s what the trigger is for. The conversation’s easy today. It’ll be a lot harder once the limit’s gone.",
            flag: "warned",
          },
          {
            text: "Keep an eye on it and mention it in Friday’s note. It’s within the limit, and crying wolf now will cost us when there’s a real breach.",
            marks: { judgement: 0, people: 1 },
            reply:
              "The policy says tell both of them the same day. An early warning nobody hears about isn’t one.",
          },
          {
            text: "Tell Kris to cut the position by a fifth before the close, so there’s room if the market moves overnight.",
            marks: { judgement: 0, people: 0 },
            reply:
              "The position’s inside its limit and it’s Kris’s to run. Once Risk starts giving trading orders, it’s part of the first line.",
          },
        ],
      },
      {
        id: "3-lineage",
        kind: "choice",
        title: "A spreadsheet confession",
        from: "dev",
        body: [
          "“Bad news. The exposure sheet doesn’t link to the price feed any more. Somebody pasted the curve in as values last Thursday. It’s a stale curve, and every exposure we’ve sent this week has used it.”",
        ],
        options: [
          {
            text: "Rerun this week, tell everyone who had the reports what changed, then add a check that stops the sheet if the curve isn’t today’s.",
            marks: { judgement: 2, people: 1 },
            reply:
              "Correct it, own up, and make it hard to happen again. [[lineage|Data lineage]] sounds dull until you’re asked where a number came from and the answer is “somebody pasted it”.",
          },
          {
            text: "Relink the feed now so that today’s report is right, and note the problem on the log. Prices haven’t moved far enough for it to matter.",
            marks: { judgement: 0, people: 1 },
            reply:
              "Decisions were made on three wrong reports and nobody’s been told. And nothing stops it happening again next Thursday.",
          },
          {
            text: "Stop sending the report until it’s been moved out of spreadsheets and into a proper system. This will keep happening otherwise.",
            marks: { judgement: 1, people: 0 },
            reply:
              "The right place to end up, and worth making the case for. But it’s months of work and there’s a report due at 9:30.",
          },
        ],
      },
    ],
    learned: [
      "Learn the usual kinds of break and you’ll recognise them by size.",
      "A reversed deal puts the position out by double.",
      "Every figure needs a trail back to a source and a time.",
    ],
  },
  {
    date: "Thursday 14 January",
    title: "The cold snap",
    weather: "snow",
    aim: "A limit broken without a trade, and what VaR does and doesn’t say.",
    tasks: [
      {
        id: "4-screen",
        kind: "scene",
        market: true,
        title: "Minus nine in Aviemore",
        from: "dev",
        body: [
          "The forecast turned overnight. February gas is up 36p, and power has gone up by more than gas and carbon explain. The spark spread has trebled: the market’s paying for any plant that can run.",
        ],
      },
      {
        id: "4-var",
        kind: "sum",
        title: "Rework the VaR",
        from: "dev",
        body: [
          `The desk hasn’t traded: still [[long]] **${DESK_MW} MW** of Sum-27, **${num(deskMwh)} MWh**. But the price is now **${price(powerOn(4, "s27"))}**, and daily [[volatility]] has gone from ${pct(VOL.before, 1)} to **${pct(VOL.after, 1)}**. What’s the one-day 95% [[var|VaR]], in £ millions?`,
        ],
        answer: m(var4),
        unit: "£m",
        dp: 2,
        hint: "Value of the position (MWh × price) × daily volatility × 1.645.",
        help: ["share", "var", "million"],
        steps: [
          `${num(deskMwh)} MWh × ${price(powerOn(4, "s27"))} = ${money(deskMwh * powerOn(4, "s27"))}`,
          `× ${pct(VOL.after, 1)} = ${money(deskMwh * powerOn(4, "s27") * VOL.after)}`,
          `× 1.645 = ${money(var4)}`,
        ],
        so: `Over the ${money(LIMITS.var)} limit, without a single trade.`,
      },
      {
        id: "4-breach",
        kind: "choice",
        title: "“Give it until the close”",
        from: "kris",
        body: [
          "“We haven’t touched the position! It’s the weather. The forecast’s already easing, and by tonight we’ll be back under. If you report it now you’ll have the CFO in a flap over nothing. Give it until the close, eh?”",
        ],
        options: [
          {
            text: "“It’s a passive breach and I’ll say so, but it goes to Catriona now. Can I have your plan by tomorrow?”",
            marks: { judgement: 2, people: 2 },
            reply:
              "Same day, called by its right name, with the desk asked for a plan and not blamed. Being clear that it’s a [[passivebreach|passive breach]] is what makes this fair to Kris.",
            flag: "reported",
          },
          {
            text: "“All right, until the close, seeing as you didn’t cause it. If it’s back under by then I’ll put it on the log, and if it isn’t I’ll report it tonight.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "It wasn’t back under by the close, and by then Catriona had gone home. Now there are two problems: the breach, and why you sat on it. You’ve also shown Kris that asking works.",
            flag: "held",
          },
          {
            text: "“It’s not your fault, so I’ll sign off a temporary limit of £7.5m until the weather passes, and tell Catriona that I’ve done it.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "Not yours to give. Only the executive committee can raise it. A limit that Risk can lift by itself isn’t a limit.",
            flag: "held",
          },
          {
            text: "“A breach is a breach. I’m reporting it now, and I want the position cut to under £6m within the hour.”",
            marks: { judgement: 1, people: 0 },
            reply:
              "It got reported, at least. But the one-hour rule is for active breaches, and forcing a sale into a panicking market might cost more than the breach. The policy gives Trading a working day for a plan.",
            flag: "reported",
          },
        ],
      },
      {
        id: "4-tenday",
        kind: "sum",
        title: "Two weeks to get out",
        from: "catriona",
        body: [
          `“If it took them ten trading days to sell all this, what’s the VaR over that time?” Use the one-day figure of **${money(var4)}**. In £ millions.`,
        ],
        answer: m(var4) * Math.sqrt(10),
        unit: "£m",
        dp: 1,
        hint: "Risk grows with the square root of time, not in a straight line.",
        help: ["root"],
        steps: ["√10 = 3.162", `${money(var4)} × 3.162 = ${money(var4 * Math.sqrt(10))}`],
        so: "The [[sqrtt|square-root rule]] assumes each day is independent. In a cold snap they aren’t, so say it’s a rough guide.",
      },
      {
        id: "4-most",
        kind: "choice",
        title: "The question everyone asks",
        from: "catriona",
        body: [`“So ${money(var4)} is the most we can lose tomorrow?”`],
        options: [
          {
            text: "“No. About one day in twenty we’d lose more, and VaR doesn’t say how much more. The stress test does.”",
            marks: { judgement: 2, people: 1 },
            reply:
              "The most useful sentence in risk. VaR is where the bad days start. It isn’t the worst that can happen.",
          },
          {
            text: "“Yes, with 95% confidence. We can be nearly certain that tomorrow’s loss won’t be any bigger than that.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "Sounds right, and is badly misleading. She’ll remember “the most we can lose” on the day it’s double that.",
          },
          {
            text: "“It’s a parametric one-day 95th-percentile estimate, so it depends on log returns being normally distributed.”",
            marks: { judgement: 1, people: 0 },
            reply:
              "All true, and no use to her. Turning this into something a CFO can act on is what you’re paid for.",
          },
        ],
      },
    ],
    learned: [
      "VaR = value × volatility × 1.645. Volatility can break a limit with no trades.",
      "Passive or active, a breach is reported. The difference is what happens next.",
      "VaR is where the bad days start, not the worst case.",
    ],
  },
  {
    date: "Friday 15 January",
    title: "Cash, not profit",
    weather: "dusk",
    aim: "How a good hedge can empty the bank account, and writing it down for the CFO.",
    tasks: [
      {
        id: "5-screen",
        kind: "scene",
        market: true,
        title: "Still climbing",
        from: "dev",
        body: [
          "So much for easing. Power’s up again right along the curve. Euan in Treasury has rung twice.",
        ],
      },
      {
        id: "5-margin",
        kind: "sum",
        title: "The margin call",
        from: "euan",
        body: [
          `“We’ve [[short|sold]] **${CLEARED} MW** of Sum-27 on the [[exchange]] as a hedge for the wind farms. It was **${price(powerOn(3, "s27"))}** on Wednesday morning’s screen and it’s **${price(powerOn(5, "s27"))}** now. How much cash have we had to hand over in [[variationmargin|variation margin]]?” In £ millions, over ${HOURS} hours.`,
        ],
        answer: m(marginCall),
        unit: "£m",
        dp: 1,
        hint: "Kingsley has sold, so it pays when the price goes up. MWh × the rise.",
        help: ["season", "million"],
        steps: [
          `${CLEARED} MW × ${HOURS} h = ${num(volume(CLEARED, "s27"))} MWh`,
          `${price(powerOn(5, "s27"))} − ${price(powerOn(3, "s27"))} = ${price(powerOn(5, "s27") - powerOn(3, "s27"))}`,
          `${num(volume(CLEARED, "s27"))} × ${price(powerOn(5, "s27") - powerOn(3, "s27"))} = ${money(marginCall)}`,
        ],
        so: "Due in cash, today. The power it hedges won’t be generated or paid for until the summer.",
      },
      {
        id: "5-close",
        kind: "choice",
        title: "“Get us out of them”",
        from: "euan",
        body: [
          `“${money(marginCall)} in two days! These hedges are killing us. Shouldn’t we just close them before it gets worse?”`,
        ],
        options: [
          {
            text: "“The wind output’s worth that much more, so we aren’t poorer. We’re short of cash until summer. Let’s work out what another week like this would need.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "It answers what he said and what’s worrying him. The economics are fine, but [[liquidityrisk|liquidity risk]] is real: in 2022 it nearly sank healthy utilities.",
          },
          {
            text: "“Hedges aren’t supposed to make money. The gain on the wind output cancels it out, so it’s only accounting noise and I wouldn’t worry about it.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "It isn’t noise. It’s cash that left the bank this morning. Treasury has to fund it, whatever the wind farms are worth.",
          },
          {
            text: "“You may be right. If prices keep climbing it’ll only get worse, so I’ll ask Kris to buy half of them back today and we’ll see where we are.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "That would lock in the loss, leave the summer’s wind unhedged at the top of a spike, and have Risk directing trades. Three mistakes in one.",
          },
        ],
      },
      {
        id: "5-again",
        kind: "sum",
        title: "Another week like this",
        from: "euan",
        body: [
          "“All right, what do I need to have ready?” On exchange Kingsley has sold **200 MW** of Sum-27 and **150 MW** of Win-27. If both rose by another **£15**, how much more margin would it have to find, in £ millions? Both seasons are 4,392 hours.",
        ],
        answer: m(volume(350, "s27") * 15),
        unit: "£m",
        dp: 1,
        hint: "Add the MW together, since the hours are the same. Then MWh × £15.",
        help: ["season", "million"],
        steps: [
          "200 + 150 = 350 MW",
          `350 × ${HOURS} = ${num(volume(350, "s27"))} MWh`,
          `× £15 = ${money(volume(350, "s27") * 15)}`,
        ],
        so: "A stress test for cash. Treasury can now arrange the money in calm weather. The exchange would probably raise the [[initialmargin|initial margin]] as well.",
      },
      {
        id: "5-note",
        kind: "note",
        title: "The weekly note",
        from: "morag",
        body: [
          "Catriona reads this on the train. Three sentences: what happened, what it means, and what you need from her. Pick each one.",
        ],
        to: "Catriona Ashcroft",
        slots: [
          {
            ask: "What happened",
            options: [
              {
                text: `Trading VaR broke its ${money(LIMITS.var)} limit on Thursday, at ${money(var4)}. The position didn’t change. Volatility did.`,
                marks: { judgement: 2 },
                reply: "The breach, the size, the limit and the cause, in two lines.",
              },
              {
                text: "Trading VaR was elevated towards the end of the week, reflecting challenging market conditions, and remains under close monitoring.",
                marks: { judgement: 0 },
                reply:
                  "It hides a breach behind “elevated”. If she finds out some other way, she won’t trust the next note.",
              },
              {
                text: `Trading took on too much risk this week and broke its ${money(LIMITS.var)} VaR limit as a result.`,
                marks: { judgement: 0 },
                reply:
                  "Wrong cause. The desk didn’t trade. You’ve accused Kris of an active breach, in writing, to the CFO.",
              },
            ],
          },
          {
            ask: "What it means",
            options: [
              {
                text: `Exchange hedges have cost ${money(marginCall)} this week, and the hedging programme should be reviewed in light of these losses.`,
                marks: { judgement: 0 },
                reply:
                  "Half the picture. It leaves out the gain on the wind output, and invites the wrong decision.",
              },
              {
                text: `We’ve paid ${money(marginCall)} of margin on exchange hedges. The wind output they cover has gained as much, so it’s a cash timing issue and not a loss.`,
                marks: { judgement: 2 },
                reply: "Cash and economics both there, and kept apart.",
              },
              {
                text: "Higher prices are good for Kingsley overall, as we generate more than we supply. The hedges have done what they were meant to do.",
                marks: { judgement: 0 },
                reply: "Broadly true, and no help. It leaves out that cash went out the door.",
              },
            ],
          },
          {
            ask: "What you need",
            options: [
              {
                text: "We’ll keep a close eye on both of these over the coming week. Let me know if you’d like to discuss any of it further.",
                marks: { judgement: 0 },
                reply: "Not a request. She’ll get off the train and forget it.",
              },
              {
                text: "Please approve a rise in the VaR limit to £8m on Monday, so that the desk has room and a cold week doesn’t cause another breach.",
                marks: { judgement: 0 },
                reply:
                  "It asks one person to do a committee’s job, and changes the limit to fit the risk.",
              },
              {
                text: "On Monday, please have the committee decide on Trading’s plan to get back under the limit, and on how much cash to hold for another week like this.",
                marks: { judgement: 2 },
                reply: "Two decisions, the right body and a date.",
              },
            ],
          },
        ],
      },
    ],
    learned: [
      "A hedge and the thing it hedges are one position. Never report half of it.",
      "Margin is due today. The asset’s gain arrives at delivery.",
      "A good note says what happened, what it means and what you need.",
    ],
  },
];
