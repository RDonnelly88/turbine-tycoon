import type { Schedule } from "@/lib/tasks";

/** The power market's day starts at 23:00 and is dealt in six blocks of four hours. */
export const BLOCKS = [
  "23:00–03:00",
  "03:00–07:00",
  "07:00–11:00",
  "11:00–15:00",
  "15:00–19:00",
  "19:00–23:00",
] as const;
export const BLOCK_HOURS = 4;

export const NONE = BLOCKS.map(() => false);

/** How many times the plant starts from cold. */
const starts = (on: readonly boolean[]) => on.filter((x, i) => x && !on[i - 1]).length;

/** It has to stay on for eight hours at a time, or it does itself damage. */
export const allowed = (on: readonly boolean[]) => on.every((x, i) => !x || on[i - 1] || on[i + 1]);

/** What each block makes or loses, before the cost of starting. */
export const margins = (s: Schedule) => s.prices.map((p) => (p - s.cost) * s.mw * BLOCK_HOURS);

export const profit = (s: Schedule, on: readonly boolean[]) =>
  margins(s).reduce((sum, m, i) => sum + (on[i] ? m : 0), 0) - starts(on) * s.start;

/** The most the day could make: every plan the plant can follow, tried in turn. */
export function best(s: Schedule): boolean[] {
  const plans = Array.from({ length: 2 ** BLOCKS.length }, (_, n) =>
    BLOCKS.map((__, i) => (n >> i) % 2 === 1),
  );
  return plans.filter(allowed).reduce((b, p) => (profit(s, p) > profit(s, b) ? p : b));
}
