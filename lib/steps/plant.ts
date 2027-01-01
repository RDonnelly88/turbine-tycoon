import { margins, profit } from "@/lib/dispatch";
import type { Schedule, Step } from "@/lib/tasks";
import { carbonLeg, gasLeg, money, num, price } from "@/lib/units";

const MW = 400;
const START = 40_000;
const COST = gasLeg(130) + carbonLeg(62);
const BLOCK = MW * 4;

const day = (prices: number[]): Schedule => ({ prices, cost: COST, start: START, mw: MW });
const MONDAY = day([88, 84, 138, 119, 172, 126]);
const TUESDAY = day([128, 131, 124, 71, 165, 148]);

/* Kris's call: one good block, then a poor one */
const SPIKE = [190, 110];
const spike = profit(day([0, 0, 0, 0, SPIKE[0], SPIKE[1]]), [
  false,
  false,
  false,
  false,
  true,
  true,
]);
const [, , , , spikeGood, spikeBad] = margins(day([0, 0, 0, 0, SPIKE[0], SPIKE[1]]));

/* A windy evening that wasn't */
const SOLD = 300;
const MADE = 240;
const SYSTEM = 185;

/* The evening the plant gave up for the bearing */
const EVENING = 170;
const lost = (EVENING - COST) * MW * 8;

