import { value, type Kingsley } from "@/lib/kingsley/company";
import { isStart, type StartKey } from "@/lib/kingsley/starts";
import { hash } from "@/lib/random";
import { SITE } from "@/lib/site";

/*
 * The same seed gives everybody the same weather, prices and rival, so a link
 * with a seed in it is a fair contest. There's no server to keep scores: the
 * one to beat travels in the link.
 */
const SEEDS = 1_000_000_007;
export type Challenge = { seed: number; start: StartKey; beat?: number };

export const anySeed = () => Date.now() % SEEDS;

/** This week's weather, from Monday to Sunday, for everyone who starts a company without being sent one. */
export function weekSeed(now = Date.now()) {
  const days = Math.floor(now / 86_400_000);
  // 1 January 1970 was a Thursday
  return hash(`week:${Math.floor((days + 3) / 7)}`) % SEEDS;
}

const MOST = 9999;

/** Reads a link. Anything that isn't one of ours is left alone. */
export function readChallenge(search: string): Challenge | null {
  const q = new URLSearchParams(search);
  const start = q.get("start") ?? "wind";
  const code = q.get("year") ?? "";
  const seed = /^[0-9a-z]{1,6}$/i.test(code) ? Number.parseInt(code, 36) : null;
  if (!isStart(start) || (seed === null && !q.has("start")) || (seed !== null && seed >= SEEDS)) {
    return null;
  }
  const beat = /^\d{1,4}$/.test(q.get("beat") ?? "")
    ? Math.min(MOST, Number(q.get("beat")))
    : undefined;
  return { seed: seed ?? weekSeed(), start, beat: seed === null ? undefined : beat };
}

/** The link to send someone, so they get the same year. */
export function linkTo(s: Kingsley) {
  const q = new URLSearchParams({ year: s.seed.toString(36) });
  if (s.start && s.start !== "wind") q.set("start", s.start);
  if (s.over === "done") q.set("beat", String(Math.round(value(s))));
  return `${SITE}/play?${q}`;
}

/** One that was put by, for when the play screen opens. */
export function keptChallenge(v: unknown): Challenge | null {
  const { seed, start, beat } = (v ?? {}) as Partial<Challenge>;
  return Number.isInteger(seed) && isStart(start)
    ? { seed: seed!, start, beat: Number.isFinite(beat) ? beat : undefined }
    : null;
}
