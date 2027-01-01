import { today, type Kingsley } from "@/lib/kingsley/company";
import type { Moment } from "@/lib/kingsley/crisis";
import { year, type Today } from "@/lib/kingsley/year";
import { hash, random } from "@/lib/random";
import { carbonLeg, gasLeg, money, num } from "@/lib/units";

/*
 * Calls from the grid. In the Balancing Mechanism everyone names their own price to
 * go up or down, and whoever's taken gets what they asked for. Each of these comes
 * on a day when the weather would really bring it on.
 */

/** The first day from `from` with the weather for it, or -1 if there isn't one. */
const first = (from: number, to: number, fits: (d: Today) => boolean) => (seed: number) =>
  year(seed).findIndex((d, i) => i >= from && i < to && fits(d));
/** What a job's worth, in £m */
const m = (mw: number, hours: number, price: number) => (mw * hours * price) / 1e6;
const fuel = (s: Kingsley) => Math.round(gasLeg(today(s).gas) + carbonLeg(today(s).carbon));
const running = (s: Kingsley) => s.plant && s.day >= s.plantBack;

const STOP = { mw: 100, hours: 6, fair: 15, silly: 350 };
const DOWN = { mw: 200, hours: 5 };

export const CALLS: Moment[] = [
  {
    id: "g-windy",
    day: 60,
    when: first(60, 290, (d) => d.full),
    who: "skye",
    label: "The grid’s rung",
    rush: 6,
    quiet: true,
    also: (s) => s.farms > 0,
    facts: (s) => [Math.round(today(s).power)],
    task: ([power]) => ({
      id: "g-windy",
      kind: "choice",
      title: "The grid wants us to stop",
      from: "skye",
      body: [
        `“It’s a cracking wind, and the [[constraint|wires south are full]]. The grid’s asking wind farms what they’d want to **turn down**. They’d like **${STOP.mw} MW** off us for **${STOP.hours} hours**, and they’ll take the cheapest first.”`,
        `“We sold today’s power yesterday, at **£${power}**. We keep that money whether the blades go round or not. What do we ask for, on top?”`,
      ],
      options: [
        {
          text: `“£${power} a MWh. It’s what the power’s worth, so it’s what we’d be giving up.”`,
          marks: { judgement: 1 },
          reply: `They went to the farm next door. We’d been paid for that power already, so we were asking to be paid for it twice.`,
        },
        {
          text: `“£${STOP.fair} a MWh. We’re not losing much, so it only has to cover the bother.”`,
          marks: { judgement: 2 },
          effect: { profit: m(STOP.mw, STOP.hours, STOP.fair) },
          reply: `Taken. That’s ${money(STOP.mw * STOP.hours * STOP.fair)} for an afternoon’s sheep-watching. It’s how the [[balancingmechanism|Balancing Mechanism]] works: name your price, and get it if you’re picked. A farm that loses a subsidy when it stops has to ask for more.`,
        },
        {
          text: `“£${STOP.silly} a MWh. They can’t get that power through, so they haven’t got much choice.”`,
          marks: { judgement: 0 },
          effect: { trust: -4 },
          reply:
            "They had plenty. Ofgem has a rule about charging too much when the wires are full, it reads every price, and companies have paid out millions for breaking it. They’ve written to Ruth.",
        },
      ],
    }),
  },
  {
    id: "g-still",
    day: 233,
    who: "isla",
    label: "The grid’s short",
    rush: 5,
    quiet: true,
    also: (s) => running(s) || s.battery,
    facts: (s) => {
      const gas = running(s);
      const least = gas ? fuel(s) : Math.round(today(s).power + today(s).spread / 2);
      return [gas ? 1 : 0, least, least + 80 + Math.round(random(hash(`${s.seed}:still`))() * 40)];
    },
    task: ([gas, least, next]) => {
      const { mw, hours } = gas ? { mw: 150, hours: 3 } : { mw: 100, hours: 2 };
      const under = next - 8;
      const near = least + 5;
      const over = next + 160;
      return {
        id: "g-still",
        kind: "choice",
        title: "The grid’s short tonight",
        from: "isla",
        body: [
          `“There’s hardly any wind, and the grid needs more power from five o’clock. It’s asking who can **turn up**. ${gas ? `Firehill could do another **${mw} MW** for **${hours} hours**, and the gas and carbon would cost us **£${least}** a MWh.` : `The battery could give them **${mw} MW** for **${hours} hours**. If we hang on to it instead, we’d get about **£${least}** a MWh tomorrow.`}”`,
          `“They take the cheapest first, and **each one gets what it asked for**. The next one along is an old plant that always asks for about **£${next}**. What do we say?”`,
        ],
        options: [
          {
            text: `“£${near}. It’s a bit more than it costs us, and they’re sure to say yes.”`,
            marks: { judgement: 1 },
            effect: { profit: m(mw, hours, near - least) },
            reply: `They said yes, very quickly. We made ${money(mw * hours * (near - least))}. The old plant got £${next} for the same thing, as each one’s paid what it asks for.`,
          },
          {
            text: `“£${under}. It’s just under the next one, so we’re still the cheaper of the two.”`,
            marks: { judgement: 2 },
            effect: { profit: m(mw, hours, under - least) },
            reply: `They took it. After ${gas ? "the gas and carbon" : "what we’d have got tomorrow"}, that’s **${money(mw * hours * (under - least))}** for ${num(hours)} hours’ work. A [[cfd|CfD]] round pays everyone the same, so you say what you need. Here you get what you ask for, so it pays to know who’s next to you.`,
          },
          {
            text: `“£${over}. It’s dark, it’s freezing and they’re short. They’ll pay it.”`,
            marks: { judgement: 0 },
            reply: `They didn’t have to. The old plant was £${next}, so they had that, and we sat and watched.`,
          },
        ],
      };
    },
  },
  {
    id: "g-down",
    day: 244,
    when: first(244, 290, (d) => d.wind > 0.5 && d.spark > 0 && !d.full),
    who: "mark",
    label: "Too much power",
    needs: "plant",
    rush: 5,
    quiet: true,
    also: (s) => s.plantOn && running(s),
    facts: (s) => [fuel(s)],
    task: ([cost]) => ({
      id: "g-down",
      kind: "choice",
      title: "Too much power",
      from: "mark",
      body: [
        `“It’s blowing nicely and everyone’s off to bed, so there’s more power than anyone wants. The grid would like Firehill to **turn down** by **${DOWN.mw} MW** for **${DOWN.hours} hours**.”`,
        `“We’ve sold that power, and we keep the money. We’d also save the gas and carbon, and that’s **£${cost}** a MWh. So what do we say to them?”`,
      ],
      options: [
        {
          text: "“We’d want £20 a MWh, for the trouble.”",
          marks: { judgement: 1 },
          reply:
            "They turned down a plant in Lincolnshire instead. It was paying **them**. We burned the gas, and it did us no good at all.",
        },
        {
          text: `“We’ll pay them £${cost - 12} a MWh to let us turn down.”`,
          marks: { judgement: 2 },
          effect: { profit: m(DOWN.mw, DOWN.hours, 12) },
          reply: `It sounds daft, and it’s right. We saved £${cost} of gas and carbon on each MWh and paid £${cost - 12}, so we’re ${money(DOWN.mw * DOWN.hours * 12)} up. The wind had already made the power, and nobody had to burn anything.`,
        },
        {
          text: `“We’ll pay them £${cost + 15} a MWh. I want to be certain that they pick us.”`,
          marks: { judgement: 0 },
          effect: { profit: -m(DOWN.mw, DOWN.hours, 15) },
          reply: `They picked us. We saved £${cost} on each MWh and paid £${cost + 15} for the privilege. That’s ${money(DOWN.mw * DOWN.hours * 15)} we didn’t need to spend.`,
        },
      ],
    }),
  },
];