export const PLANT: Step = {
  key: "plant",
  title: "The plant",
  tag: "When to run, when to stop, and what to do when it rattles",
  weather: "dusk",
  boss: "mark",
  days: [
    {
      id: "p1",
      date: "Monday 16 November",
      title: "Light it up?",
      weather: "calm",
      aim: "Deciding when a gas plant should run.",
      tasks: [
        {
          id: "p1-hello",
          kind: "scene",
          title: "Firehill",
          from: "mark",
          body: [
            `Mind your head. This is **Firehill**: ${MW} MW, a [[ccgt|gas turbine]] with a steam turbine on the back. It could light up a city, and most days the question is whether it should.`,
            `Three things to know. It costs **${price(COST)}** a MWh to run at today’s gas and carbon. It costs **${money(START)}** to [[startcost|start from cold]]. And once it’s on it stays on for **at least eight hours**, because heating and cooling the metal is what wears it out.`,
          ],
        },
        {
          id: "p1-start",
          kind: "sum",
          title: "Paying for the start",
          from: "mark",
          body: [
            `Say it runs for eight hours at **${MW} MW**. Starting it cost **${money(START)}**. How much does each MWh have to earn, over and above gas and carbon, just to pay for the start?`,
          ],
          answer: START / (MW * 8),
          unit: "£/MWh",
          dp: 2,
          hint: "Work out how many MWh it makes in eight hours, and share the start between them.",
          help: ["kilo"],
          steps: [
            `${MW} × 8 = ${num(MW * 8)} MWh`,
            `£${num(START)} ÷ ${num(MW * 8)} = ${price(START / (MW * 8))}`,
          ],
          so: "Run for sixteen hours and it’s half that. A plant like this hates short runs.",
        },
        {
          id: "p1-run",
          kind: "dispatch",
          title: "Tomorrow’s plan",
          from: "mark",
          body: [
            "The [[dayahead|day-ahead]] prices are in. Pick the blocks to run. It’s cold now, and each time you start it costs you again.",
          ],
          ...MONDAY,
          so: "Between 11:00 and 15:00 the price is a little under what it costs to run, and you should run anyway. Losing a couple of thousand for four hours beats paying to start again, or missing the evening.",
        },
        {
          id: "p1-spike",
          kind: "choice",
          title: "Kris wants four hours",
          from: "kris",
          body: [
            `“Afternoon! Power’s gone to **£${SPIKE[0]}** for 15:00 to 19:00. It’s only **£${SPIKE[1]}** after that. Can you fire up for the four good hours?”`,
          ],
          options: [
            {
              text: `“Not for four, but I can for eight. The second block loses a bit, and we’re still about ${money(spike)} up after the start.”`,
              marks: { judgement: 2, people: 2 },
              reply: `${money(spikeGood)} on the first block, ${money(spikeBad)} on the second, less ${money(START)} to start. You turned a no into a better yes.`,
            },
            {
              text: `“Aye, no bother. We’ll bring her up for three, take the £${SPIKE[0]} while it lasts, and have her off again by seven.”`,
              marks: { judgement: 0, people: 1 },
              reply:
                "Kris’s happy. Mark isn’t. Every short run takes hours off the turbine’s life, and the next overhaul costs millions.",
            },
            {
              text: "“Sorry, no. It has to run for eight hours at a time, and the second four would lose money.”",
              marks: { judgement: 0, people: 0 },
              reply: `Both facts are right, and the answer’s wrong. You looked at the bad block on its own. Together the two make ${money(spike)}.`,
            },
          ],
        },
      ],
      learned: [
        "A plant runs when the price beats its gas and carbon.",
        "The start has to be paid for too, so short runs rarely pay.",
        "Look at the whole run, and not each block on its own.",
      ],
    },
    {
      id: "p2",
      date: "Tuesday 17 November",
      title: "The forecast was wrong",
      weather: "windy",
      aim: "What happens when you don’t make what you’ve sold.",
      tasks: [
        {
          id: "p2-night",
          kind: "dispatch",
          title: "A tempting morning",
          from: "mark",
          body: [
            `Different shape today. The night and morning are all above the **${price(COST)}** it costs to run, then there’s a hole at midday when the wind gets up. What’s the plan?`,
          ],
          ...TUESDAY,
          so: `All three early blocks make money on every MWh, and together they still don’t cover the ${money(START)} start. It’s the commonest mistake in the control room: green numbers that add up to a loss.`,
        },
        {
          id: "p2-wind",
          kind: "scene",
          title: "The farm next door",
          from: "mark",
          body: [
            "I keep an eye on the wind farm as well. It’s easy to run, since there’s no fuel. The hard part is that you have to sell the power **before you know how much you’ll make**.",
            "The day’s cut into half-hours, called [[settlement|settlement periods]]. If you make less than you sold in any of them, you’re [[short]], and the grid buys the difference for you at the [[systemprice|system price]]. It isn’t shy about what it charges.",
          ],
        },
        {
          id: "p2-short",
          kind: "sum",
          title: "Sixty short",
          from: "mark",
          body: [
            `From 17:00 to 18:00 we’d sold **${SOLD} MWh** of wind and made **${MADE}**. The system price was **£${SYSTEM}**. What did the gap cost us, in £?`,
          ],
          answer: (SOLD - MADE) * SYSTEM,
          unit: "£",
          dp: 0,
          hint: "Only the part we didn’t make.",
          help: [],
          steps: [
            `${SOLD} − ${MADE} = ${SOLD - MADE} MWh short`,
            `${SOLD - MADE} × £${SYSTEM} = £${num((SOLD - MADE) * SYSTEM)}`,
          ],
          so: "That’s one hour. It’s called [[imbalance]], and everyone who makes or supplies power spends their day trying to keep it small.",
        },
        {
          id: "p2-ten",
          kind: "choice",
          title: "Ten in the morning",
          from: "isla",
          body: [
            "“New forecast. The wind’s dying early: you’ll be **100 MW** [[short]] from four until eight. You can buy it back now in the [[intraday]] market at **£142**. Or wait, and pay the system price, whatever that turns out to be.”",
          ],
          options: [
            {
              text: "“Buy it now. £142’s a price I know. The rest of the country’s wind is dying too, so the system price won’t be kind.”",
              marks: { judgement: 2 },
              reply:
                "It came out at £240. It might have come out at £90 and you’d still have been right. You swapped a guess for a price.",
            },
            {
              text: "“Wait. Forecasts change, and we’d look silly buying 100 MW back if the wind picks up again at lunchtime.”",
              marks: { judgement: 0 },
              reply:
                "The system price was £240. When you’re short because the wind dropped, so is everyone else. That’s when it bites.",
            },
            {
              text: "“Buy half now and see how the next forecast looks. If it’s no better by two, we’ll buy the other half.”",
              marks: { judgement: 1 },
              reply:
                "Better than waiting, and there are days it’s the right answer. But nothing suggests the forecast’s wrong, and the price tends to rise as four o’clock gets nearer.",
            },
          ],
        },
      ],
      learned: [
        "Making money on each MWh isn’t enough if it doesn’t cover the start.",
        "Make less than you sold and the grid sells you the rest, at its price.",
        "When you’re short of wind, everyone’s short of wind.",
      ],
    },
    {
      id: "p3",
      date: "Wednesday 18 November",
      title: "Something’s rattling",
      weather: "dusk",
      aim: "The most expensive evening to stop, and who hears about it first.",
      tasks: [
        {
          id: "p3-rattle",
          kind: "choice",
          title: "14:40, the control room",
          from: "mark",
          body: [
            "“See that needle? Vibration on the number two bearing. It trips the plant by itself at **11**. This morning it was 4. Now it’s **8**, and climbing.”",
            `“It’s going to be **£${EVENING}** from three until eleven. Best evening of the month. What do you want to do?”`,
          ],
          options: [
            {
              text: "“Bring it down now, while we’re choosing to. A bearing’s a few days. If that lets go at full speed, it’s months.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "Mark’s hand was already on the phone. You’ll be asked why you gave up the best evening of the month. You’ll have an answer.",
              flag: "stopped",
            },
            {
              text: "“It’s still under the trip level, and that’s what the trip’s for. Run through until eleven and look at it overnight.”",
              marks: { judgement: 0, people: 0 },
              reply:
                "It got to eleven o’clock, just. The trip is there to save lives. It isn’t there to save the turbine. Mark’s written down the time you said it.",
              flag: "nursed",
            },
            {
              text: "“Let’s ring the manufacturer for advice, and keep running as we are until they’ve come back to us.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "They rang back at half past nine, and said to stop. The needle had been at 10 for an hour.",
              flag: "nursed",
            },
          ],
        },
        {
          id: "p3-lost",
          kind: "sum",
          title: "What the evening’s worth",
          from: "mark",
          body: [
            `Either way, someone will want the number. **${MW} MW**, **eight hours**, at **£${EVENING}**. Running costs **${price(COST)}**. What’s that evening worth, in £ thousands?`,
          ],
          answer: lost / 1000,
          unit: "£k",
          dp: 0,
          hint: "The margin on each MWh, and not the whole price. We don’t burn the gas if we don’t run.",
          help: ["thousand"],
          steps: [
            `£${EVENING} − ${price(COST)} = ${price(EVENING - COST)}`,
            `${MW} × 8 = ${num(MW * 8)} MWh`,
            `${price(EVENING - COST)} × ${num(MW * 8)} = ${money(lost)}`,
          ],
          so: `It’s real money. A new shaft is about £18 million.`,
        },
        {
          id: "p3-first",
          kind: "choice",
          title: "Who hears first?",
          from: "mark",
          body: [
            "“However it’s come about, the plant’s off for a few days and the desk has already sold its power. Kris will have to buy 400 MW back, and the price will jump when people find out. Who do we tell first?”",
          ],
          options: [
            {
              text: "“Everyone at once. It goes on the public outage site, and nobody at Kingsley trades on it until it’s there.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "An unplanned 400 MW outage is [[insideinfo|inside information]]. It took four minutes to post. The price jumped before Kris could buy, and that’s how it’s meant to work.",
              flag: "published",
            },
            {
              text: "“Kris, so he can cover what he’s sold. Then post it as soon as he’s done. It’s our own plant, after all.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "It feels like common sense, and it’s against the law. Every trade has a time on it, and so does the notice. [[remit|REMIT]] was written for exactly this.",
              flag: "tipped",
            },
            {
              text: "“Nobody yet. Let’s be sure how long it’ll be off for, so that what we publish is right first time.”",
              marks: { judgement: 1, people: 0 },
              reply:
                "Careful, and too slow. Post what you know now, and correct it when you know more. Meanwhile the desk’s in the dark as well.",
            },
          ],
        },
        {
          id: "p3-who",
          kind: "sort",
          title: "Stop, or carry on?",
          from: "mark",
          body: ["Before you go. A few from the logbook. What would you do with each?"],
          buckets: ["Run", "Stay off"],
          items: [
            {
              id: "neg",
              text: "Price is £124 for eight hours. The plant’s already hot and running",
              answer: "Run",
              why: `It covers the ${price(COST)}, and there’s no start to pay for.`,
            },
            {
              id: "cold",
              text: "Price is £124 for eight hours. The plant’s cold",
              answer: "Stay off",
              why: `It makes ${money((124 - COST) * MW * 8)}, and costs ${money(START)} to start.`,
            },
            {
              id: "gas",
              text: "Power’s up £10 today. Gas is up too, by enough to cost another £14 a MWh",
              answer: "Stay off",
              why: "The price is higher and the plant’s worse off. Watch the gap, never the price.",
            },
            {
              id: "dip",
              text: "It’s hot, tonight’s good, and the next four hours are £3 a MWh under cost",
              answer: "Run",
              why: `Losing ${money(3 * BLOCK)} is cheaper than stopping and paying for another start.`,
            },
          ],
          so: "Same plant, same prices, and the answer depends on whether it’s hot. That’s why you ring the control room and don’t just read the screen.",
        },
      ],
      learned: [
        "A small stop you choose beats a big one you don’t.",
        "Publish an outage first. Trade afterwards.",
        "An outage costs the margin, and not the whole price of the power.",
      ],
    },
  ],
  verdicts: [
    "“I’d leave you the keys for a weekend. Don’t tell the last fellow.”",
    "“You’ll do. Next time, add up the whole run before you light it.”",
    "“Well, it’s still standing. Mostly. Have another go.”",
  ],
};
