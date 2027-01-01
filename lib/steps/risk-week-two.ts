import { FEB_CUT, LIMITS, OUTPUT, hedged } from "@/lib/book";
import { powerOn, sparkOn, volume } from "@/lib/market";
import { marginCall, var4 } from "@/lib/steps/risk-week-one";
import type { DayPlan } from "@/lib/tasks";
import {
  CPS,
  EFFICIENCY,
  MWH_PER_THERM,
  POWER_CO2,
  carbonLeg,
  cleanSpark,
  gasLeg,
  money,
  num,
  pct,
  price,
  thermsFor,
} from "@/lib/units";

const m = (n: number) => n / 1e6;

/* Day six: February's wind falls short of what's been sold */
const febSold = OUTPUT.feb.power + OUTPUT.feb.proxy;
const febRatio = hedged("feb", FEB_CUT);
const excess = Math.round((febSold - FEB_CUT) * 1e6);
const SOLD_AT = 112;
const febNow = powerOn(6, "feb");
const buyBack = excess * (febNow - SOLD_AT);

/* Day seven: the gas plant trips */
const PLANT_MW = 480;
const TRIP_HOURS = 120;
const SPOT = { power: 214, gas: 204, uka: 67 };
const spotSpark = cleanSpark(SPOT.power, SPOT.gas, SPOT.uka);
const tripCost = spotSpark * PLANT_MW * TRIP_HOURS;

/* Day eight: what the stand-in hedge left behind */
const proxyMw = 100;
const proxyMwh = volume(proxyMw, "w27");
const therms = thermsFor(proxyMwh);
const spreadMove = sparkOn(8, "w27") - sparkOn(7, "w27");
const basisLoss = -spreadMove * OUTPUT.w27.proxy * 1e6;
const winPower = OUTPUT.w27.power / OUTPUT.w27.expected;
const winProxy = OUTPUT.w27.proxy / OUTPUT.w27.expected;

/* Day nine: two right answers */
const ALL_MTM = 84;
const OWN_USE = 58.5;
const EXCEPTIONS = 21;

