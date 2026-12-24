import { blocked, has, type Kingsley } from "@/lib/kingsley/company";
import { WINTER } from "@/lib/kingsley/year";

/** The part of the screen a step of the tutorial is about. */
export type Spot = "today" | "winter" | "build" | "trade" | "goal";
type Lesson = {
  title: string;
  text: (s: Kingsley) => string;
  spot?: Spot;
  /** Shown over the page, with the winter to try out */
  demo?: boolean;
  /** Something to do, instead of a button to press: what to say once they've opened the sheet, and once it's done */
  task?: { inside: string; after: string };
  /** Left out if it's been done already, or can't be */
  skip?: (s: Kingsley) => boolean;
};

/** The way round for a new player, on the real thing with the clock stopped. */
export const LESSONS: Lesson[] = [
  {
    title: "You make power, and you sell it",
    text: () => "The wind’s turning your turbines, and the power’s sold at today’s price. “Wind earns” is what that comes to today, before wages and upkeep. It happens by itself, every day.",
    spot: "today",
    skip: (s) => s.farms === 0,
  },
  {
    title: "The winter’s sold ahead",
    text: (s) => (s.day < WINTER ? "This is the price for power next winter, October to March. People trade it months ahead, so you can sell winter’s wind before it’s blown." : "This is the price for the rest of the winter. People trade it ahead, so you can sell the wind before it’s blown."),
    spot: "winter",
  },
  { title: "Why sell it now?", text: () => "", demo: true },
  {
    title: "Hire some traders",
    text: () => "You can’t sell the winter without them. Tap **Build** and hire the trading desk.",
    spot: "build",
    task: { inside: "Hire the **trading desk**. It’s £1m.", after: "They’ve moved in. Close this, then tap **Trade**." },
    skip: (s) => has(s, "desk") || blocked(s, "desk") !== null,
  },
  {
    title: "Make your first sale",
    text: () => "Tap **Trade** and sell **20 MW** of the winter.",
    spot: "trade",
    task: { inside: "Sell **20 MW**. Watch what it does to the two numbers above the button.", after: "Sold. **No cash comes in today.** You’ve fixed the price for that part, so a change in it matters less to you now. That’s a [[hedge]]. Close this to carry on." },
    skip: (s) => s.sold !== 0 || !has(s, "desk") || s.farms === 0,
  },
  {
    title: "What to do next",
    text: () => "It’s always up here. Tap it to find out why, and where to go.",
    spot: "goal",
  },
  {
    title: "Now run the company",
    text: () => "**Bubbles** are people who need you. White ones will wait and yellow ones won’t. **Plus signs** are things you can build. Tap on **anybody** to see what they’re thinking. Whatever you do, don’t run out of cash. The line under it says where this month’s has gone. **The rules** are in the menu, at the top left.",
  },
];

/** Which step they're on, or null if they aren't being shown round. */
export function lessonAt(s: Kingsley): number | null {
  if (typeof s.lesson !== "number") return null;
  let i = s.lesson;
  while (LESSONS[i]?.skip?.(s)) i++;
  return i < LESSONS.length ? i : null;
}

/** What to say at the top of a sheet that a step has sent them to. */
export function tipFor(s: Kingsley, sheet: Spot): string | undefined {
  const at = lessonAt(s);
  if (at === null) return undefined;
  if (LESSONS[at].spot === sheet) return LESSONS[at].task?.inside;
  return LESSONS[at - 1]?.spot === sheet ? LESSONS[at - 1].task?.after : undefined;
}
