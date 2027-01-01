import { PERIODS } from "@/lib/market";
import type { Step } from "@/lib/tasks";
import { money, num, price } from "@/lib/units";

/* Tomorrow's gap */
const SOLD = 1500;
const WIND = 980;
const GAS = 400;
const gap = (SOLD - WIND - GAS) * 24;
const DAY_AHEAD = 410;
const SYSTEM = 1900;

/* The exchange's call for margin */
const CLEARED = 350;
const RISE = 26;
const call = CLEARED * PERIODS.s27.hours * RISE;
const SECOND = 55;

/* What Airdrie-Owe-Nians had sold us for February, and what it costs to buy again */
const HALDEN_MW = 60;
const HALDEN_AT = 174.3;
const REST = 262;
const DAYS_LEFT = 26;
const replace = HALDEN_MW * DAYS_LEFT * 24 * (REST - HALDEN_AT);

const m = (n: number) => Math.round(n / 1e5) / 10;

export const BOARD: Step = {
  key: "board",
  title: "The boardroom",
  tag: "The coldest week in years, and everything you decided comes with you",
  weather: "snow",
  boss: "ruth",
  days: [
    {
      id: "b1",
      date: "Monday 1 February",
      title: "The freeze",
      weather: "snow",
      aim: "Short of power, short of cash, and both before lunch.",
      tasks: [
        {
          id: "b1-room",
          kind: "scene",
          title: "One room",
          from: "ruth",
          carried: true,
          body: [
            "It’s minus nine, the wind’s dropped, and two Norwegian gas fields are out. I’m running this company from one room until it’s over, and I want you in it.",
            "Three things matter this week. **Cash**, because that’s what kills companies. **Profit**, because that’s what we’re for. And **trust**, because we’ll need a lot of people to pick up the phone. They’re at the top of the page. Keep an eye on them.",
          ],
        },
        {
          id: "b1-gap",
          kind: "sum",
          title: "What are we short?",
          from: "kris",
          body: [
            `“Tomorrow we’ve sold **${num(SOLD)} MW**, right round the clock. The wind and hydro will make **${WIND}** and Firehill **${GAS}**. How many MWh are we [[short]], over the 24 hours?”`,
          ],
          answer: gap,
          unit: "MWh",
          dp: 0,
          hint: "Find the gap in MW, then multiply by the hours.",
          help: ["day"],
          steps: [
            `${num(SOLD)} − ${WIND} − ${GAS} = ${SOLD - WIND - GAS} MW`,
            `${SOLD - WIND - GAS} × 24 = ${num(gap)} MWh`,
          ],
          so: "It’s only eight per cent of what we sold. In a normal week nobody would mention it.",
        },
        {
          id: "b1-cover",
          kind: "choice",
          title: "Covering tomorrow",
          from: "kris",
          body: [
            `“Day-ahead’s at **£${DAY_AHEAD}**. I’ve never seen it that high, and I’ve been here nineteen years. The auction shuts in twenty minutes. Do we pay it?”`,
          ],
          options: [
            {
              text: `“Yes, all of it. ${money(gap * DAY_AHEAD)} is a bad day. Being short in this could be a bad year.”`,
              marks: { judgement: 2 },
              effect: { profit: -m(gap * DAY_AHEAD) },
              reply: `The [[systemprice|system price]] touched £${num(SYSTEM)} the next evening. You weren’t there to see it.`,
            },
            {
              text: "“Buy half. The forecast’s been wrong all week, so there’s a fair chance that the wind picks up by tomorrow.”",
              marks: { judgement: 1 },
              effect: { profit: -m((gap / 2) * (DAY_AHEAD + SYSTEM)) },
              reply: `It didn’t pick up. The half you left open cost £${num(SYSTEM)} a MWh, more than four times what you’d turned down.`,
            },
            {
              text: `“No. At £${DAY_AHEAD} they’re robbing us. We’ll go in short and settle up with the grid at whatever it comes to.”`,
              marks: { judgement: 0 },
              effect: { profit: -m(gap * SYSTEM), trust: -6 },
              reply: `It came to £${num(SYSTEM)}. The grid operator also rang Ruth, to ask why a company our size had turned up short on the coldest night of the year.`,
            },
          ],
        },
        {
          id: "b1-margin",
          kind: "sum",
          title: "The ten o’clock call",
          from: "euan",
          body: [
            `“The hedges on the exchange. We’re **${CLEARED} MW** [[short]] of next summer and winter, ${num(PERIODS.s27.hours)} hours in each case, and it’s up **£${RISE}** since Friday. They want the difference in cash by noon. How much, in £ millions?”`,
          ],
          answer: call / 1e6,
          unit: "£m",
          dp: 1,
          hint: "MW × hours × the rise. We sold, so when it goes up, we pay.",
          help: ["season", "million"],
          steps: [
            `${CLEARED} × ${num(PERIODS.s27.hours)} = ${num(CLEARED * PERIODS.s27.hours)} MWh`,
            `${num(CLEARED * PERIODS.s27.hours)} × £${RISE} = ${money(call)}`,
          ],
          effect: { cash: -m(call) },
          so: "We haven’t lost it. The power we’ll make next year is worth that much more. But the exchange wants its [[variationmargin|margin]] today, and the wind won’t pay us until October.",
        },
        {
          id: "b1-cash",
          kind: "choice",
          title: "The cupboard",
          from: "euan",
          body: [
            "“That’s gone out. If there’s another like it on Wednesday, we’ll be down to loose change, and the wages go on Friday. We’ve got a **£150m** [[facility]] with the banks that we’ve never touched. What do you think?”",
          ],
          options: [
            {
              text: "“Draw it today, all of it. Banks lend umbrellas when it’s dry. It’ll cost us £1m, and I’d rather have it and not need it.”",
              marks: { judgement: 2 },
              effect: { cash: 150, profit: -1 },
              reply:
                "Euan had the form filled in already. By Wednesday two other companies were asking the same banks, and the answers were slower.",
              flag: "drew",
            },
            {
              text: "“Close the exchange hedges. If there aren’t any hedges then there aren’t any margin calls, and we get the deposit back.”",
              marks: { judgement: 0 },
              effect: { cash: 25, profit: -35 },
              reply:
                "The calls stopped. So did the protection: you bought back at the very top, and next year’s wind is now unsold in a market that’s about to fall.",
              flag: "closed",
            },
            {
              text: "“Wait and see. There’s no point in paying a bank £1m for money that we might not need. Ask me again on Wednesday.”",
              marks: { judgement: 0 },
              effect: { trust: -5 },
              reply:
                "Euan wrote down the time. On Wednesday the bank said it would “need to take that to committee”.",
              flag: "waited",
            },
          ],
        },
      ],
      learned: [
        "Pay a bad price you know to avoid a worse one you don’t.",
        "A hedge can be right and still empty the bank account.",
        "Borrow before you need to.",
      ],
    },
    {
      id: "b2",
      date: "Tuesday 2 February",
      title: "Airdrie-Owe-Nians",
      weather: "still",
      aim: "When someone who owes you power stops answering the phone.",
      tasks: [
        {
          id: "b2-told",
          kind: "scene",
          title: "07:05",
          from: "priya",
          when: (f) => f.includes("halden-told"),
          effect: { cash: 4 },
          body: [
            "Airdrie-Owe-Nians stopped trading at seven this morning. They’d sold power they didn’t have, and couldn’t afford to buy it. Seventy thousand customers, and they still owe us a month of deliveries.",
            "It could be worse. You told Credit about them in December, and Credit made them get a **£4m [[guarantee|bank guarantee]]**. I rang the bank at five past. It’s ours.",
          ],
        },
        {
          id: "b2-quiet",
          kind: "scene",
          title: "07:05",
          from: "priya",
          when: (f) => !f.includes("halden-told"),
          body: [
            "Airdrie-Owe-Nians stopped trading at seven this morning. They’d sold power they didn’t have, and couldn’t afford to buy it. Seventy thousand customers, and they still owe us a month of deliveries.",
            "They’d been late with their collateral since the autumn. Credit are asking who knew, and why there’s no [[guarantee|bank guarantee]]. There’s nothing to claim on.",
          ],
        },
        {
          id: "b2-cost",
          kind: "sum",
          title: "What’s it cost us?",
          from: "priya",
          body: [
            `Airdrie-Owe-Nians had sold us **${HALDEN_MW} MW** for all of February at **${price(HALDEN_AT)}**. From tomorrow it won’t turn up. The rest of the month now costs **£${REST}**. With **${DAYS_LEFT} days** left, how much more will we pay than we’d agreed, in £ millions?`,
          ],
          answer: replace / 1e6,
          unit: "£m",
          dp: 2,
          hint: "It’s the difference in price that we’ve lost. MW × days × 24 × that.",
          help: ["day", "million"],
          steps: [
            `£${REST} − ${price(HALDEN_AT)} = ${price(REST - HALDEN_AT)}`,
            `${HALDEN_MW} × ${DAYS_LEFT} × 24 = ${num(HALDEN_MW * DAYS_LEFT * 24)} MWh`,
            `${price(REST - HALDEN_AT)} × ${num(HALDEN_MW * DAYS_LEFT * 24)} = ${money(replace)}`,
          ],
          effect: { profit: -m(replace) },
          so: "That’s [[counterparty|counterparty risk]]. The better the deal was for you, the more you lose when the other side fails. And they fail in the weeks when it hurts.",
        },
        {
          id: "b2-next",
          kind: "choice",
          title: "Who’s next?",
          from: "morag",
          body: [
            "“If Airdrie-Owe-Nians have gone, there’ll be others. The desk deals with thirty-one companies. What do you want from us today?”",
          ],
          options: [
            {
              text: "“By noon, a list of who owes us most and who’s weakest. Hold new deals with the names at the top of both.”",
              marks: { judgement: 2, people: 1 },
              effect: { trust: 4 },
              reply:
                "Morag had it by eleven. Two names were on both lists. One rang to ask if we were all right, which is what you do when you aren’t.",
            },
            {
              text: "“Stop trading with all of them until this is over. We can’t afford to lose another one this week.”",
              marks: { judgement: 0, people: 0 },
              effect: { trust: -10, profit: -4 },
              reply:
                "By lunchtime the rumour was that Kingsley couldn’t trade. Three of the thirty-one had stopped dealing with us.",
            },
            {
              text: "“Nothing extra. The limits are there for this, and they’re all inside them, so let’s leave the system to do its job.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "Airdrie-Owe-Nians were inside their limit too, last Friday. The limits were set for an ordinary January.",
            },
          ],
        },
        {
          id: "b2-homes",
          kind: "choice",
          title: "Seventy thousand homes",
          from: "ruth",
          body: [
            "“Ofgem’s on the line. Airdrie-Owe-Nians’ customers need a [[solr|new supplier]] by tonight, and they’d like it to be us. It’s about 90 MW we haven’t got, at these prices. Yes or no?”",
          ],
          options: [
            {
              text: "“Yes, if they confirm first that we can claim back what it costs us over the price cap. In writing, today.”",
              marks: { judgement: 2, people: 2 },
              effect: { cash: -12, trust: 12 },
              reply:
                "The letter came at four. The cash goes out now and comes back next year, and seventy thousand people didn’t notice a thing.",
            },
            {
              text: "“Yes. It’s the right thing to do and it’ll look good. We can sort the money out with them afterwards.”",
              marks: { judgement: 0, people: 2 },
              effect: { cash: -12, profit: -14, trust: 10 },
              reply:
                "It was, and it did. Afterwards, Ofgem agreed to about half. Generous, with fourteen million pounds of somebody else’s money.",
            },
            {
              text: "“No. We’ve enough problems of our own this week. Somebody bigger can take them on.”",
              marks: { judgement: 1, people: 0 },
              effect: { trust: -6 },
              reply:
                "It’s allowed, and Ofgem was polite about it. They’ll remember that they asked.",
            },
          ],
        },
      ],
      learned: [
        "When the other side fails, you lose the difference in price, and always on a bad day.",
        "A small warning in December is worth millions in February.",
        "It’s fine to say yes, with conditions, in writing.",
      ],
    },
    {
      id: "b3",
      date: "Wednesday 3 February",
      title: "Straight answers",
      weather: "dusk",
      aim: "What to say when everyone’s asking if you’re all right.",
      tasks: [
        {
          id: "b3-call",
          kind: "scene",
          title: "Another one",
          from: "euan",
          when: (f) => !f.includes("closed"),
          effect: { cash: -SECOND },
          body: [
            `Prices went up again overnight. The exchange has called for another **£${SECOND}m**, by noon.`,
            "This is the one I was worried about on Monday. It’s gone out. The number at the top of the page is what we’ve got left.",
          ],
        },
        {
          id: "b3-quiet",
          kind: "scene",
          title: "A quiet phone",
          from: "euan",
          when: (f) => f.includes("closed"),
          body: [
            `Prices went up again overnight, and nobody’s called for margin, because there’s nothing left to call on. If we’d kept the hedges it’d have been £${SECOND}m.`,
            "I ought to be pleased. But that’s next year’s income sitting out there with no price on it. What goes up like this comes down like this.",
          ],
        },
        {
          id: "b3-hold",
          kind: "choice",
          title: "An idea",
          from: "kris",
          body: [
            "“Hear me out. Everyone’s desperate this afternoon. If Firehill had a ‘technical problem’ until five, the price would go through the roof, and we’d make it all back on the evening. Nobody’d ever know. I’m only saying what we’re all thinking.”",
          ],
          options: [
            {
              text: "“No. That’s market manipulation, and it’s people’s heating. Firehill runs as planned. Let’s talk about it when you’ve slept.”",
              marks: { judgement: 2, people: 2 },
              effect: { trust: 3 },
              reply:
                "[[manipulation|Holding back a plant]] is against the law. He looked at his shoes. “Aye. Fair enough.” He’d been up for two nights. It’s why there’s more than one person in the room.",
            },
            {
              text: "“How much are we talking about? If it’s only a couple of hours, and we keep it between us…”",
              marks: { judgement: 0, people: 0 },
              effect: { profit: 6, trust: -40 },
              reply:
                "It made £6m. The regulator can see every plant’s output, every trade and every message. It took them nine days.",
            },
            {
              text: "“Tempting, but it’s too risky with everyone watching. Maybe another time, when things have calmed down.”",
              marks: { judgement: 1, people: 0 },
              effect: { trust: -4 },
              reply:
                "The right answer for the wrong reason, and Kris heard the reason. It isn’t wrong because you might be caught.",
            },
          ],
        },
        {
          id: "b3-paper",
          kind: "choice",
          title: "An hour until it’s online",
          from: "ruth",
          body: [
            "“One of the papers has a story: **‘Fears for Kingsley as cash runs low.’** They want a comment by three. The shares are already down six per cent. What do we say?”",
          ],
          options: [
            {
              text: "“The truth, to everyone at once: what cash we’ve got, what we’ve paid out, and that it comes back as we deliver the power.”",
              marks: { judgement: 2, people: 1 },
              effect: { trust: 12 },
              reply:
                "It went to the stock exchange first and the paper second. The headline became “Kingsley sets out its cash position”, and nobody clicked on it.",
            },
            {
              text: "“No comment. Whatever we say, they’ll twist it. It’ll be somebody else’s turn by the weekend.”",
              marks: { judgement: 0, people: 0 },
              effect: { trust: -10 },
              reply:
                "“Kingsley declined to comment.” Four of the people we trade with asked for cash up front before the end of the day.",
            },
            {
              text: "“Tell them it’s nonsense. Kingsley has no concerns about cash of any kind, and never has had.”",
              marks: { judgement: 0, people: 0 },
              effect: { trust: -20 },
              reply:
                "You’ve just told the stock market something that you know isn’t true. That’s an offence, and the margin payments are easy to look up.",
            },
          ],
        },
        {
          id: "b3-never",
          kind: "choice",
          title: "“Never again”",
          from: "alasdair",
          body: [
            "“If we hadn’t hedged, we’d have had no margin calls, and we’d be selling at these prices. It seems to me that the hedging did this. Should we stop?”",
          ],
          options: [
            {
              text: "“No. Keep the hedges and plan the cash. Do more of it off the exchange, and size the bank facility for a week like this.”",
              marks: { judgement: 2, people: 1 },
              effect: { trust: 6 },
              reply:
                "“So the risk we took wasn’t the one we were watching.” That’s it exactly. It goes in the minutes in his words.",
            },
            {
              text: "“Yes, at least for now. We’d have made a lot more this week without them, and the shareholders will say the same.”",
              marks: { judgement: 0, people: 1 },
              effect: { trust: -6 },
              reply:
                "This week, yes. Last spring prices fell by half, and the hedges paid everybody’s wages. You don’t cancel the insurance because the house didn’t burn down.",
            },
            {
              text: "“No. The policy was right and we followed it. This was a freak week, and I wouldn’t change a thing.”",
              marks: { judgement: 1, people: 0 },
              effect: { trust: -2 },
              reply:
                "Half right. The hedges were fine. Nearly running out of cash over them wasn’t.",
            },
          ],
        },
      ],
      learned: [
        "Holding back a plant to push up the price is a crime, however tired you are.",
        "Tell everyone the same true thing at the same time.",
        "Keep the hedge, and plan for the cash it might need.",
      ],
    },
  ],
  verdicts: [
    "“You kept your head. I’ll be asking for you next time.”",
    "“We got through it. A few of those I’d like to have back, and I expect you would too.”",
    "“Well. We’ve all learned something. Go home and sleep.”",
  ],
};
