import type { Plant, Step } from "@/lib/tasks";
import {
  CPS,
  EFFICIENCY,
  MWH_PER_THERM,
  POWER_CO2,
  carbonLeg,
  cleanSpark,
  gasLeg,
  gasMwh,
  num,
  price,
} from "@/lib/units";

/* Where prices stand in November, a couple of months before the risk step's cold snap */
const GAS = 130;
const UKA = 62;
const POWER = 126;
const fuel = gasLeg(GAS);
const carbon = carbonLeg(UKA);
const spark = cleanSpark(POWER, GAS, UKA);
const newer = Math.round(fuel + carbon);

/** GB's plants from cheapest to dearest, with rounded sizes. Only the wind changes from hour to hour. */
export const fleet = (wind: number): Plant[] => [
  { name: "Wind", gw: wind, cost: 0 },
  { name: "Nuclear", gw: 4, cost: 10 },
  { name: "Imports", gw: 5, cost: 85 },
  { name: "Newer gas", gw: 16, cost: newer },
  { name: "Older gas", gw: 7, cost: 164 },
  { name: "Peakers", gw: 3, cost: 230 },
];

/* Storing summer gas for the winter */
const SUMMER = 100;
const WINTER = 128;
const STORE = 9;
const THERMS = 5e6;

export const MARKET: Step = {
  key: "market",
  title: "The market",
  tag: "What’s bought and sold, and why the price moves",
  weather: "calm",
  boss: "isla",
  days: [
    {
      id: "m1",
      date: "Monday 2 November",
      title: "Who sets the price?",
      weather: "calm",
      aim: "How a windy day and a still one give two very different prices.",
      tasks: [
        {
          id: "m1-hello",
          kind: "scene",
          title: "Six seats",
          from: "isla",
          people: ["isla", "mark", "kris", "priya", "morag", "ruth"],
          body: [
            "Welcome to **Kingsley Power**. We make power from wind, water and gas, and sell it to homes and businesses. In between, a surprising number of people try not to lose money on it.",
            "You’re going to sit with each of us in turn. You’ll follow the power from here to the gas plant, the trading desk, the back office and the risk team, and end up in the boardroom. What you decide in one seat has a way of turning up in another.",
            "Tap any underlined word to see what it means, like [[baseload]]. There’s a sheet of conversions at the top of the page.",
          ],
        },
        {
          id: "m1-windy",
          kind: "stack",
          title: "A breezy Monday, 11:00",
          from: "isla",
          body: [
            "Britain needs **33 GW** right now. The grid takes the cheapest power first and works its way up until there’s enough. That’s the [[meritorder|merit order]].",
            "**The last plant needed sets the price for everyone.** Which one is it?",
          ],
          plants: fleet(14),
          demand: 33,
          so: `Wind, nuclear and imports come to 23 GW, so 10 GW has to come from gas. The price is about **£${newer}** a MWh, which is what a newer gas plant pays for its fuel and carbon. The wind farms get £${newer} too, though their wind cost nothing.`,
        },
        {
          id: "m1-still",
          kind: "stack",
          title: "A still Monday, 18:00",
          from: "isla",
          body: [
            "The wind’s dropped to 3 GW and everyone’s home with the kettle on. Demand’s **34 GW**. Which plant sets the price now?",
          ],
          plants: fleet(3),
          demand: 34,
          so: "Every newer gas plant is flat out and it isn’t enough, so an older one has to start. It burns more gas for each MWh, and it won’t run for less than **£164**. Demand hardly changed. The wind did, and you can see how much it had been saving everyone.",
        },
        {
          id: "m1-cousin",
          kind: "choice",
          title: "A text from your cousin",
          body: [
            "“Now you’re in energy: wind’s free, and we’ve got thousands of turbines. So why does my bill go up when GAS goes up? Is it a con?”",
          ],
          options: [
            {
              text: "“There’s one price each hour, and it’s set by the last plant needed. That’s usually gas. So when gas goes up, all of it does.”",
              marks: { judgement: 2, people: 2 },
              reply:
                "Two sentences, no jargon, and right. If you can explain [[marginal|marginal pricing]] to a cousin you can explain it to a board.",
            },
            {
              text: "“Wind isn’t really free. The turbines cost a fortune to build, so wind farms put their prices up whenever gas goes up.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "They do cost a lot to put up, but that isn’t why. A wind farm doesn’t choose its price. It’s paid whatever the last plant needed is paid.",
            },
            {
              text: "“It’s the merit order. The clearing price is determined by the short-run marginal cost of the last unit dispatched.”",
              marks: { judgement: 2, people: 0 },
              reply:
                "Every word’s true. Your cousin has sent back a thumbs-up, which means they stopped reading.",
            },
          ],
        },
        {
          id: "m1-fuel",
          kind: "sum",
          title: "What the gas costs",
          from: "isla",
          body: [
            `Gas is **${GAS}p a [[therm]]**, which is ${price(gasMwh(GAS))} for a MWh of gas. But a plant only turns **${num(EFFICIENCY * 100, 2)}%** of that into power. What does the gas cost for one MWh of **power**?`,
          ],
          answer: fuel,
          unit: "£/MWh",
          dp: 2,
          hint: "It needs to burn more than one MWh of gas to make one of power, so the answer’s bigger. Divide by the efficiency.",
          help: ["pounds", "therm", "plant"],
          steps: [
            `${GAS}p ÷ 100 ÷ ${MWH_PER_THERM} = ${price(gasMwh(GAS))} for a MWh of gas`,
            `${price(gasMwh(GAS))} ÷ ${EFFICIENCY} = ${price(fuel)} for a MWh of power`,
          ],
          so: "About twice the price of the gas itself, because about half the heat goes up the chimney. That one division is behind most of what happens on a power desk.",
        },
      ],
      learned: [
        "The last plant needed sets the price for all of them.",
        "In Britain that’s usually a gas plant, so power follows gas.",
        "When the wind drops, dearer plants have to run and the price jumps.",
      ],
    },
    {
      id: "m2",
      date: "Tuesday 3 November",
      title: "Three prices and a gap",
      weather: "windy",
      aim: "Gas, carbon and power, and buying today for next winter.",
      tasks: [
        {
          id: "m2-carbon",
          kind: "sum",
          title: "And the carbon",
          from: "isla",
          body: [
            `Burn gas and you pay for the carbon too: **£${UKA}** a tonne for an [[uka|allowance]] and **£${CPS}** in [[cps|tax]]. Making a MWh of power lets out **${POWER_CO2.toFixed(4)} tonnes**. What does the carbon cost for each MWh of power?`,
          ],
          answer: carbon,
          unit: "£/MWh",
          dp: 2,
          hint: "Add the allowance and the tax, then multiply by the tonnes.",
          help: ["tax", "carbon"],
          steps: [
            `£${UKA} + £${CPS} = £${UKA + CPS} a tonne`,
            `£${UKA + CPS} × ${POWER_CO2.toFixed(4)} = ${price(carbon)}`,
          ],
          so: "About a third of what the gas costs. When governments talk about carbon, power prices listen.",
        },
        {
          id: "m2-spark",
          kind: "sum",
          title: "The spark spread",
          from: "isla",
          body: [
            `Power for next month is **£${POWER}**. The gas for it costs **${price(fuel)}** and the carbon **${price(carbon)}**. What’s left for the plant?`,
          ],
          answer: spark,
          unit: "£/MWh",
          dp: 2,
          hint: "Power, less gas, less carbon.",
          help: [],
          steps: [`£${POWER} − ${price(fuel)} − ${price(carbon)} = ${price(spark)}`],
          so: "That’s the [[cleanspark|clean spark spread]], and it’s what a gas plant lives on. It’s a small gap between big numbers, so a small move in any of the three can double it or wipe it out.",
        },
        {
          id: "m2-ahead",
          kind: "scene",
          title: "Buying next winter today",
          from: "isla",
          body: [
            "You can’t keep power in a cupboard. So people buy and sell it before it’s made: for tomorrow in the [[dayahead|day-ahead]] auction, or for next month or a whole [[season]], up to three years out. All those prices in a row are the [[curve|forward curve]].",
            "Why bother? A factory wants to know next year’s bill. A wind farm’s bank wants to know next year’s income. Each can fix a price today, and both sleep better.",
            "The curve isn’t a forecast. It’s the price at which people will deal today, for later.",
          ],
        },
        {
          id: "m2-cavern",
          kind: "choice",
          title: "An empty cavern",
          from: "isla",
          body: [
            `“Quiz question. A firm owns a big empty [[gasstorage|gas store]]. Gas for next summer costs **${SUMMER}p** and gas for the winter after costs **${WINTER}p**, both today. Storing it costs **${STORE}p** a therm. What does it do?”`,
          ],
          options: [
            {
              text: "“Buys the summer and sells the winter, both today. It’s locked in the gap, whatever gas does after that.”",
              marks: { judgement: 2 },
              reply:
                "That’s it. It doesn’t need an opinion on prices, only a hole in the ground. Traders call it a spread, and it’s the safest kind of trade there is.",
            },
            {
              text: "“Buys the summer gas now, fills the store, then waits for a cold spell to sell it at the best price of the winter.”",
              marks: { judgement: 1 },
              reply:
                "It might make more, or the winter might be mild and it’d lose. That’s storage plus a bet. The first answer is the same store without the bet.",
            },
            {
              text: "“Nothing yet. Prices could go either way between now and then, so it’s better to wait and see how the market moves.”",
              marks: { judgement: 0 },
              reply: `The gap’s on the screen today. By the summer someone else will have taken it.`,
            },
          ],
        },
        {
          id: "m2-store",
          kind: "sum",
          title: "What’s the cavern worth?",
          from: "isla",
          body: [
            `Buy at **${SUMMER}p**, sell at **${WINTER}p**, pay **${STORE}p** to store it. For **5 million therms**, what’s the profit in £ thousands?`,
          ],
          answer: ((WINTER - SUMMER - STORE) / 100) * (THERMS / 1000),
          unit: "£k",
          dp: 0,
          hint: "Work out the pence left on each therm first. Then turn pence into pounds.",
          help: ["millions", "pounds", "thousand"],
          steps: [
            `${WINTER} − ${SUMMER} − ${STORE} = ${WINTER - SUMMER - STORE}p a therm`,
            `${WINTER - SUMMER - STORE}p × 5,000,000 ÷ 100 = £${num(((WINTER - SUMMER - STORE) / 100) * THERMS)}, or £${num(((WINTER - SUMMER - STORE) / 100) * (THERMS / 1000))}k`,
          ],
          so: "If the gap gets much wider than the cost of storing, firms like this pile in until it closes. That’s a good part of why curves have the shape they do.",
        },
      ],
      learned: [
        "A gas plant earns the gap between power and its gas and carbon.",
        "A forward price is what people will deal at today. It isn’t a forecast.",
        "Locking in a gap is a different thing from betting on a price.",
      ],
    },
    {
      id: "m3",
      date: "Wednesday 4 November",
      title: "What moved it?",
      weather: "still",
      aim: "Reading the news the way a trading floor does.",
      tasks: [
        {
          id: "m3-news",
          kind: "sort",
          title: "Six headlines before eight",
          from: "isla",
          body: [
            "This is my first half-hour every day. For each one: what does it do to the British power price for the next few weeks?",
          ],
          buckets: ["Up", "Down", "Hardly moves"],
          items: [
            {
              id: "norway",
              text: "A big Norwegian gas field shuts for two weeks for repairs",
              answer: "Up",
              why: "Less gas, dearer gas, and gas sets the power price.",
            },
            {
              id: "mild",
              text: "Met Office: a mild, windy fortnight on the way",
              answer: "Down",
              why: "Less heating and more wind. Both push gas plants out of the stack.",
            },
            {
              id: "asia",
              text: "Cold in Japan: three LNG ships turn round and head for Asia",
              answer: "Up",
              why: "[[lng|LNG]] goes to whoever pays most. We’ve just been outbid.",
            },
            {
              id: "france",
              text: "Four French reactors come back a month early",
              answer: "Down",
              why: "More cheap power to import down the cables, so fewer gas plants are needed.",
            },
            {
              id: "allowances",
              text: "Ministers will auction more carbon allowances than planned",
              answer: "Down",
              why: "Cheaper allowances make it cheaper to burn gas.",
            },
            {
              id: "stadium",
              text: "Leeds gets the go-ahead for a new stadium",
              answer: "Hardly moves",
              why: "A few MW, years away. Most news is this.",
            },
          ],
          so: "Nearly all of it comes down to one question: does it change which plant runs last, or what that plant pays?",
        },
        {
          id: "m3-sunday",
          kind: "stack",
          title: "Sunday, 04:00",
          from: "isla",
          body: [
            "Here’s one from last weekend. A gale, and everyone’s asleep. Demand’s **20 GW** and there are **19 GW** of wind. Nuclear can’t be turned down quickly, so it stays on whatever the price. Who sets it?",
          ],
          plants: [
            { name: "Nuclear", gw: 4, cost: 0 },
            { name: "Wind", gw: 19, cost: 0 },
            ...fleet(0).slice(2),
          ],
          demand: 20,
          so: "Wind does, at about **nothing**. No gas plant runs at all. There’s even 3 GW of wind too many, so somebody has to stop.",
        },
        {
          id: "m3-below",
          kind: "choice",
          title: "Below zero",
          from: "isla",
          body: [
            "“By five it was **−£18**. Plants were paying people to take their power away. Who’d do that?”",
          ],
          options: [
            {
              text: "“Anyone who’d lose more by stopping. A reactor that takes days to restart, or a wind farm that’s paid a subsidy on every MWh.”",
              marks: { judgement: 2 },
              reply:
                "Exactly. A [[negativeprice|negative price]] looks mad until you ask what it costs to switch off. Then it’s ordinary.",
            },
            {
              text: "“Nobody would do it on purpose. It’ll be a fault in the auction, and those trades will be cancelled in the morning.”",
              marks: { judgement: 0 },
              reply:
                "It’s quite real, and it happens on a good many windy nights. Nobody cancels it.",
            },
            {
              text: "“The gas plants. They’ve bought their gas already, so they may as well burn it as send it back.”",
              marks: { judgement: 0 },
              reply:
                "They’d sell the gas and buy the power for less than nothing. Gas plants are the first to stop, and glad to.",
            },
          ],
        },
        {
          id: "m3-note",
          kind: "note",
          title: "The eight o’clock note",
          from: "isla",
          to: "The trading desk",
          body: [
            "Your turn. Power for next month is up **£6** since last night and gas is up **7p**, because of that Norwegian field. It’s back on the 18th, if they’re on time. Two lines for the desk.",
          ],
          slots: [
            {
              ask: "What happened",
              options: [
                {
                  text: "Next month’s power is up £6, with gas up 7p. A Norwegian field is shut until the 18th.",
                  marks: { judgement: 2, people: 1 },
                  reply: "How much, and why. They’ve got it before the coffee’s poured.",
                },
                {
                  text: "Prices were stronger across the board this morning, on the back of continued supply concerns.",
                  marks: { judgement: 0, people: 0 },
                  reply: "How much stronger? Whose supply? You could send this one every day.",
                },
                {
                  text: "It was a busy night for the gas market, with news from Norway that will interest everybody on the desk.",
                  marks: { judgement: 0, people: 1 },
                  reply: "Friendly, and they still have to look it up.",
                },
              ],
            },
            {
              ask: "What to watch",
              options: [
                {
                  text: "Watch for word on the 18th. If it slips, February has the furthest to go.",
                  marks: { judgement: 2 },
                  reply:
                    "It says what matters next, and what it would touch. The desk can make up its own mind from there.",
                },
                {
                  text: "Prices will keep going up from here, so we should be buying as much as we can today.",
                  marks: { judgement: 0 },
                  reply:
                    "If you knew that, you wouldn’t be writing notes. Say what could happen, and what it’d hit.",
                },
                {
                  text: "There are risks on both sides, and the market could go either way from here in the coming days.",
                  marks: { judgement: 0 },
                  reply: "It always could.",
                },
              ],
            },
          ],
        },
      ],
      learned: [
        "Ask if the news changes which plant runs last, or what it pays.",
        "A price can go below zero when stopping costs more than carrying on.",
        "A good market note says how much, why, and what to watch.",
      ],
    },
  ],
  verdicts: [
    "“You read a market better than some people I’ve seen paid to.”",
    "“You’ve got the shape of it. Read the headlines for a week and it’ll stick.”",
    "“It’s a lot of new words. Do the drills, then come back and see me.”",
  ],
};
