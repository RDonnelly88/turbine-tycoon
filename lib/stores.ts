import { readKnown, type Known } from "@/lib/drills";
import { readGame, type Game } from "@/lib/floor";
import { keptChallenge, type Challenge } from "@/lib/kingsley/challenge";
import { readKingsley, type Kingsley } from "@/lib/kingsley/company";
import type { StartKey } from "@/lib/kingsley/starts";
import { NEW_RUN, readRun, type Run } from "@/lib/practice";
import type { Store } from "@/lib/store";

export const RUN: Store<Run> = { key: "spark-spread.practice", read: readRun, initial: NEW_RUN };
export const KNOWN: Store<Known> = { key: "spark-spread.known", read: readKnown, initial: {} };
/** The game on the trading page, and the one being played as part of the practice steps */
export const GAME: Store<Game | null> = {
  key: "spark-spread.floor",
  read: readGame,
  initial: null,
};
export const LIVE: Store<Game | null> = { key: "spark-spread.live", read: readGame, initial: null };

/** The company being run, how it stood at the start of the month, and the most one's ever been worth from each start, in £m */
// The name of the key is from before the company was renamed, so that nobody lost their game
export const KINGSLEY: Store<Kingsley | null> = {
  key: "spark-spread.kelpie",
  read: readKingsley,
  initial: null,
};
export const KEPT: Store<Kingsley | null> = {
  key: "spark-spread.kept",
  read: readKingsley,
  initial: null,
};
// It was a single number when there was only one way to begin
export const BEST: Store<Partial<Record<StartKey, number>>> = {
  key: "spark-spread.best",
  read: (v) => (typeof v === "number" ? { wind: v } : typeof v === "object" ? v : null),
  initial: {},
};
/** A year they've been sent or have asked for, until they say yes or no to it */
export const SENT: Store<Challenge | null> = {
  key: "spark-spread.sent",
  read: keptChallenge,
  initial: null,
};
/** Whether the player wants noises */
export const SOUND: Store<boolean> = {
  key: "spark-spread.sound",
  read: (v) => v === true,
  initial: false,
};