export const WEEK_TWO: DayPlan[] = [
  {
    date: "Monday 18 January",
    title: "The wind didn’t blow",
    weather: "still",
    aim: "Volume risk: how a hedge turns into a bet when the forecast changes.",
    tasks: [
      {
        id: "6-screen",
        kind: "scene",
        market: true,
        title: "High pressure",
        from: "dev",
        body: [
          "Prices have come off a bit. The trouble’s outside: there’s a high sitting right over Scotland and nothing’s turning.",
          `February’s wind and hydro forecast has been cut from ${OUTPUT.feb.expected.toFixed(2)} TWh to **${FEB_CUT} TWh**. We’ve already sold **${febSold.toFixed(2)} TWh**.`,
        ],
      },
      {
        id: "6-ratio",
        kind: "sum",
        title: "The new hedge ratio",
        from: "dev",
        body: [
          `Sold ahead: **${febSold.toFixed(2)} TWh**. Expected output: **${FEB_CUT} TWh**. What’s February’s [[hedgeratio|hedge ratio]] now, as a percentage?`,
        ],
        answer: febRatio * 100,
        unit: "%",
        dp: 1,
        hint: "Hedged volume ÷ expected volume × 100.",
        help: ["percent"],
        steps: [
          `${febSold.toFixed(2)} ÷ ${FEB_CUT} = ${febRatio.toFixed(4)}`,
          `= ${pct(febRatio, 1)}`,
        ],
        so: `It was ${pct(hedged("feb"))} on Friday. Nobody traded. We’ve sold ${num(excess)} MWh that we don’t expect to make.`,
      },
      {
        id: "6-limits",
        kind: "limits",
        title: "Monday’s limits",
        from: "dev",
        body: [
          "Trading sold some of its summer position on Friday afternoon, so VaR has come down. Mark up the page.",
        ],
        lines: [
          {
            id: "var",
            name: "Trading VaR",
            used: "£4.35m",
            limit: money(LIMITS.var),
            share: 4.35 / 6,
            status: "Within",
            why: `${pct(4.35 / 6)} of the limit, under the ${pct(LIMITS.warn)} trigger. The desk’s plan worked.`,
          },
          {
            id: "feb",
            name: "Hedge ratio, Feb-27",
            used: pct(febRatio),
            limit: "80–100%",
            share: febRatio,
            status: "Breach",
            why: "Over 100% of expected output. It’s a passive breach: the forecast moved, not the desk.",
          },
          {
            id: "s28",
            name: "Hedge ratio, Sum-28",
            used: pct(hedged("s28")),
            limit: "25–50%",
            share: hedged("s28"),
            status: "Within",
            why: "Furthest out, so the band is lowest.",
          },
          {
            id: "corran",
            name: "Credit, Dunfirmline (rated A−)",
            used: "£21.2m",
            limit: "£25m",
            share: 21.2 / 25,
            status: "Early warning",
            why: `A− gets the £25m limit. This is ${pct(21.2 / 25)} of it. Rising prices have made what they owe us worth more.`,
          },
        ],
        so: "A counterparty limit can be used up by good news. The more a deal’s worth to you, the more you’d lose if the other side failed.",
      },
      {
        id: "6-cost",
        kind: "sum",
        title: "What the gap costs",
        from: "morag",
        body: [
          `We sold those **${num(excess)} MWh** at an average of **£${SOLD_AT}**. February’s now **${price(febNow)}**. If we buy them back today, what’s the loss, in £ millions?`,
        ],
        answer: m(buyBack),
        unit: "£m",
        dp: 2,
        hint: "MWh × (price now − price sold at).",
        help: ["million"],
        steps: [
          `${price(febNow)} − £${SOLD_AT} = ${price(febNow - SOLD_AT)}`,
          `${num(excess)} × ${price(febNow - SOLD_AT)} = ${money(buyBack)}`,
        ],
        so: "Low wind and high prices tend to come together, because everyone’s wind has dropped. That’s the danger in being [[overhedged|over-hedged]], and why firms aim to stay under 100%.",
      },
      {
        id: "6-leave",
        kind: "choice",
        title: "A view on the weather",
        from: "kris",
        body: [
          "“Prices are falling. I say we leave it. If the high shifts by the weekend the forecast goes back up, and if it doesn’t we buy it back cheaper. Why pay £6m today?”",
        ],
        options: [
          {
            text: "“It may work out, but it’s a short position now, not a hedge. Either the plan gets us to 100% or you ask the committee to let you hold it.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "You haven’t said whether prices will fall, because that isn’t your call. You’ve said what the position is and who can decide to keep it.",
          },
          {
            text: "“I think you’re right that prices will fall, and £6m is a lot to pay for a week’s weather. Let’s give it until Friday and look again.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "Now Risk has a view on the market, and has agreed to a position on the strength of it. If it goes wrong, whose loss is it?",
          },
          {
            text: "“We’re in breach, and the policy says never over 100%. Please buy all of it back this morning, whatever the price.”",
            marks: { judgement: 1, people: 0 },
            reply:
              "The breach has to be dealt with, but how and when is the desk’s call, inside a plan. 80,000 MWh in one go into a tight market would move the price against us.",
          },
        ],
      },
      {
        id: "6-model",
        kind: "choice",
        title: "Why didn’t we see it?",
        from: "morag",
        body: [
          `“Friday’s report said February was ${pct(hedged("feb"))} hedged and all was well. What should it have said?”`,
        ],
        options: [
          {
            text: "That we were hedged on the average forecast, and what we’d lose if wind came in 15% low while prices were high.",
            marks: { judgement: 2 },
            reply:
              "Price and volume together. That’s [[par|Profit at Risk]] done properly: a [[montecarlo|simulation]] where low wind and high prices turn up in the same runs. A ratio on its own can’t show it.",
          },
          {
            text: "The same thing, but with a more accurate wind forecast behind it. We should be paying for a better supplier.",
            marks: { judgement: 0 },
            reply:
              "A month-ahead wind forecast isn’t going to get much better. The report has to show what happens when it’s wrong.",
          },
          {
            text: "February’s one-day VaR, reported next to the trading desk’s and with a limit of its own.",
            marks: { judgement: 1 },
            reply:
              "Closer. But one-day VaR asks what happens if the price moves tomorrow. This risk is about volume, and it runs right to delivery.",
          },
        ],
      },
    ],
    learned: [
      "A hedge ratio changes when the forecast does.",
      "Low wind and high prices arrive together, so over-hedging hurts most when it happens.",
      "Risk doesn’t say where prices are going. It says what the position is and who can approve it.",
    ],
  },
  {
    date: "Tuesday 19 January",
    title: "Inside information",
    weather: "windy",
    aim: "What to do when Kingsley knows something the market doesn’t.",
    tasks: [
      {
        id: "7-trip",
        kind: "choice",
        title: "10:12. The plant’s down",
        from: "priya",
        body: [
          `“Our gas plant’s just tripped. ${PLANT_MW} MW, a transformer, probably five days. It isn’t on the outage site yet. The desk needs to buy ${PLANT_MW} MW to cover what we’ve sold, and Kris’s got the order ready to go.”`,
        ],
        options: [
          {
            text: "“Nobody trades power or gas until it’s published. Get Compliance on the phone, and the plant to post it now.”",
            marks: { judgement: 2, people: 1 },
            reply: `An unplanned ${PLANT_MW} MW outage is [[insideinfo|inside information]] by anyone’s reading. Under [[remit|REMIT]] it’s published first. Ten minutes of a worse price is cheap next to the alternative.`,
          },
          {
            text: "“Get the order in while the price is still fair, and have the plant publish as soon as it’s filled. We have to cover our own position.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "That’s insider trading, in so many words. The price is low because the market doesn’t know what you know.",
          },
          {
            text: "“That’s for the desk and Compliance to sort out between them. Let me know the size of it, and I’ll get on with the exposure.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "You’re the one person in the conversation who isn’t under pressure to trade. The minute you know, saying nothing is a choice too.",
          },
        ],
      },
      {
        id: "7-spark",
        kind: "sum",
        title: "What we aren’t earning",
        from: "morag",
        body: [
          `It’s published. Now, what does each lost MWh cost us? Day-ahead power is **£${SPOT.power}**, gas is **${SPOT.gas}p**, carbon is **£${SPOT.uka}** plus **£${CPS}** support. Remember we don’t burn the gas or use the carbon.`,
        ],
        answer: spotSpark,
        unit: "£/MWh",
        dp: 2,
        hint: "It’s the clean spark spread again, at today’s prices, not the whole power price.",
        help: ["pounds", "therm", "plant", "tax", "carbon"],
        steps: [
          `Gas: ${SPOT.gas} ÷ 100 ÷ ${MWH_PER_THERM} ÷ ${EFFICIENCY} = ${price(gasLeg(SPOT.gas))}`,
          `Carbon: (${SPOT.uka} + ${CPS}) × ${POWER_CO2.toFixed(4)} = ${price(carbonLeg(SPOT.uka))}`,
          `£${SPOT.power} − ${price(gasLeg(SPOT.gas))} − ${price(carbonLeg(SPOT.uka))} = ${price(spotSpark)}`,
        ],
        so: "Someone will multiply the outage by the full power price and frighten the CFO. We buy the power back, but we also sell the gas and carbon we no longer need.",
      },
      {
        id: "7-cost",
        kind: "sum",
        title: "And in total?",
        from: "morag",
        body: [
          `**${PLANT_MW} MW** for **${TRIP_HOURS} hours** at **${price(spotSpark)}** a MWh. In £ millions.`,
        ],
        answer: m(tripCost),
        unit: "£m",
        dp: 2,
        hint: "MW × hours × £/MWh, then ÷ a million.",
        help: ["million"],
        steps: [
          `${PLANT_MW} × ${TRIP_HOURS} = ${num(PLANT_MW * TRIP_HOURS)} MWh`,
          `× ${price(spotSpark)} = ${money(tripCost)}`,
        ],
        so: `Using the full power price would have given ${money(PLANT_MW * TRIP_HOURS * SPOT.power)}. Same outage, a very different phone call.`,
      },
      {
        id: "7-early",
        kind: "choice",
        title: "“It was only 10 MW”",
        from: "kris",
        body: [
          "“I should mention. One of the juniors bought 10 MW at 10:20, before the notice went up at 10:41. Honest mistake, hadn’t seen the message. It made about four grand. I’ve had a word. No need to make a thing of it, is there?”",
        ],
        options: [
          {
            text: "“Thanks for telling me straight away. It has to go to Compliance now, with the times. They’ll decide what Ofgem hears.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "It isn’t about the £4,000. Whether it’s reportable is Compliance’s decision, and they can only make it if they know. Kris telling you is a good sign, so treat it as one.",
          },
          {
            text: "“If it was an honest mistake, it’s tiny and you’ve dealt with it, then let’s leave it there. Just make sure they’ve done the training.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "The trade is in the exchange’s records with the time on it, next to the outage notice. Someone will put the two together. Now two of you knew.",
          },
          {
            text: "“Reverse the trade today and give the £4,000 to charity. Then nobody’s gained from it and there’s nothing to report.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "Undoing it doesn’t mean it didn’t happen, and it’s a second trade made with the same knowledge. It looks like covering up.",
          },
        ],
      },
      {
        id: "7-real",
        kind: "scene",
        title: "This one happens",
        from: "morag",
        body: [
          "Under [[remit|REMIT]], publishing late is a breach on its own. Until the news is out, everyone else is trading with the wrong idea of how much supply there is.",
          "Nobody has to have made money from it. Ofgem has fined firms for it.",
        ],
      },
    ],
    learned: [
      "Publish, then trade. If in doubt, stop and call Compliance.",
      "Losing a gas plant costs the spread, not the power price.",
      "Small conduct problems go to Compliance, the same day, whatever they made.",
    ],
  },
  {
    date: "Wednesday 20 January",
    title: "Nearly the same thing",
    weather: "calm",
    aim: "Hedging power with gas and carbon, and what that leaves behind.",
    tasks: [
      {
        id: "8-screen",
        kind: "scene",
        market: true,
        title: "Power falls on its own",
        from: "dev",
        body: [
          "Look at Win-27. Gas hasn’t moved, carbon hardly has, and power’s down £5. There’s talk of two new interconnectors running early. The clean spark spread has nearly gone.",
        ],
      },
      {
        id: "8-therms",
        kind: "sum",
        title: "Build a stand-in",
        from: "priya",
        body: [
          `Not many people trade power two winters out, so the desk sells gas and carbon to stand in for it. That’s a [[proxy|proxy hedge]]. To cover **${proxyMw} MW** of Win-27 power (${num(proxyMwh)} MWh), how much gas do they sell, in **millions of therms**?`,
        ],
        answer: m(therms),
        unit: "m therms",
        dp: 1,
        hint: `Power ÷ ${EFFICIENCY} gives MWh of gas. ÷ ${MWH_PER_THERM} gives therms.`,
        help: ["plant", "therm", "million"],
        steps: [
          `${num(proxyMwh)} ÷ ${EFFICIENCY} = ${num(proxyMwh / EFFICIENCY)} MWh of gas`,
          `÷ ${MWH_PER_THERM} = ${num(therms)} therms`,
          `= ${num(m(therms), 1)}m therms`,
        ],
        so: `And ${num(proxyMwh * POWER_CO2)} tonnes of carbon to go with it.`,
      },
      {
        id: "8-basis",
        kind: "sum",
        title: "What the stand-in missed",
        from: "morag",
        body: [
          `**${OUTPUT.w27.proxy.toFixed(2)} TWh** of our Win-27 hedge is gas and carbon. Yesterday the clean spark spread fell from **${price(sparkOn(7, "w27"))}** to **${price(sparkOn(8, "w27"))}**. How much value did that part of the hedge fail to protect, in £ millions?`,
        ],
        answer: m(basisLoss),
        unit: "£m",
        dp: 1,
        hint: "1 TWh is a million MWh. Times the fall in the spread.",
        help: ["twh", "million"],
        steps: [
          `${OUTPUT.w27.proxy.toFixed(2)} TWh = ${num(OUTPUT.w27.proxy * 1e6)} MWh`,
          `× ${price(-spreadMove)} = ${money(basisLoss)}`,
        ],
        so: "That’s [[basis|basis risk]]. The proxy covers the part of the power price that comes from gas and carbon. It leaves the spread wide open.",
      },
      {
        id: "8-ask",
        kind: "choice",
        title: `“I thought we were ${pct(hedged("w27"))} hedged”`,
        from: "catriona",
        body: [
          `“Your report says Win-27 is ${pct(hedged("w27"))} hedged. So why has a fall in power cost us ${money(basisLoss)} on the hedged part?”`,
        ],
        options: [
          {
            text: `“${pct(winPower)} is in power and ${pct(winProxy)} in gas and carbon, which doesn’t cover the spread. I should have shown them apart, and I will.”`,
            marks: { judgement: 2, people: 2 },
            reply:
              "Clear, honest and fixed. Anyone reading it can see both the power sold and what stands in for it.",
          },
          {
            text: "“Some of that’s gas and carbon standing in for power. It’s the standard way to hedge, and over time the two always come back together.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "It is standard. But “always” is a promise you can’t keep, and she asked why your report didn’t tell her.",
          },
          {
            text: "“Trading chose to use gas and carbon for part of it. It’s within the policy, but you’d need to ask Kris why.”",
            marks: { judgement: 0, people: 0 },
            reply: "The choice was Kris’s. The report was yours.",
          },
        ],
      },
      {
        id: "8-lookback",
        kind: "choice",
        title: "A tidier history",
        from: "kris",
        body: [
          "“One of my analysts has had a look at your VaR model. Last week’s in the price history now, and it’s going to keep our VaR high for two years. It was a freak. Take those five days out as outliers and we’re back to normal. Can you do that today?”",
        ],
        options: [
          {
            text: "“Send me the analysis. I’ll have it tested independently and take it to the committee. Until then last week stays in.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "A fair hearing and a proper process. Those are the days that VaR is for. A model that forgets every bad week will never predict one.",
          },
          {
            text: "“That’s fair, it was exceptional. I’ll take those days out, and put a footnote in the report so that it’s all above board.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "You’ve cut reported risk without cutting any risk, at the request of the people being measured, and without approval. The footnote is the evidence.",
          },
          {
            text: "“No. The model belongs to Risk, and it wouldn’t be right for the desk to have any say in how it’s measured.”",
            marks: { judgement: 1, people: 0 },
            reply:
              "The right answer today. But the people who live with a model often see its faults first. Give the challenge a route and you’ll hear the good ones too.",
          },
        ],
      },
    ],
    learned: [
      "A proxy hedge leaves the spread open. Report it apart from the real thing.",
      "Therms to sell = MWh of power ÷ 0.4913 ÷ 0.0293.",
      "Model changes get tested by someone else and approved by a committee.",
    ],
  },
  {
    date: "Thursday 21 January",
    title: "Whose number is right?",
    weather: "windy",
    aim: "Bridging to Finance, and testing whether VaR can be believed.",
    tasks: [
      {
        id: "9-recon",
        kind: "recon",
        title: "The last of the month",
        from: "dev",
        body: ["The big one before the committee. Three breaks again, and they’re better hidden."],
        deals: [
          {
            id: "K-4180",
            system: {
              side: "Sell",
              size: "30 MW",
              what: "Win-27 power",
              price: "£136.85",
              party: "Dunfirmline",
            },
            paper: {
              side: "Sell",
              size: "30 MW",
              what: "Win-27 power",
              price: "£136.85",
              party: "Dunfirmline",
            },
          },
          {
            id: "K-4181",
            system: {
              side: "Sell",
              size: "45 MW",
              what: "Sum-27 power",
              price: "£137.10",
              party: "Clydro",
            },
            paper: {
              side: "Sell",
              size: "45 MW",
              what: "Win-27 power",
              price: "£137.10",
              party: "Clydro",
            },
            fault: {
              cause: "Wrong period",
              why: "A winter sale recorded as summer. The price was the clue: £137 is a winter price, and summer’s about £120. Total volume is right, so a check on totals alone would have missed it.",
            },
          },
          {
            id: "K-4182",
            system: {
              side: "Buy",
              size: "15 kt",
              what: "Dec-27 UKA",
              price: "£65.70",
              party: "Exchange",
            },
            paper: {
              side: "Buy",
              size: "15 kt",
              what: "Dec-27 UKA",
              price: "£65.70",
              party: "Exchange",
            },
          },
          {
            id: "K-4183",
            system: null,
            paper: {
              side: "Buy",
              size: "60 MW",
              what: "Feb-27 power",
              price: "£174.30",
              party: "Airdrie-Owe-Nians",
            },
            fault: {
              cause: "Missing deal",
              why: "Airdrie-Owe-Nians say we’ve bought it, and the system has never heard of it. You only find these by working from the confirmations back. A check that starts from the system can’t see what isn’t there.",
            },
          },
          {
            id: "K-4184",
            system: {
              side: "Sell",
              size: "50,000 th/d",
              what: "Win-27 gas",
              price: "146.25p",
              party: "Exchange",
            },
            paper: {
              side: "Sell",
              size: "50,000 th/d",
              what: "Win-27 gas",
              price: "146.25p",
              party: "Exchange",
            },
          },
          {
            id: "K-4185",
            system: {
              side: "Sell",
              size: "20 MW",
              what: "Sum-28 power",
              price: "£92.50",
              party: "Airdrie-Owe-Nians",
            },
            paper: {
              side: "Sell",
              size: "20 MW",
              what: "Sum-28 power",
              price: "£95.20",
              party: "Airdrie-Owe-Nians",
            },
            fault: {
              cause: "Wrong price",
              why: `Two digits swapped. A difference that divides by nine (here 270 pence) is often a swap. Worth ${money(volume(20, "s28") * 2.7)}.`,
            },
          },
          {
            id: "K-4186",
            system: {
              side: "Buy",
              size: "25 MW",
              what: "Sum-27 power",
              price: "£119.95",
              party: "Dunfirmline",
            },
            paper: {
              side: "Buy",
              size: "25 MW",
              what: "Sum-27 power",
              price: "£119.95",
              party: "Dunfirmline",
            },
          },
        ],
        so: "Check both ways: every system deal has a confirmation, and every confirmation has a system deal.",
      },
      {
        id: "9-bridge",
        kind: "sum",
        title: "Two different losses",
        from: "fiona",
        body: [
          `“You’ve got the hedge book down **£${ALL_MTM.toFixed(1)}m** [[mtm|marked to market]]. Of that, **£${OWN_USE.toFixed(1)}m** is on contracts we hold for [[ownuse|own use]], which [[ifrs9|IFRS 9]] keeps off the balance sheet. What loss do I show in [[remeasurement|re-measurements]]?” In £ millions, as a positive number.`,
        ],
        answer: ALL_MTM - OWN_USE,
        unit: "£m",
        dp: 1,
        hint: "Only the contracts that count as derivatives go through the accounts at fair value.",
        help: [],
        steps: [
          `£${ALL_MTM.toFixed(1)}m − £${OWN_USE.toFixed(1)}m = £${(ALL_MTM - OWN_USE).toFixed(1)}m`,
        ],
        so: "Same contracts, two scopes. You report the risk on all of them. The accounts only show the ones that meet the definition.",
      },
      {
        id: "9-match",
        kind: "choice",
        title: "“Can we just agree a number?”",
        from: "fiona",
        body: [
          "“The committee’s going to see your £84.0m and my £25.5m on facing pages. It’ll look like one of us has got it wrong. Could you change yours to match?”",
        ],
        options: [
          {
            text: "“They’re both right, so let’s show how one gets to the other. I’ll draft a one-line bridge and you check the wording.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "A bridge turns an awkward question into a line on a page. Being able to do this calmly is why the risk team sits between so many others.",
          },
          {
            text: "“Fine, I’ll use yours. It has to get past the auditors, and one number will be a lot easier for the committee to follow.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "Audited doesn’t mean it answers this question. The committee would see £58.5m less exposure than there is.",
          },
          {
            text: "“Mine’s the real economic number and yours is an accounting one. Could you put yours in an appendix, with a note?”",
            marks: { judgement: 0, people: 0 },
            reply:
              "Hers is the one the shareholders see. Neither is more real. They answer different questions.",
          },
        ],
      },
      {
        id: "9-expect",
        kind: "sum",
        title: "How often should VaR be wrong?",
        from: "dev",
        body: [
          "The yearly [[backtest]]. With a **95%** one-day VaR, on how many of the last **250** trading days would you expect the loss to have been bigger?",
        ],
        answer: 12.5,
        unit: "days",
        dp: 0,
        hint: "95% confidence means it’s beaten 5% of the time.",
        help: ["share"],
        steps: ["250 × 5% = 12.5 days"],
        so: "Zero would be as worrying as fifty. A VaR that’s never beaten is too high to be any use as a limit.",
      },
      {
        id: "9-backtest",
        kind: "choice",
        title: `It was beaten ${EXCEPTIONS} times`,
        from: "dev",
        body: [
          `“${EXCEPTIONS}, against 12 or 13. Four of them were in the last fortnight, though. What do we say?”`,
        ],
        options: [
          {
            text: `Report ${EXCEPTIONS}, with and without this fortnight. Say the model’s understating risk, and propose a review of how it handles jumps in volatility.`,
            marks: { judgement: 2 },
            reply: `Even without this fortnight it’s 17, a bit high. With it, ${EXCEPTIONS} is well past bad luck. You’ve given them the fact, the context and the next step.`,
          },
          {
            text: "Explain that this fortnight was exceptional and report 17, which is close enough to what we’d expect.",
            marks: { judgement: 0 },
            reply:
              "That’s Kris’s argument from yesterday, and this time you’ve made it yourself. The days you’d leave out are the ones that matter.",
          },
          {
            text: `Report ${EXCEPTIONS} and stop using the model until it’s been rebuilt. We can’t set limits with a measure that’s been shown to be wrong.`,
            marks: { judgement: 0 },
            reply:
              "Then there’s no limit at all on Friday. A flawed measure that you understand beats none. You could ask for a tighter limit in the meantime.",
          },
        ],
      },
    ],
    learned: [
      "Reconcile both ways, or you’ll never find what’s missing.",
      "Risk and Finance measure different things. Build the bridge and don’t bend the number.",
      "A 95% VaR should be beaten about one day in twenty. Count.",
    ],
  },
  {
    date: "Friday 22 January",
    title: "The committee",
    weather: "calm",
    aim: "Two weeks’ work, one page, and a non-executive who’s read it.",
    tasks: [
      {
        id: "10-page",
        kind: "note",
        title: "Page one",
        from: "morag",
        body: [
          "The board’s risk committee is at two. Alasdair reads page one closely and the rest on the way in. Choose the opening.",
        ],
        to: "The board’s risk committee",
        slots: [
          {
            ask: "The first line",
            options: [
              {
                text: "This paper provides an update on commodity risk matters arising during the period under review, including limits, hedging and models.",
                marks: { judgement: 0 },
                reply: "It says that the paper is a paper.",
              },
              {
                text: "We’re within all limits today. Three were broken this month: VaR, February’s hedge ratio and one credit limit. All are cured.",
                marks: { judgement: 2 },
                reply:
                  "Where we are, what went wrong, and that it’s fixed. They could stop reading here.",
              },
              {
                text: "January was an unprecedented month in which the risk framework performed well under extreme pressure.",
                marks: { judgement: 0 },
                reply: "Marking your own homework. Let them decide how it performed.",
              },
            ],
          },
          {
            ask: "The weak spot",
            options: [
              {
                text: `VaR was beaten on ${EXCEPTIONS} days against about 12 expected. The model understates risk when volatility jumps. A review reports in March.`,
                marks: { judgement: 2 },
                reply:
                  "Found by you, told by you, with a date. That’s worth more than a clean page.",
              },
              {
                text: "The VaR model was tested against actual results during the period and remains fit for purpose, subject to ongoing review.",
                marks: { judgement: 0 },
                reply:
                  "You know that it isn’t, quite. If they find the backtest in the appendix, you’ve lost them.",
              },
              {
                text: "Following recent market conditions, some refinements to the VaR modelling approach are under consideration by the team.",
                marks: { judgement: 0 },
                reply: "Written so that nobody will ask. Someone will.",
              },
            ],
          },
        ],
      },
      {
        id: "10-when-good",
        kind: "choice",
        title: "“When did you know?”",
        from: "alasdair",
        when: (f) => f.includes("reported"),
        body: [
          `“Last Thursday’s VaR breach. ${money(var4)} against ${money(LIMITS.var)}. When did you know, and when did Catriona know?”`,
        ],
        options: [
          {
            text: "“That morning, both of us. The times are on the log. We were back under by Monday.”",
            marks: { judgement: 2, people: 1 },
            reply: "One breath, and he moves on. This is what reporting it at the time buys you.",
          },
          {
            text: "“It was a passive breach. The desk hadn’t done anything, so it wasn’t really a breach as such.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "You did the right thing on the day and have just talked it down. He’ll wonder what else is “not really” a breach.",
          },
          {
            text: "“The desk hadn’t traded. It was volatility. I’d have to check the exact times.”",
            marks: { judgement: 1, people: 1 },
            reply: "True, but he asked when. Bring the log.",
          },
        ],
      },
      {
        id: "10-when-bad",
        kind: "choice",
        title: "“When did you know?”",
        from: "alasdair",
        when: (f) => !f.includes("reported"),
        body: [
          `“Last Thursday’s VaR breach. ${money(var4)} against ${money(LIMITS.var)}. When did you know, and when did Catriona know?”`,
        ],
        options: [
          {
            text: "“I knew that morning and didn’t tell her until Friday. That was my mistake. Breaches now go out as soon as they’re calculated.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "A long pause, then a nod. It costs you something, but far less than the other two answers would have.",
          },
          {
            text: "“It was reported in the weekly note on Friday, in line with our normal process, and it’s been on the log since then.”",
            marks: { judgement: 0, people: 0 },
            reply: "The policy says same day. He has it open in front of him.",
          },
          {
            text: "“Trading expected it to clear by the close, so between us we agreed to wait and see. As it turned out, it didn’t.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "So the desk decides when its own breaches are reported? Kris’s looking at the table.",
          },
        ],
      },
      {
        id: "10-which",
        kind: "choice",
        title: "“Which one keeps you up at night?”",
        from: "alasdair",
        body: [
          `“You’ve got VaR of £4 million and a hedge book that swings by ${money(marginCall)} in two days on one position. Which should this committee worry about?”`,
        ],
        options: [
          {
            text: "“The second. What could really hurt us is wind output against what we’ve sold, right through to delivery. That’s on the Profit at Risk page.”",
            marks: { judgement: 2, people: 1 },
            reply:
              "Right measure for the right risk. Committees often spend an hour on the trading desk and five minutes on the exposure that’s a hundred times bigger.",
          },
          {
            text: "“VaR. It’s the one the board has set a limit on, it’s the industry standard, and we’ve just seen it broken.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "It has a limit because it’s easy to measure. That doesn’t make it the biggest risk in the room.",
          },
          {
            text: "“Neither, really. The hedges offset the assets, so over the life of the contracts it nets out to nothing.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "Two days last week say otherwise: margin went out in cash, and the wind didn’t turn up.",
          },
        ],
      },
      {
        id: "10-view",
        kind: "choice",
        title: "“Prices are high. Shouldn’t we sell more?”",
        from: "catriona",
        body: [
          `“Win-27’s still over £130, and we’re at ${pct(hedged("w27"))}. The band goes to 70%. Why not go to the top while it’s there?”`,
        ],
        options: [
          {
            text: "“The policy allows it, and it’s Trading’s to propose. It would leave us less exposed to price, but more to a low-wind winter and to margin calls.”",
            marks: { judgement: 2, people: 2 },
            reply:
              "You’ve given them everything they need to decide and haven’t decided for them. No price view, and nobody feels brushed off.",
          },
          {
            text: "“Yes, I’d go to the top of the band. It’s allowed, and I can’t see prices holding up at this level once the weather turns.”",
            marks: { judgement: 0, people: 1 },
            reply:
              "You’ve just given a trading view, at the board. You can’t independently check a decision that you recommended.",
          },
          {
            text: "“I’m afraid that’s a trading decision. Group Risk has to stay independent, so I can’t comment.”",
            marks: { judgement: 1, people: 0 },
            reply:
              "You can’t comment on where prices are going. You can say a great deal about what the choice would do to the risk.",
          },
        ],
      },
      {
        id: "10-sure",
        kind: "choice",
        title: "“How sure are you of all this?”",
        from: "alasdair",
        body: [
          "“Last one. If I leaned on one number in this paper and it turned out to be wrong, which would it be?”",
        ],
        options: [
          {
            text: "“The value of the hedges beyond two years. There’s little trading out there, so it rests on the desk’s own prices. The volumes I’d stand behind.”",
            marks: { judgement: 2, people: 2 },
            reply: "He closes the folder. “Good. I’d have worried if you’d said none of them.”",
          },
          {
            text: "“None of them. Every figure in there has been reconciled, reviewed by the team and signed off by Morag and me.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "Nobody who’s put a paper like this together believes that, and he has. Certainty makes a board nervous.",
          },
          {
            text: "“Any of them could be. It’s been a very uncertain market, and every number in there is an estimate of some kind.”",
            marks: { judgement: 0, people: 0 },
            reply:
              "It sounds humble and tells him nothing. The skill is knowing which numbers are weak, and saying so.",
          },
        ],
      },
    ],
    learned: [
      "Say the bad news first, in your own words, with a date for fixing it.",
      "Use the right measure for each risk, and spend the time where the risk is.",
      "Know your weakest number before someone asks.",
    ],
  },
];
