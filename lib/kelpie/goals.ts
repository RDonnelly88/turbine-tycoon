import { covered, has, type Kelpie } from "@/lib/kelpie/company";
import { FREEZE, WINTER } from "@/lib/kelpie/year";

/** Where in the menus it's done, if it's in one of them */
type Where = "trade" | "build" | "ideas";
type Goal = { text: string; why: string; where?: Where; met: (s: Kelpie) => boolean };
/** What to aim for next. They pay in know-how, and lead a new player round the building. */
export const GOALS: Goal[] = [
  { text: "Tap the bubble and help Isla", why: "Work turns up on people’s desks. Getting it right earns know-how and trust.", met: (s) => Object.keys(s.answers).length > 0 },
  { text: "Build a second wind farm", why: "One farm barely pays the wages.", where: "build", met: (s) => s.farms >= 2 },
  { text: "Set up a trading desk", why: "All your money depends on tomorrow’s price. A desk lets you sell next winter’s wind today.", where: "build", met: (s) => has(s, "desk") },
  { text: "Sell 20 MW of winter’s wind", why: "Your first hedge. You agree a price now for wind that’ll blow between October and March. If the price falls before then, you’ll be glad of it.", where: "trade", met: (s) => s.sold >= 20 },
  { text: "Put an idea to work", why: "Know-how buys better ways of doing things. Look under Ideas.", where: "ideas", met: (s) => s.ideas.length > 0 },
  { text: "Hire a middle office", why: "Nobody’s checking the deals.", where: "build", met: (s) => has(s, "office") },
  { text: "Supply 100,000 homes", why: "Homes pay a fixed price, so they cancel out some of the risk in the wind.", where: "build", met: (s) => s.homes >= 2 },
  { text: "Hire a risk team", why: "You can’t see how much you could lose.", where: "build", met: (s) => has(s, "risk") },
  { text: "Take on the gas plant", why: "It earns most when the wind drops, just when the farms earn least.", where: "build", met: (s) => s.plant },
  { text: "Get half the winter’s wind sold", why: "Sold ahead or promised to homes, it all counts. More than 100% is too much, as you’d have to buy the rest.", where: "trade", met: (s) => covered(s) >= 0.5 && covered(s) <= 1 },
  { text: "Open the boardroom", why: "You’ll want a bank on your side before the cold comes.", where: "build", met: (s) => has(s, "board") },
  { text: "Agree a bank facility", why: "Hedges can ask for cash at the worst moment. Set this up before you need it.", where: "ideas", met: (s) => has(s, "facility") || s.loan > 0 },
  { text: "Get through February", why: "Cash first, then trust, then profit.", met: (s) => s.over === "done" },
];
export const GOAL_KNOW = 2;

/** Ticks off every goal that's been met, in order. */
export function reach(was: Kelpie): Kelpie {
  let s = was;
  while (s.goal < GOALS.length && GOALS[s.goal].met(s)) s = { ...s, goal: s.goal + 1, know: s.know + GOAL_KNOW };
  return s;
}

/** How the season looks out of the window. */
export const seasonOf = (day: number) => (day >= FREEZE - 1 && day < FREEZE + 11 ? "freeze" : day < 61 ? "spring" : day < 153 ? "summer" : day < WINTER + 45 ? "autumn" : "winter");
export type Season = ReturnType<typeof seasonOf>;
