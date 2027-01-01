import type { Moment } from "@/lib/balance";
import type { ScenarioKey } from "@/lib/floor";
import type { Help } from "@/lib/handy";
import type { Person } from "@/lib/people";
import type { Source } from "@/lib/today";

/** What the work tests: getting the figures right, making the right call, and keeping people willing to talk to you. */
export const SKILLS = {
  numbers: { name: "Numbers", what: "Sums and reconciliations" },
  judgement: { name: "Judgement", what: "Right call, right person, right time" },
  people: { name: "People", what: "Firm without making enemies" },
} as const;
export type Skill = keyof typeof SKILLS;
export const SKILL_KEYS = Object.keys(SKILLS) as Skill[];
export type Marks = Partial<Record<Skill, number>>;

/** How Kingsley's doing, once the player's in the boardroom. */
export const GAUGES = {
  cash: { name: "Cash", what: "In the bank, £m" },
  profit: { name: "Profit", what: "Forecast for the winter, £m" },
  trust: { name: "Trust", what: "Out of 100" },
} as const;
export type Gauge = keyof typeof GAUGES;
export const GAUGE_KEYS = Object.keys(GAUGES) as Gauge[];
export type Effect = Partial<Record<Gauge, number>>;

export type Option = {
  text: string;
  marks: Marks;
  /** What it does to the company */
  effect?: Effect;
  /** What happens, and why it was or wasn't the right thing to do */
  reply: string;
  /** Remembered, and brought up on a later day */
  flag?: string;
};

export type DealRow = {
  side: "Buy" | "Sell";
  size: string;
  what: string;
  price: string;
  party: string;
};
export const CAUSES = [
  "Wrong volume",
  "Wrong direction",
  "Wrong units",
  "Wrong price",
  "Wrong period",
  "Missing deal",
  "Booked twice",
] as const;
export type Cause = (typeof CAUSES)[number];
export type Deal = {
  id: string;
  system: DealRow | null;
  paper: DealRow | null;
  /** Only on a deal that doesn't agree */
  fault?: { cause: Cause; why: string };
};

export const STATUSES = ["Within", "Early warning", "Breach"] as const;
export type Status = (typeof STATUSES)[number];
export type LimitLine = {
  id: string;
  name: string;
  used: string;
  limit: string;
  share: number;
  status: Status;
  why: string;
};

/** Something that makes power: how much of it, in GW, and what it costs, in £/MWh */
export type Plant = { name: string; gw: number; cost: number };

/** Six blocks of four hours, from 23:00, and a gas plant that has to earn back what it costs to start. */
export type Schedule = { prices: number[]; cost: number; start: number; mw: number };

/** Two places and the wire between them, in GW. */
export type WireMap = { top: Place; bottom: Place; wire: number };
type Place = { name: string; makes: number; uses: number };

type Item = { id: string; text: string; answer: string; why: string };
type Field = { name: string; options: string[]; answer: string; why: string };

type Base = {
  id: string;
  title: string;
  from?: Person;
  /** Paragraphs. [[id]] links to the glossary, **bold** is bold */
  body: string[];
  /** Left out unless it holds, given what was decided earlier */
  when?: (flags: readonly string[]) => boolean;
  /** What it does to the company, whatever the player says */
  effect?: Effect;
  /** Where the real figures come from. Shown once it's answered */
  sources?: Source[];
};
export type Task = Base &
  (
    | { kind: "scene"; market?: boolean; people?: Person[]; carried?: boolean }
    | {
        kind: "sum";
        answer: number;
        unit: string;
        dp: number;
        help: Help[];
        hint: string;
        steps: string[];
        so: string;
      }
    | { kind: "recon"; deals: Deal[]; so: string }
    | { kind: "limits"; lines: LimitLine[]; so: string }
    | { kind: "choice"; options: Option[] }
    | { kind: "stack"; plants: Plant[]; demand: number; so: string }
    | { kind: "sort"; buckets: string[]; items: Item[]; so: string }
    | ({ kind: "dispatch"; so: string } & Schedule)
    | { kind: "split"; parts: { name: string; share: number; what: string }[]; so: string }
    | { kind: "balance"; moments: Moment[]; map?: WireMap; so: string }
    | { kind: "ticket"; chat: { who: string; says: string }[]; fields: Field[]; so: string }
    | { kind: "game"; scenario: ScenarioKey }
    | { kind: "note"; to: string; slots: { ask: string; options: Option[] }[] }
  );
export type TaskOf<K extends Task["kind"]> = Extract<Task, { kind: K }>;

export type Day = {
  id: string;
  /** "Monday 11 January" */
  date: string;
  title: string;
  /** What the hills look like out of the window */
  weather: Weather;
  /** What there is to learn */
  aim: string;
  tasks: Task[];
  /** Three things to take from the day */
  learned: string[];
};

/** A day that hasn't been given its place yet. */
export type DayPlan = Omit<Day, "id">;

/** One seat in the company for a few days, or a few questions worth answering. */
export type Step = {
  key: string;
  title: string;
  /** What the player does there, in a line */
  tag: string;
  weather: Weather;
  /** Who they work for, and who says how it went */
  boss: Person;
  days: Day[];
  /** Set when it answers questions, rather than following someone's days */
  asks?: boolean;
  /** What the boss says at the end: well, all right, or not */
  verdicts: [string, string, string];
};
export type Weather = "calm" | "windy" | "snow" | "still" | "dusk";
