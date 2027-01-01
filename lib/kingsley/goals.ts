import { MAX_FARMS, coming, covered, has, homesAhead, type Kingsley } from "@/lib/kingsley/company";
import type { StartKey } from "@/lib/kingsley/starts";
import { FREEZE, WINTER } from "@/lib/kingsley/year";

/** Where in the menus it's done, if it's in one of them */
type Where = "trade" | "build" | "ideas";
type Goal = { text: string; why: string; where?: Where; met: (s: Kingsley) => boolean };
/** What to aim for next. They pay in know-how, and lead a new player round the building. */
const G = {
  help: {
    text: "Tap the bubble and help Isla",
    why: "Work turns up on people’s desks. Getting it right earns know-how and trust.",
    met: (s) => Object.keys(s.answers).length > 0,
  },
  second: {
    text: "Build a second wind farm",
    why: "One farm pays the wages. Two start to make a company.",
    where: "build",
    met: (s) => s.farms >= 2,
  },
  desk: {
    text: "Set up a trading desk",
    why: "All your money depends on tomorrow’s price. A desk lets you sell next winter’s wind today.",
    where: "build",
    met: (s) => has(s, "desk"),
  },
  sell: {
    text: "Sell 20 MW of winter’s wind",
    why: "Your first hedge. You agree a price now for wind that’ll blow between October and March. If the price falls before then, you’ll be glad of it.",
    where: "trade",
    met: (s) => s.sold >= 20,
  },
  idea: {
    text: "Put an idea to work",
    why: "Know-how buys better ways of doing things. Look under Ideas.",
    where: "ideas",
    met: (s) => s.ideas.length > 0,
  },
  office: {
    text: "Hire a middle office",
    why: "Nobody’s checking the deals.",
    where: "build",
    met: (s) => has(s, "office"),
  },
  homes: {
    text: "Supply 100,000 homes",
    why: "When power’s cheap your wind earns less and the homes earn you more. When it’s dear, it’s the other way round. So they even each other out.",
    where: "build",
    met: (s) => s.homes >= 2,
  },
  risk: {
    text: "Hire a risk team",
    why: "You can’t see how much you could lose. The lenders would like someone to be looking, too.",
    where: "build",
    met: (s) => has(s, "risk"),
  },
  still: {
    text: "Get ready for a still day",
    why: "A battery saves up cheap power for when it’s dear. The gas plant runs when the wind drops. Either will do.",
    where: "build",
    met: (s) => s.battery || s.plant,
  },
  half: {
    text: "Get half the winter’s wind sold",
    why: "Sold ahead or promised to homes, it all counts. More than 100% is too much, as you’d have to buy the rest.",
    where: "trade",
    met: (s) => covered(s) >= 0.5 && covered(s) <= 1,
  },
  board: {
    text: "Open the boardroom",
    why: "You’ll want a bank on your side before the cold comes, and you can’t build your last wind farm without it.",
    where: "build",
    met: (s) => has(s, "board"),
  },
  facility: {
    text: "Agree a bank facility",
    why: "Hedges can ask for cash at the worst moment. Set this up before you need it.",
    where: "ideas",
    met: (s) => has(s, "facility") || s.loan > 0,
  },
  big: {
    text: "Save up for something big",
    why: "A share of an offshore wind farm is £30m, and a battery park’s £22m. Or keep the cash for the winter. That’s the question, really.",
    where: "build",
    met: (s) => !!s.sea || !!s.park,
  },
  ready: {
    text: "Get two things ready for a freeze",
    why: "From October you’ll be asked once a month. Rules, in the menu, says how you’d do on a still day.",
    met: (s) => (s.ready?.length ?? 0) >= 2,
  },
  end: {
    text: "Get through February",
    why: "Cash first, then trust, then profit.",
    met: (s) => s.over === "done",
  },
  cover: {
    text: "Find power for half your homes",
    why: "They’ll need it whatever it costs. Build a wind farm, or buy some of the winter ahead.",
    where: "trade",
    met: (s) => coming(s) >= homesAhead(s) / 2,
  },
  first: {
    text: "Build a wind farm",
    why: "Power you make is power you don’t have to buy.",
    where: "build",
    met: (s) => s.farms >= 1,
  },
  whole: {
    text: "Find power for all your homes",
    why: "Then it doesn’t matter to you what the price does.",
    where: "build",
    met: (s) => coming(s) >= homesAhead(s),
  },
  windy: {
    text: "Earn more from wind than gas",
    why: "In any one month. It’s the day that Kingsley stops being a gas company.",
    where: "build",
    met: (s) => s.months.some((m) => m.wind > m.plant) && s.farms >= 2,
  },
  battery: {
    text: "Build a battery",
    why: "It soaks up the wind when there’s plenty, and gives it back when there isn’t.",
    where: "build",
    met: (s) => s.battery,
  },
  all: {
    text: "Build your fourth wind farm",
    why: "There’s room for one more, and it’s a good site.",
    where: "build",
    met: (s) => s.farms >= MAX_FARMS,
  },
  spend: {
    text: "Put some of that money to work",
    why: "You could have another wind farm, a battery, a gas plant or a boardroom. You can’t have them all.",
    where: "build",
    met: (s) => s.farms > 2 || s.battery || s.plant || has(s, "board"),
  },
} satisfies Record<string, Goal>;

const GOALS: Record<StartKey, Goal[]> = {
  wind: [
    G.help,
    G.second,
    G.desk,
    G.sell,
    G.idea,
    G.office,
    G.homes,
    G.risk,
    G.still,
    G.half,
    G.board,
    G.facility,
    G.big,
    G.ready,
    G.end,
  ],
  winter: [G.help, G.spend, G.board, G.facility, G.end],
  breezy: [
    G.help,
    G.desk,
    G.sell,
    G.idea,
    G.office,
    G.homes,
    G.risk,
    G.battery,
    G.half,
    G.board,
    G.all,
    G.big,
    G.ready,
    G.end,
  ],
  green: [
    G.help,
    G.second,
    G.desk,
    G.sell,
    G.windy,
    G.idea,
    G.office,
    G.homes,
    G.risk,
    G.half,
    G.board,
    G.facility,
    G.big,
    G.ready,
    G.end,
  ],
  homes: [
    G.help,
    G.cover,
    G.first,
    G.idea,
    G.office,
    G.second,
    G.whole,
    G.risk,
    G.board,
    G.facility,
    G.big,
    G.ready,
    G.end,
  ],
};
export const goalsOf = (s: Kingsley) => GOALS[s.start ?? "wind"];
export const GOAL_KNOW = 2;

/** Ticks off every goal that's been met, in order. */
export function reach(was: Kingsley): Kingsley {
  let s = was;
  const goals = goalsOf(s);
  while (s.goal < goals.length && goals[s.goal].met(s)) {
    s = { ...s, goal: s.goal + 1, know: s.know + GOAL_KNOW };
  }
  return s;
}

/** How the season looks out of the window. */
export const seasonOf = (day: number) =>
  day >= FREEZE - 1 && day < FREEZE + 11
    ? "freeze"
    : day < 61
      ? "spring"
      : day < 153
        ? "summer"
        : day < WINTER + 45
          ? "autumn"
          : "winter";
export type Season = ReturnType<typeof seasonOf>;
