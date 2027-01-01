import type { Moment } from "@/lib/balance";
import { fleet } from "@/lib/steps/market";
import type { Step } from "@/lib/tasks";
import {
  AHEAD,
  CAP,
  ECIU,
  GAS,
  GRID,
  NESO,
  OFGEM,
  PLAN,
  REVIEW,
  SAVED,
  SPICE,
  UCL,
  WIND,
  WORTH,
} from "@/lib/today";
import { num, price } from "@/lib/units";

/* The bill */
const WHAT = [
  "Mostly gas, and power whose price often follows gas. The cost of [[cfd|contracts]] for new wind farms is in here too.",
  "[[networkcharges|Pylons, cables and pipes]], and keeping the grid in balance. Remember that last bit for later on.",
  "Call centres, meters and vans. Also bills that other people never pay.",
  "[[policycosts|Schemes]] for clean power and for homes that struggle to pay. More than twice this until April 2026.",
  "What the [[pricecap|cap]] allows them. Whether they make it is another matter.",
  "A 5% tax on the gas, a cushion for surprises, and small adjustments between customers.",
];
const units = CAP.kwh * CAP.unit;
const daily = 365 * CAP.daily;

/* The same hour with and without the wind */
const BLOWING = 14;
const HOUR = 33;
const calm = fleet(0).filter((p) => p.gw > 0);
const gasPrice = fleet(BLOWING).find((p) => p.name === "Newer gas")!.cost;
const dearest = Math.max(...calm.map((p) => p.cost));

/* The full wire: one windy hour */
const NORTH = { name: "Scotland", makes: 11, uses: 3 };
const SOUTH = { name: "England and Wales", makes: 16, uses: 24 };
const WIRE = 6.5;
const TRAPPED = (NORTH.makes - NORTH.uses - WIRE) * 1000;
const FULL: Moment = {
  when: "02:00",
  what: "",
  need: [
    { where: NORTH.name, mw: -TRAPPED },
    { where: SOUTH.name, mw: TRAPPED },
  ],
  offers: [
    {
      name: "Pumped hydro",
      note: "Would fill its loch with cheap power",
      where: NORTH.name,
      mw: -300,
      cost: -10,
    },
    {
      name: "Newer wind farm",
      note: "No subsidy, so it doesn’t lose much",
      where: NORTH.name,
      mw: -600,
      cost: 25,
    },
    {
      name: "Older wind farm",
      note: "Loses its subsidy if it stops",
      where: NORTH.name,
      mw: -600,
      cost: 75,
    },
    {
      name: "Oldest wind farm",
      note: "Loses a bigger subsidy",
      where: NORTH.name,
      mw: -600,
      cost: 95,
    },
    {
      name: "Running gas plant",
      note: "At half power, so it can go up",
      where: SOUTH.name,
      mw: 800,
      cost: 128,
    },
    { name: "Imports", note: "A bit more from Norway", where: SOUTH.name, mw: 200, cost: 120 },
    { name: "Warm gas plant", note: "Went off an hour ago", where: SOUTH.name, mw: 500, cost: 155 },
    { name: "Peakers", note: "Small, quick and dear", where: SOUTH.name, mw: 500, cost: 240 },
    {
      name: "Spare gas plant",
      note: "Would turn down, and save its gas",
      where: SOUTH.name,
      mw: -500,
      cost: -95,
    },
  ],
};

