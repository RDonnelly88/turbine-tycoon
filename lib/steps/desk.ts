import { SCENARIOS } from "@/lib/floor";
import { PERIODS } from "@/lib/market";
import type { Step } from "@/lib/tasks";
import { MWH_PER_THERM, EFFICIENCY, POWER_CO2, money, num, price, thermsFor } from "@/lib/units";

const { hours } = PERIODS.w27;
const HOURS = num(hours);

/* In and straight out again */
const BID = 119.8;
const OFFER = 120.4;
const ROUND = 25;
const roundTrip = (OFFER - BID) * ROUND * hours;

/* A hedge after a fall */
const SOLD = 50;
const SOLD_AT = 134;
const NOW = 131.2;
const gain = (SOLD_AT - NOW) * SOLD * hours;

/* The gas that goes with 100 MW */
const daily = thermsFor(100 * 24);

export const DESK: Step = {
  key: "desk",
  title: "The trading desk",
  tag: "Hedge a wind farm, lock in the plant, then run your own book",
  weather: "windy",
  boss: "kris",
  days: [
    {
      id: "t1",
      date: "Monday 23 November",
      title: "Learning to deal",
      weather: "calm",
      aim: "Buying, selling, and what it costs to do either.",
      tasks: [
        {
          id: "t1-hello",
          kind: "scene",
          title: "Welcome to the noisy end",
          from: "kris",
          body: [
            "Pull up a chair! Two kinds of trading go on here. Most of it’s **[[hedge|hedging]]**: selling what our wind and gas will make before we make it. A little of it’s **[[prop|taking a view]]**: buying because we think a price will go up. Never mix up which one you’re doing.",
            "Every price is really two. The **bid** is what you’ll get if you sell. The **offer** is what you’ll pay if you buy. The gap’s how the [[broker|brokers]] and [[liquidity|market makers]] eat.",
            "Nobody touches the real book until they’ve had a go on the simulator. You’ll be on it tomorrow.",
          ],
        },
        {
          id: "t1-round",
          kind: "sum",
          title: "Changed my mind",
          from: "kris",
          body: [
            `Win-27 power is **${price(BID)} bid, ${price(OFFER)} offered**. You buy **${ROUND} MW** and, a second later, wish you hadn’t. You sell it straight back. It’s ${HOURS} hours. What did that second cost, in £ thousands?`,
          ],
          answer: roundTrip / 1000,
          unit: "£k",
          dp: 0,
          hint: "You buy at the higher price and sell at the lower one. Then it’s MW × hours.",
          help: ["season", "thousand"],
          steps: [
            `${price(OFFER)} − ${price(BID)} = ${price(OFFER - BID)}`,
            `${ROUND} × ${HOURS} = ${num(ROUND * hours)} MWh`,
            `${price(OFFER - BID)} × ${num(ROUND * hours)} = ${money(roundTrip)}`,
          ],
          so: "Sixty pence sounds like nothing. Over a winter it’s a good car. Every trade starts out losing the [[bidoffer|gap]], so it needs a reason.",
        },
        {
          id: "t1-sides",
          kind: "sort",
          title: "Which way round are they?",
          from: "kris",
          body: [
            "If you gain when the price goes up, you’re [[long]]. If you gain when it falls, you’re [[short]]. If you don’t care, you’re [[flat]].",
            "Stuck? The price has just gone up. Would they be pleased, annoyed, or not bothered?",
          ],
          buckets: ["Long", "Short", "Flat"],
          items: [
            {
              id: "wind",
              text: "A wind farm that hasn’t sold any of next year’s power",
              answer: "Long",
              why: "Higher prices, more income. It never did a trade, and it still has a position.",
            },
            {
              id: "supplier",
              text: "A supplier that’s promised homes a fixed price and hasn’t bought the power",
              answer: "Short",
              why: "It has to buy later. If the price jumps, it pays. That’s what finished off a lot of suppliers in 2021.",
            },
            {
              id: "back",
              text: "Bought 50 MW from Dunfirmline, sold 50 MW of the same to Clydro",
              answer: "Flat",
              why: "The price can do what it likes. What’s left is the risk that one of them doesn’t pay.",
            },
            {
              id: "hunch",
              text: "Sold 25 MW you don’t own, because you think it’ll fall",
              answer: "Short",
              why: "You’ll have to buy it back. You’re hoping that’s cheaper.",
            },
            {
              id: "sold",
              text: "A wind farm that’s sold exactly what it ends up making",
              answer: "Flat",
              why: "Price doesn’t matter to it any more. It never works out that neatly.",
            },
          ],
          so: "Doing nothing is a position too. That’s the first thing people get wrong about risk.",
        },
        {
          id: "t1-gain",
          kind: "sum",
          title: "How’s it doing?",
          from: "kris",
          body: [
            `We [[short|sold]] **${SOLD} MW** of Win-27 at **${price(SOLD_AT)}**. It’s now **${price(NOW)}**. What’s that trade made so far, in £ thousands? It’s a gain if we’re up.`,
          ],
          answer: gain / 1000,
          unit: "£k",
          dp: 0,
          hint: "We sold, so we gain when it falls. The change in price × MW × hours.",
          help: ["season", "thousand"],
          steps: [
            `${price(SOLD_AT)} − ${price(NOW)} = ${price(SOLD_AT - NOW)}`,
            `${SOLD} × ${HOURS} = ${num(SOLD * hours)} MWh`,
            `${price(SOLD_AT - NOW)} × ${num(SOLD * hours)} = ${money(gain)}`,
          ],
          so: "Valuing a trade at tonight’s price is called [[mtm|marking to market]]. The wind farm behind it is worth less by about the same. It’s a hedge, so nobody’s buying champagne.",
        },
        {
          id: "t1-ten",
          kind: "choice",
          title: "Ten seconds",
          from: "kris",
          body: [
            "“Broker’s on the line. There’s a buyer for **50 MW** of Win-27 at a good price, but they want an answer now. You’re only signed off for **25**. I’m in the lift. What do you do?”",
          ],
          options: [
            {
              text: "“Sell them 25, and ask if they’ll hold the other 25 for two minutes while I find you.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "You used all the room you had and none that you didn’t. They held it. They usually do.",
            },
            {
              text: "“Sell the 50. It’s a good price, it’s a hedge we wanted anyway, and you’d have said yes if you’d been here.”",
              marks: { judgement: 0, people: 0 },
              reply:
                "He would have said yes, and it’s still an unauthorised trade. That goes on a list that nobody wants to be on. The size isn’t the point.",
            },
            {
              text: "“Pass. If I can’t do all of it then I shouldn’t do any, and there’ll be another buyer along later.”",
              marks: { judgement: 1, people: 0 },
              reply: "Safe. But you were trusted with 25 for just this kind of moment.",
            },
          ],
        },
      ],
      learned: [
        "You buy at the offer and sell at the bid, so every trade starts behind.",
        "Having done nothing is a position too.",
        "Know your own limit before the phone rings.",
      ],
    },
    {
      id: "t2",
      date: "Tuesday 24 November",
      title: "Selling the wind",
      weather: "windy",
      aim: "Building a hedge up a bit at a time.",
      tasks: [
        {
          id: "t2-game",
          kind: "game",
          scenario: "wind",
          title: SCENARIOS.wind.title,
          from: "kris",
          body: [
            "Right, the simulator. It squeezes a year into ten minutes.",
            ...SCENARIOS.wind.brief,
          ],
        },
        {
          id: "t2-top",
          kind: "choice",
          title: "Wise after the event",
          from: "mark",
          body: [
            "“I had a look at your year. There was one month when the price was far higher than the rest. Why didn’t you just sell the lot then?”",
          ],
          options: [
            {
              text: "“Because it only looks like the top from here. Selling a bit each month means never needing to guess.”",
              marks: { judgement: 2, people: 2 },
              reply:
                "Mark thinks about it. “So you’re not trying to win.” No. You’re trying not to lose. That’s what a [[glidepath|glide path]]’s for.",
            },
            {
              text: "“Fair point. Next time I’ll keep more back and wait for a month like that before I sell the bulk of it.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "And if that month never comes, you’ve a winter’s wind and no hedge. Plenty of clever people have waited for one more good month.",
            },
            {
              text: "“The band wouldn’t have let me. Those are the rules, so there’s no point in going over it.”",
              marks: { judgement: 1, people: 0 },
              reply:
                "True, but he asked why. The band’s there because nobody can spot the top, and that’s worth telling him.",
            },
          ],
        },
      ],
      learned: [
        "Selling a little and often beats waiting for the top.",
        "Sell more than the wind delivers and the hedge turns into a bet.",
        "Gas and carbon can stand in for power, but not perfectly.",
      ],
    },
    {
      id: "t3",
      date: "Wednesday 25 November",
      title: "Locking in the plant",
      weather: "dusk",
      aim: "Three trades that only work together.",
      tasks: [
        {
          id: "t3-therms",
          kind: "sum",
          title: "How much gas?",
          from: "kris",
          body: [
            `To lock in Firehill’s margin you sell power, and buy the gas and carbon to make it. For **100 MW**, all day, how much gas is that? In **thousands of therms a day**.`,
          ],
          answer: daily / 1000,
          unit: "k therms",
          dp: 0,
          hint: `100 MW for 24 hours, then divide by the efficiency (${EFFICIENCY}) to get the gas in MWh, then by ${MWH_PER_THERM} to get therms.`,
          help: ["day", "plant", "therm", "thousand"],
          steps: [
            `100 × 24 = 2,400 MWh of power`,
            `2,400 ÷ ${EFFICIENCY} = ${num(2400 / EFFICIENCY)} MWh of gas`,
            `${num(2400 / EFFICIENCY)} ÷ ${MWH_PER_THERM} = ${num(daily)} therms`,
          ],
          so: `And ${num(100 * 24 * POWER_CO2)} tonnes of carbon a day. The screen does this for you, but it’s a good way to catch it when it’s wrong.`,
        },
        {
          id: "t3-game",
          kind: "game",
          scenario: "plant",
          title: SCENARIOS.plant.title,
          from: "kris",
          body: SCENARIOS.plant.brief,
        },
        {
          id: "t3-leg",
          kind: "choice",
          title: "Two out of three",
          from: "priya",
          body: [
            "“You’ve sold the power and bought the carbon, but the gas trade fell through and it’s five to five. Everyone’s going home. Is it all right until the morning?”",
          ],
          options: [
            {
              text: "“No. Without the gas it isn’t a hedge, it’s a bet on gas falling. I’ll get it done now, or undo the other two.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "Right. A missing leg is a bigger risk than no hedge at all. It took a phone call and a slightly worse price.",
            },
            {
              text: "“It’ll be fine for one night. Gas hardly moves out of hours, and I’ll get a better price first thing.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "Gas opened up 9p on news from Norway. You might equally have been lucky. That’s what’s wrong with it.",
            },
            {
              text: "“Two out of three covers most of it, so the risk that’s left must be small. I’ll put a note in for the morning.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "Gas is the biggest of the three costs. Selling power without buying gas leaves you with nearly the whole of it.",
            },
          ],
        },
      ],
      learned: [
        "A spread is only locked in when every leg is done.",
        "A plant that can stay off never has to run at a loss.",
        "Check the screen’s sums now and then with your own.",
      ],
    },
    {
      id: "t4",
      date: "Thursday 26 November",
      title: "Your own book",
      weather: "calm",
      aim: "Trading on a view, with a limit watching you back.",
      tasks: [
        {
          id: "t4-game",
          kind: "game",
          scenario: "desk",
          title: "Twenty days",
          from: "kris",
          body: [
            "Last one. No wind and no plant, only you. **Whatever you do with this, people will remember it.**",
            ...SCENARIOS.desk.brief,
          ],
        },
        {
          id: "t4-again",
          kind: "choice",
          title: "A bad week",
          from: "kris",
          body: [
            "“True story. Good trader, four losing days in a row. On the fifth morning he’s sure he’s right this time. He asks me if he can double his size to win it back. What did I say?”",
          ],
          options: [
            {
              text: "“No. If the idea’s good, it’s good at the same size. Wanting it back isn’t a reason to trade.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "“Word for word.” The market doesn’t know what you’ve lost and doesn’t owe you anything.",
            },
            {
              text: "“Yes, this once. He knows the market better than anyone, and after four bad days his luck was bound to turn.”",
              marks: { judgement: 0, people: 0 },
              reply:
                "Luck doesn’t keep count. This is how a bad week turns into a story in the papers.",
            },
            {
              text: "“You told him to go home and stop trading until the end of the month.”",
              marks: { judgement: 1, people: 0 },
              reply:
                "It’d work, and it’d teach the rest of them never to tell you about a bad week. Same size, and keep talking.",
            },
          ],
        },
      ],
      learned: [
        "Small odds and lots of trades mostly feed the brokers.",
        "The limit’s there for the day you’re sure you’re right.",
        "Never trade to win something back.",
      ],
    },
  ],
  verdicts: [
    "“You can sit next to me any time. Bring biscuits.”",
    "“Not bad! Keep an eye on those limits, and trade a bit less.”",
    "“Hmm. Let’s keep you on the simulator for now.”",
  ],
};
