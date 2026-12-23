import { covered, has, type Kelpie } from "@/lib/kelpie/company";
import { FREEZE, WINTER } from "@/lib/kelpie/year";

type Goal = { text: string; why: string; met: (s: Kelpie) => boolean };
/** What to aim for next. They pay in know-how, and lead a new player round the building. */
export const GOALS: Goal[] = [
  { text: "Tap the bubble and help Isla", why: "Work turns up on people’s desks. Getting it right earns know-how and trust.", met: (s) => Object.keys(s.answers).length > 0 },
  { text: "Build a second wind farm", why: "One farm barely pays the wages.", met: (s) => s.farms >= 2 },
  { text: "Set up a trading desk", why: "All your money depends on tomorrow’s price. A desk lets you sell next winter today.", met: (s) => has(s, "desk") },
  { text: "Sell 20 MW of winter", why: "Your first hedge. If the price falls by October, you’ll be glad of it.", met: (s) => s.sold >= 20 },
  { text: "Put an idea to work", why: "Know-how buys better ways of doing things. Look under Ideas.", met: (s) => s.ideas.length > 0 },
  { text: "Hire a middle office", why: "Nobody’s checking the deals.", met: (s) => has(s, "office") },
  { text: "Supply 100,000 homes", why: "Homes pay a fixed price, so they cancel out some of the risk in the wind.", met: (s) => s.homes >= 2 },
  { text: "Hire a risk team", why: "You can’t see how much you could lose.", met: (s) => has(s, "risk") },
  { text: "Take on the gas plant", why: "It earns most when the wind drops, just when the farms earn least.", met: (s) => s.plant },
  { text: "Have half the winter covered", why: "Sold ahead or promised to homes. More than 100% is too much.", met: (s) => covered(s) >= 0.5 && covered(s) <= 1 },
  { text: "Open the boardroom", why: "You’ll want a bank on your side before the cold comes.", met: (s) => has(s, "board") },
  { text: "Agree a bank facility", why: "Hedges can ask for cash at the worst moment. Set this up before you need it.", met: (s) => has(s, "facility") || s.loan > 0 },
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