/* An evening in the control room */
const GB = "Britain";
const store = (hydro: number, battery: number) => [
  {
    name: "Big battery",
    note: "Good for one hour tonight",
    where: GB,
    mw: 300,
    cost: battery,
    once: true,
  },
  {
    name: "Pumped hydro",
    note: "Good for one hour tonight",
    where: GB,
    mw: 600,
    cost: hydro,
    once: true,
  },
];
const EVENING: Moment[] = [
  {
    when: "16:30",
    what: "The wind’s dropping faster than anyone forecast.",
    need: [{ where: GB, mw: 600 }],
    offers: [
      ...store(110, 95),
      { name: "Gas plant", note: "Running, with room to spare", where: GB, mw: 600, cost: 132 },
      { name: "Peakers", note: "Quick, and never cheap", where: GB, mw: 300, cost: 240 },
    ],
  },
  {
    when: "18:00",
    what: "Everyone’s home and cooking, and a big plant has just tripped.",
    need: [{ where: GB, mw: 1200 }],
    offers: [
      ...store(110, 95),
      { name: "Gas plant", note: "Running, with room to spare", where: GB, mw: 600, cost: 150 },
      { name: "Older gas plant", note: "Burns more for each MWh", where: GB, mw: 300, cost: 190 },
      { name: "Peakers", note: "They know you need them", where: GB, mw: 300, cost: 320 },
    ],
  },
  {
    when: "23:30",
    what: "Kettles off, lights out, and the wind’s come back. Now there’s too much.",
    need: [{ where: GB, mw: -900 }],
    offers: [
      { name: "Gas plant", note: "Turns down, and saves its gas", where: GB, mw: -600, cost: -95 },
      {
        name: "Older gas plant",
        note: "Has to stay warm for the morning",
        where: GB,
        mw: -300,
        cost: -60,
      },
      { name: "Cold store", note: "Freezes its fish a bit harder", where: GB, mw: -300, cost: -20 },
      { name: "Wind farm", note: "Loses its subsidy if it stops", where: GB, mw: -900, cost: 75 },
    ],
  },
];

const USED = 280;
const spread = (AHEAD.peak * 1000) / USED;

