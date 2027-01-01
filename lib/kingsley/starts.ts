import type { Kingsley } from "@/lib/kingsley/company";

/* The companies a player can be handed. Everything after the first day is up to them. */

type Start = {
  name: string;
  /** What it's like, for someone choosing */
  text: string;
  /** The first line of news, and what Ruth says on the way in */
  news: string;
  hello: string[];
  /** The three things to know, in place of the usual ones */
  points?: [string, string][];
  /** The first day: 0 is 1 April */
  day: number;
  /** What Kingsley has to be worth at the end for the best ending, in £m */
  best: number;
  /** And for the one above that, which hardly anybody gets */
  legend: number;
  /** How much the other company grows by before the end, in £m, at the least and the most */
  rival: [number, number];
  set: Partial<Kingsley>;
};

const JANUARY = 275;

export const STARTS = {
  wind: {
    name: "One wind farm",
    text: "One farm, £20m and a year to build a company. Start here if you’re new.",
    news: "Your first day at Kingsley Power. One wind farm, one analyst and £20m.",
    hello: [
      "“I’ve got one wind farm, one very good analyst and £20m. I’d like you to turn it into a proper power company.”",
      "“You’ve got until the end of February. The last few winters have been easy. I don’t think this one will be.”",
    ],
    day: 0,
    best: 150,
    legend: 200,
    rival: [72, 122],
    set: {},
  },
  winter: {
    name: "Just the winter",
    text: "About five minutes. It’s New Year’s Day, you’ve promised more than you can make, and there’s £26m to fix it before the cold.",
    news: "New Year’s Day at Kingsley Power. Two wind farms, 150,000 homes and £26m.",
    hello: [
      "“Happy New Year! You’ve got two wind farms, 150,000 homes and a good team. You’ve also got £26m, and about a month to decide what to do with it.”",
      "“Whoever had your desk before you sold a lot of this winter ahead. If the wind drops, we’ll be buying it back at any price. The forecasters don’t like the look of February.”",
    ],
    points: [
      ["You make power and sell it.", "Your homes pay a fixed price, and use more when it’s cold."],
      [
        "You’ve promised too much for a still day.",
        "Buy some back in Trade, or build something that’ll help: a wind farm, a battery or a gas plant.",
      ],
      ["Keep some cash back.", "Whatever’s coming, it’ll cost money before it makes any."],
    ],
    day: JANUARY,
    best: 97,
    legend: 107,
    rival: [15, 25],
    set: {
      cash: 26,
      farms: 2,
      homes: 3,
      seats: ["desk", "office", "risk"],
      ideas: ["bands"],
      sold: 80,
      know: 9,
      trust: 62,
    },
  },
  breezy: {
    name: "All wind",
    text: "Three wind farms and the £30m loan that built them. Plenty of power, and a bank to pay back.",
    news: "Your first day at Kingsley Power. Three wind farms, and a bank that’s keen to hear how they’re doing.",
    hello: [
      "“Three wind farms! I know. I got carried away, and then I got a loan. We owe the bank £30m.”",
      "“They’ll make plenty of power. What they’ll earn for it is up to the price, until you do something about that.”",
    ],
    points: [
      [
        "You make a lot of power.",
        "It’s sold at each day’s price, by itself, and some days that’s not much.",
      ],
      ["The bank won’t lend you any more.", "So if cash runs short, nobody’s coming."],
      [
        "Sell some of the winter ahead.",
        "With this much wind, a fall in the price hurts more than anything.",
      ],
    ],
    day: 0,
    best: 175,
    legend: 225,
    rival: [92, 144],
    set: { cash: 22, farms: 3, loan: 30, trust: 52 },
  },
  green: {
    name: "Going green",
    text: "An old gas company with its first wind farm, not much cash and fewer friends. Turn it round.",
    news: "Your first day at Kingsley Power. One old gas plant, and one new wind farm.",
    hello: [
      "“We’ve burned gas at Firehill for thirty years. Last month we switched on our first wind farm, and I stood on the hill and grinned like an idiot.”",
      "“I want more of those. We haven’t much money, and people don’t believe us yet. Show them.”",
    ],
    points: [
      [
        "The gas plant pays the bills for now.",
        "It runs when power’s worth more than its gas and carbon.",
      ],
      [
        "Build wind as soon as you can afford it.",
        "The aim’s to earn more from the wind than from the gas.",
      ],
      ["People need convincing.", "Get your jobs right and they’ll start to trust you."],
    ],
    day: 0,
    best: 150,
    legend: 185,
    rival: [80, 120],
    set: { cash: 13, plant: true, trust: 40 },
  },
  homes: {
    name: "Homes, and no power",
    text: "150,000 homes to supply, and not a single turbine. Not one for your first go.",
    news: "Your first day at Kingsley Power. There are 150,000 homes to supply, and nothing to supply them with.",
    hello: [
      "“We’ve got 150,000 homes on a fixed price, and we buy every bit of their power on the day. It’s been fine. The last few winters were easy.”",
      "“If this one isn’t, we’re in trouble. I’d like some wind farms, please.”",
    ],
    points: [
      ["You’re short.", "You’ve promised power you haven’t got. If the price goes up, you lose."],
      [
        "You can buy the winter ahead.",
        "Your traders are here already. Tap Trade, and buy some at today’s price.",
      ],
      ["Or make your own.", "Every wind farm you build is power you don’t have to buy."],
    ],
    day: 0,
    best: 150,
    legend: 195,
    rival: [70, 120],
    set: { cash: 22, farms: 0, homes: 3, seats: ["desk"], trust: 55 },
  },
} as const satisfies Record<string, Start>;
export type StartKey = keyof typeof STARTS;
export const START_KEYS = Object.keys(STARTS) as StartKey[];
export const isStart = (key: unknown): key is StartKey =>
  typeof key === "string" && Object.hasOwn(STARTS, key);
/** Which one a company began as. Ones from before there was a choice all began with a wind farm. */
export const startOf = (s: Pick<Kingsley, "start">): Start => STARTS[s.start ?? "wind"];