export const WHY: Step = {
  key: "why",
  title: "Why’s power so expensive?",
  tag: "The bill, the wind, the full wires, the balancing act, and what might fix it",
  weather: "windy",
  boss: "isla",
  asks: true,
  days: [
    {
      id: "w1",
      date: "Question 1",
      title: "Where does the money go?",
      weather: "dusk",
      aim: "What’s in a home’s energy bill, and what gas has to do with the price of power.",
      tasks: [
        {
          id: "w1-split",
          kind: "split",
          title: "Share out £100",
          from: "isla",
          body: [
            "I’m **Isla**. I watch the market at Kingsley, and this is what people ask me at every party I go to.",
            `Start with your own bill. Take **£100** from a typical home’s gas and electricity in early 2027. **Where does it go?** Have a guess before you look.`,
          ],
          parts: CAP.split.map((p, i) => ({ ...p, what: WHAT[i] })),
          so: `The biggest part by far is the energy itself. It was £47 of every £100 at the end of 2026, before prices jumped with conflict in the Middle East and Europe’s gas stores running low. That took the [[pricecap|cap]] from £${num(CAP.before)} to **£${num(CAP.now)}** a year for a typical home.`,
          sources: [OFGEM],
        },
        {
          id: "w1-year",
          kind: "sum",
          title: "Just the electricity",
          from: "isla",
          body: [
            `A typical home uses **${num(CAP.kwh)} kWh** of electricity a year. On the cap, each one costs **${CAP.unit}p**. Then there’s a [[standingcharge|standing charge]] of **${CAP.daily}p** a day, for **365** days. What’s that in **pounds** a year?`,
          ],
          answer: (units + daily) / 100,
          unit: "£",
          dp: 0,
          help: ["pounds"],
          hint: "The units, plus the days. Put brackets round the two before you turn pence into pounds.",
          steps: [
            `${num(CAP.kwh)} × ${CAP.unit}p = ${num(units)}p`,
            `365 × ${CAP.daily}p = ${num(daily)}p`,
            `(${num(units)} + ${num(daily)}) ÷ 100 = £${num((units + daily) / 100)}`,
          ],
          so: `About £${num(Math.round(daily / 100), 0)} of that is the standing charge, and you’d pay it if you never switched on a light.`,
          sources: [OFGEM],
        },
        {
          id: "w1-often",
          kind: "choice",
          title: "A number everyone repeats",
          from: "isla",
          body: [
            `“I keep seeing posts that say **gas sets the price of power 97% of the time** in Britain. It’s from a real study of 2021. Would you share it today?”`,
          ],
          options: [
            {
              text: "“Not without checking. Newer counts run from about half the time to 85%, depending on the method, and it falls as wind grows.”",
              marks: { judgement: 2 },
              reply: `One count has gas setting the price **${GAS.most}%** of the time in 2025. A new one from UCL says about **half**. Gas only made **${GAS.made}%** of the power. All of them agree on the main thing: it sets the price far more often than its share would suggest, because it’s so often the [[marginal|last plant needed]].`,
            },
            {
              text: "“Yes. It’s from a proper study, and gas still makes most of Britain’s power, so the number can’t have changed much since then.”",
              marks: { judgement: 0 },
              reply: `Gas made about **${GAS.made}%** of the power in 2025, not most of it. It sets the price so often because it’s the [[marginal|last plant needed]], not because it’s the biggest.`,
            },
            {
              text: "“No, it’s nonsense. Most of our power comes from wind and nuclear now, so it’s those that decide what everyone pays.”",
              marks: { judgement: 0 },
              reply:
                "How much a plant makes doesn’t decide the price. The [[marginal|last one needed]] does, and that’s still gas in a great many hours. The number’s old, but the idea’s right.",
            },
          ],
          sources: [UCL, SPICE],
        },
        {
          id: "w1-news",
          kind: "sort",
          title: "Will the bill notice?",
          from: "isla",
          body: [
            "Now you know what’s in it. What would each of these do to a home’s electricity bill **over the next year**?",
          ],
          buckets: ["Up", "Down", "Hardly moves"],
          items: [
            {
              id: "gulf",
              text: "Gas tankers can’t get out of the Gulf for a month",
              answer: "Up",
              why: "Britain doesn’t have to buy that gas to pay for it. Everyone bids for what’s left, and gas often sets the price of power.",
            },
            {
              id: "windy",
              text: "A mild winter, and one of the windiest years on record",
              answer: "Down",
              why: "Gas is needed less often and costs less. The grid pays more for full wires, but that’s a smaller sum.",
            },
            {
              id: "profit",
              text: "Suppliers agree to make no profit at all",
              answer: "Hardly moves",
              why: "It’s about £2.50 in every £100. Welcome, but you’d be hard pushed to spot it.",
            },
            {
              id: "pylons",
              text: "Ofgem lets the network companies spend billions more on wires",
              answer: "Up",
              why: "It goes on [[networkcharges|network charges]], a bit at a time over decades. The hope is that it saves more than it costs.",
            },
            {
              id: "farm",
              text: "One new wind farm opens off the Moray coast",
              answer: "Hardly moves",
              why: "Good news, but one farm’s about a hundredth of the power Britain uses. It takes a lot of them to push gas out for long.",
            },
          ],
          so: "Big moves in a bill nearly always start with gas. The slow climb underneath is the wires.",
        },
      ],
      learned: [
        "More than half of a home’s bill is the gas and power itself. The supplier’s profit is about £2.50 in every £100.",
        "The last plant needed sets the price for all of them, and that’s gas far more often than its share of the power.",
        "A price that’s true of one year can be badly out in another, so look for the date.",
      ],
    },
    {
      id: "w5",
      date: "Question 2",
      title: "What does wind do to the price?",
      weather: "windy",
      aim: "What an hour of power would cost if there weren’t any wind farms.",
      tasks: [
        {
          id: "w5-gone",
          kind: "stack",
          title: "Take the wind away",
          from: "isla",
          body: [
            `Here’s an ordinary breezy hour. Britain needs **${HOUR} GW**, and **${BLOWING} GW** of it’s coming from wind. A newer gas plant is the last one needed, so everyone’s paid **£${gasPrice}** a MWh.`,
            "Now imagine that nobody had ever built a wind farm. It’s the same hour, with the same kettles on. **Which plant sets the price?**",
          ],
          plants: calm,
          demand: HOUR,
          so: `Every gas plant in the country’s flat out, old ones and all, and it still isn’t enough. So the peakers start, and everyone pays **£${dearest}** instead of £${gasPrice}. The wind didn’t only make cheap power. It kept the dearest plants switched off, and that brought the price down for **every** MWh.`,
        },
        {
          id: "w5-third",
          kind: "sum",
          title: "Over a whole year",
          from: "isla",
          body: [
            `That was one hour, with round numbers. For the real thing: in 2025, power for the next day cost about **£${WIND.with}** a MWh on average. One estimate is that with no wind farms it’d have been **£${WIND.without}**. By what **percentage** did wind bring the price down?`,
          ],
          answer: ((WIND.without - WIND.with) / WIND.without) * 100,
          unit: "%",
          dp: 0,
          help: [],
          hint: "Find how much lower it is. Then divide by the price it would have been, as that’s where it came down from.",
          steps: [
            `£${WIND.without} − £${WIND.with} = £${WIND.without - WIND.with}`,
            `£${WIND.without - WIND.with} ÷ £${WIND.without} × 100 = ${num(((WIND.without - WIND.with) / WIND.without) * 100)}%`,
          ],
          so: `Nearly a third off. It comes from the ECIU, a think tank that’s in favour of clean power, and it had to model a Britain without wind farms, so call it an estimate. That’s the price firms pay for power. A home’s bill has the wires and the rest on top.`,
          sources: [ECIU],
        },
        {
          id: "w5-levy",
          kind: "choice",
          title: "“It’s the wind subsidies”",
          from: "isla",
          body: [
            "“My uncle says it every Christmas: **‘Bills are only this high because we’re all paying for wind farms.’** I’ve got until the pudding to come up with something good.”",
          ],
          options: [
            {
              text: "“We do pay towards them, and it’s on the bill. But they’ve pushed gas out, and that seems to have saved us a lot more than it cost.”",
              marks: { judgement: 2, people: 2 },
              reply: `He’s having a think. Researchers at UCL put the support at about **£${SAVED.support} billion** from 2010 to 2023, and reckon that Britain was about **£${SAVED.net} billion** better off even after paying it. Part of that is wind making gas itself cheaper, and people argue about how much. But it’s gas that sent bills through the roof in 2022, and it’s gas that did it this winter.`,
            },
            {
              text: "“That’s a myth. Wind farms have never had a penny of anyone’s money, and the wind’s free, so they can’t be on the bill at all.”",
              marks: { judgement: 0, people: 0 },
              reply:
                "He’s got his bill with him. There’s been support for wind on it for over twenty years, and now he won’t believe the rest of what you say, which is the good part.",
            },
            {
              text: "“You’re right. If we stopped building them and went back to gas, we’d all be paying a good bit less by this time next year.”",
              marks: { judgement: 0, people: 1 },
              reply: `He’s delighted, and you’re both wrong. The farms that are up are holding the price down already. Without them, power in 2025 might have cost £${WIND.without} a MWh and not £${WIND.with}.`,
            },
          ],
          sources: [WORTH, ECIU],
        },
        {
          id: "w5-more",
          kind: "sort",
          title: "A good day for wind?",
          from: "isla",
          body: [
            "Wind makes the most difference when it’s pushing something dear out of the way. What does **a big gust of wind** do to the price in each of these?",
          ],
          buckets: ["Brings it right down", "Brings it down a bit", "Doesn’t change it"],
          items: [
            {
              id: "peak",
              text: "A cold evening, with the peakers running",
              answer: "Brings it right down",
              why: "It switches off the dearest plants there are, and the price falls to whatever’s next.",
            },
            {
              id: "day",
              text: "An ordinary afternoon, with newer gas plants running",
              answer: "Brings it down a bit",
              why: "A few fewer gas plants run. The next one along costs nearly the same, but less gas gets burnt.",
            },
            {
              id: "night",
              text: "A windy June night, with no gas needed",
              answer: "Doesn’t change it",
              why: "It’s already about as cheap as it gets. That’s when you want batteries to fill up, or a cable to somebody who needs it.",
            },
          ],
          so: `Wind made about ${WIND.made}% of Britain’s power in 2025, more than anything else did. Every bit of it’s a bit of gas that nobody had to buy.`,
        },
      ],
      learned: [
        "Wind has no fuel to pay for, so it goes first and keeps the dearest plants switched off.",
        `One estimate is that wind made power about a third cheaper in 2025.`,
        "Support for wind is a real cost on the bill. There’s good evidence that it’s saved more than it’s cost.",
      ],
    },
    {
      id: "w2",
      date: "Question 3",
      title: "Why’s good wind going to waste?",
      weather: "windy",
      aim: "The wind’s there, and the wires aren’t. What happens in a gale when there’s no way south.",
      tasks: [
        {
          id: "w2-wire",
          kind: "balance",
          title: "A gale at two in the morning",
          from: "isla",
          body: [
            `It’s blowing hard in Scotland and everyone’s asleep. There’s **8 GW** to spare, and the wires south can only carry **${WIRE} GW**. That’s a [[constraint]].`,
            "You run the grid. The power that’s stuck has to stop being made, and England still has to get its lights on. **Get both sides level, for as little as you can.** Prices are for each MWh.",
          ],
          map: { top: NORTH, bottom: SOUTH, wire: WIRE },
          moments: [FULL],
          so: "You paid twice: a bit to stop power on one side, and a lot more to start it on the other. The plant that would turn **down** in England looks tempting, as it pays you. But England’s short already, so it digs the hole deeper.",
        },
        {
          id: "w2-paid",
          kind: "choice",
          title: "“Paid to do nothing”",
          from: "isla",
          body: [
            "“When the wires are full, our wind farms are told to stop, and we’re paid for it. A reporter’s got hold of it. **‘Britain spent £2 billion paying wind farms to do nothing. Isn’t that a scandal?’** What do I tell him?”",
          ],
          options: [
            {
              text: "“The £2 billion’s real. But about three-quarters went to other plants, mostly gas, to make the power that couldn’t get through.”",
              marks: { judgement: 2, people: 2 },
              reply: `Right on both counts. Full wires cost **£${GRID.wires} billion** in the year to March 2026, and the grid says about **${GRID.replacing * 100}%** of the cost of turning wind down is really the replacement power. The wind was there and the wires weren’t. “Why weren’t they built in time?” is a much better story, and now he’s writing it.`,
            },
            {
              text: "“It’s all wrong. Wind farms are never paid to stop. They just lose out when it’s too windy, the same as anyone would.”",
              marks: { judgement: 0, people: 0 },
              reply:
                "They are paid, and he can look it up. You’ve turned a fair question into a story about a power company that wasn’t straight with him.",
            },
            {
              text: "“It is a scandal. If we’d built fewer wind farms there’d be nothing to switch off, and bills would be lower for everyone.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "He’ll love it. But without the wind there’d be more gas burnt all year round, and that’s the dearest part of the bill. It’s the wires that are behind.",
            },
          ],
          sources: [NESO],
        },
        {
          id: "w2-split",
          kind: "sum",
          title: "Where did the money go?",
          from: "isla",
          body: [
            `Let’s give him a number. Full wires cost **£${GRID.wires} billion** in the year. Say **${GRID.replacing * 100}%** of it paid for replacement power. How much is that, in **£ billions**?`,
          ],
          answer: GRID.wires * GRID.replacing,
          unit: "£bn",
          dp: 1,
          help: ["share"],
          hint: "Take off the % sign first.",
          steps: [
            `£${GRID.wires}bn × ${GRID.replacing * 100} ÷ 100 = £${num(GRID.wires * GRID.replacing, 1)}bn`,
          ],
          so: "Which leaves about half a billion for turning things down. When gas is dear, so is the replacement, so even this bill goes up with gas.",
          sources: [NESO],
        },
        {
          id: "w2-ease",
          kind: "sort",
          title: "What helps the wire?",
          from: "isla",
          body: [
            "It’s windy again and the wires from Scotland are full. What would each of these do **to that**?",
          ],
          buckets: ["Eases it", "Makes it worse", "No difference"],
          items: [
            {
              id: "fife",
              text: "A big data centre opens in Fife",
              answer: "Eases it",
              why: "It uses the power before it gets to the wire. The same one near London would do nothing for it.",
            },
            {
              id: "gas",
              text: "A gas plant near Aberdeen starts up",
              answer: "Makes it worse",
              why: "It takes up room on the wire that wind could have had for nothing. The grid would pay it to stop first.",
            },
            {
              id: "sea",
              text: "A cable under the sea from Peterhead to Yorkshire",
              answer: "Eases it",
              why: "It’s another road south. Several are being built or planned.",
            },
            {
              id: "kent",
              text: "A gas plant opens in Kent",
              answer: "No difference",
              why: "It’s on the far side. It might be cheaper than the plant you’d have started, but the wire’s no emptier.",
            },
            {
              id: "work",
              text: "A line’s switched off for a month, so a bigger one can go up",
              answer: "Makes it worse",
              why: "For now. Some of the cost of full wires is the cost of making room to fix them.",
            },
            {
              id: "ayr",
              text: "Batteries in Ayrshire that charge when it’s windy",
              answer: "Eases it",
              why: "Until they’re full, which takes a few hours. A gale can last for days.",
            },
          ],
          so: "None of this is the wind’s fault. It’s blowing where it always has, and turbines go up faster than pylons do. Every bit of wire, storage or new demand in the north means more of it gets used.",
        },
      ],
      learned: [
        "The wind isn’t the problem. When the wires are full, the grid pays someone to stop on one side and someone else to start on the other.",
        "Most of the money goes on the replacement, which is usually gas.",
        "Using power near the wind helps the wires. Using it far away doesn’t.",
      ],
    },
    {
      id: "w3",
      date: "Question 4",
      title: "Who keeps the lights level?",
      weather: "dusk",
      aim: "An evening in the grid’s control room, where supply has to match demand all the time.",
      tasks: [
        {
          id: "w3-hello",
          kind: "scene",
          title: "Fifty times a second",
          from: "mark",
          body: [
            "Power can’t sit about on a shelf. What’s made has to match what’s used, every second. If it does, the grid hums along at **50** beats a second. That’s its [[frequency]]. Too little power and it sags, too much and it climbs. Let it go too far and things switch themselves off to stay safe.",
            "Traders do most of the work ahead of time. But an hour before each half hour the trading stops, and whatever’s still wrong is the grid’s to fix. It has a market of its own for that: the [[balancingmechanism|Balancing Mechanism]]. We’re all in it, naming our price to go up or down.",
            "Tonight you’re the one choosing.",
          ],
        },
        {
          id: "w3-evening",
          kind: "balance",
          title: "Your evening on the desk",
          from: "mark",
          body: [
            "Three things will go wrong. For each, **take the offers that get Britain level for the least money**. The battery and the hydro can only be used **once** tonight, so think about when you’ll want them most. Prices are for each MWh, and each fix lasts an hour.",
          ],
          moments: EVENING,
          so: "The trap was the hydro at half past four. It was the cheapest thing on the list for the job, but it was worth more at six. Stored power’s worth what it’ll save you **later**. And after eleven, plants pay you to turn down, because they keep the gas they’d have burnt.",
        },
        {
          id: "w3-who",
          kind: "choice",
          title: "Who picks up the bill?",
          from: "mark",
          body: [
            `All this came to **£${GRID.all} billion** in the year to March 2026, with the full wires in it. So who pays?`,
          ],
          options: [
            {
              text: "“Everyone who uses power. Suppliers pay it for each unit their customers use, and it’s in the wires part of the bill.”",
              marks: { judgement: 2 },
              reply:
                "That’s it. It’s a small charge on every unit, and it’s in the £19 for pipes and wires you saw earlier. On top of that, whoever was out of [[imbalance|balance]] pays for their own share of the trouble.",
            },
            {
              text: "“Whoever caused it. The wind farms that got the forecast wrong and the plant that tripped pay all of it between them.”",
              marks: { judgement: 1 },
              reply:
                "They do pay for being out of [[imbalance|balance]], and it can hurt. But nobody caused the full wires, or the peak at six, so the rest is shared by everyone who uses power.",
            },
            {
              text: "“The Government. Keeping the lights on is a public service, so it’s paid for out of tax, like roads and hospitals are.”",
              marks: { judgement: 0 },
              reply:
                "The operator’s been owned by the public since 2024, but its costs aren’t paid from tax. They’re on bills.",
            },
          ],
          sources: [NESO],
        },
      ],
      learned: [
        "Supply has to match demand every second, and the grid pays plants, batteries and big users to close the gap.",
        "Stored power is worth what it’ll save at the worst hour, not the first one.",
        "Balancing isn’t paid for by anyone in particular. It’s on every bill.",
      ],
    },
    {
      id: "w4",
      date: "Question 5",
      title: "What would you change?",
      weather: "calm",
      aim: "Four big ideas, the case for each, and what’s wrong with it.",
      tasks: [
        {
          id: "w4-catch",
          kind: "sort",
          title: "Everything has a catch",
          from: "isla",
          body: [
            "Each of these has clever people behind it. Match each one to its **biggest catch**.",
          ],
          buckets: [
            "Takes years to build",
            "Runs out in hours",
            "Some places pay more",
            "Costs us if prices fall",
          ],
          items: [
            {
              id: "cables",
              text: "More cables from north to south",
              answer: "Takes years to build",
              why: "**For:** the wind that’s wasted today would get to people. **Against:** a big line can take ten years, someone has to live beside it, and it’s paid for on bills.",
            },
            {
              id: "zones",
              text: "A different price in each part of the country",
              answer: "Some places pay more",
              why: "**For:** cheap power where there’s plenty would bring factories to it. **Against:** homes a few miles apart could pay different prices, and nobody would know what a new wind farm’s going to earn.",
            },
            {
              id: "storage",
              text: "A lot more batteries",
              answer: "Runs out in hours",
              why: "**For:** quick to build, and they fill up on wasted wind. **Against:** most last a few hours. A still, cold week needs something else.",
            },
            {
              id: "contracts",
              text: "Fixed prices for wind and solar, agreed for 20 years",
              answer: "Costs us if prices fall",
              why: "**For:** bills stop jumping whenever gas does, and it’s cheaper to borrow for. **Against:** if power gets cheap, we’re still paying the price we agreed. It’s how [[cfd|CfDs]] work.",
            },
          ],
          so: "None of them is wrong, and none of them is quick. Most people who’ve looked at it hard want some of each, and argue about how much.",
        },
        {
          id: "w4-zones",
          kind: "choice",
          title: "One price or many?",
          from: "isla",
          body: [
            "“The UK Government spent three years looking at [[zonalpricing|zonal pricing]]. In July 2025 it said **no**, and kept one price for all of Britain. Someone at work says that proves it was a daft idea. Does it?”",
          ],
          options: [
            {
              text: "“No. It could have cut waste, but it’d have taken about seven years and made building new power riskier. They judged that wasn’t worth it.”",
              marks: { judgement: 2 },
              reply:
                "That was the reasoning. Other countries do have zones. Britain’s now trying to get things built in the right places another way: with plans, charges and more wires. Whether that works is still being argued about.",
            },
            {
              text: "“Yes. No other country has different power prices in different places, so there was never a good reason to look at it here.”",
              marks: { judgement: 0 },
              reply:
                "Norway, Sweden, Italy and Denmark all do, and much of America goes further. It’s an ordinary idea that Britain decided against.",
            },
            {
              text: "“Yes. It would only have moved money around, from people in the south to people in the north, and saved nothing at all.”",
              marks: { judgement: 0 },
              reply:
                "Some of it would have moved money around. But fewer plants would have been paid to stop and start, and that’s a real saving. The worry was what it might cost to get there.",
            },
          ],
          sources: [REVIEW, PLAN],
        },
        {
          id: "w4-peak",
          kind: "sum",
          title: "How bad could it get?",
          from: "isla",
          body: [
            `The Government thinks full wires could cost as much as **£${AHEAD.peak} billion** a year around 2030, before the new cables bring it down. Say Britain uses **${USED} million MWh** a year. If everyone shared it equally, how much is that on each **MWh**?`,
          ],
          answer: spread,
          unit: "£/MWh",
          dp: 0,
          help: [],
          hint: "£7 billion is £7,000 million, so the millions cancel out.",
          steps: [`£${num(AHEAD.peak * 1000)}m ÷ ${USED}m MWh = ${price(spread)}`],
          so: `That’s ${num(spread / 10, 1)}p on every kWh, next to the ${CAP.unit}p a home pays now. The grid’s operator thinks finishing three cables a year early could save about **£${AHEAD.saved} billion** in 2030.`,
          sources: [PLAN],
        },
        {
          id: "w4-panel",
          kind: "note",
          title: "Ruth’s on a panel tonight",
          from: "ruth",
          body: [
            "“An hour on stage, and somebody’s going to ask me why power’s so expensive. Give me **three things** I can say that are true, that people will follow, and that I won’t have to take back.”",
          ],
          to: "Ruth",
          slots: [
            {
              ask: "Why’s it so expensive?",
              options: [
                {
                  text: "Mostly gas. Energy is over half of a home’s bill, and gas still sets the price of power a lot of the time.",
                  marks: { judgement: 2 },
                  reply:
                    "True, short, and she can back it up. “A lot of the time” is as far as the evidence goes.",
                },
                {
                  text: "Green levies. Take those off the bill and most of the problem would go away.",
                  marks: { judgement: 0 },
                  reply:
                    "They’re about £4 in every £100, and they were cut by more than half in April 2026.",
                },
                {
                  text: "Suppliers’ profits. They’ve been cashing in ever since prices first went up.",
                  marks: { judgement: 0 },
                  reply:
                    "About £2.50 in every £100, and it’s capped. She owns a power company, so she’d better have this one right.",
                },
              ],
            },
            {
              ask: "Why does good wind go to waste?",
              options: [
                {
                  text: "Because we built turbines faster than wires. Most of the cost is gas power on the other side.",
                  marks: { judgement: 1, people: 1 },
                  reply:
                    "It says what happens, and doesn’t dodge the money. Someone will ask when the wires are coming. That’s a better question.",
                },
                {
                  text: "Because of the thermal constraint on the B6 boundary, and the bids we submit under it.",
                  marks: { judgement: 1, people: 0 },
                  reply: "All true. The room’s gone quiet, and not in a good way.",
                },
                {
                  text: "It doesn’t, really. It’s a story that gets put about by people who don’t like wind.",
                  marks: { judgement: 0, people: 0 },
                  reply:
                    "It does. By the morning someone will have posted the clip next to the figures.",
                },
              ],
            },
            {
              ask: "So what should change?",
              options: [
                {
                  text: "There’s no single fix. More wires, more storage and more use near the wind would get more of it to people.",
                  marks: { judgement: 2, people: 1 },
                  reply:
                    "Nobody will put it on a T-shirt. But it’s honest, and she can say it again in five years. None of them is quick or free, if anyone asks.",
                },
                {
                  text: "Give each region its own price. It could be running by next winter, and it’d fix the wires overnight.",
                  marks: { judgement: 0, people: 1 },
                  reply:
                    "The Government reckoned seven years, then decided against it. A price doesn’t build a cable, either.",
                },
                {
                  text: "Stop building wind farms until the wires have caught up, however long that takes.",
                  marks: { judgement: 0, people: 0 },
                  reply:
                    "It’d mean burning more gas while we wait, and gas is the biggest part of the bill she’s just explained.",
                },
              ],
            },
          ],
        },
      ],
      learned: [
        "Every fix has a good case and a real cost, so ask what each one is worst at.",
        "Britain has kept one national price, and is trying to steer what gets built where instead.",
        "The cost of full wires is expected to go up before it comes down.",
      ],
    },
  ],
  verdicts: [
    "You could take my place at parties",
    "You’d hold your own at a dinner table",
    "Have another look before you post about it",
  ],
};
