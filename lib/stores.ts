import { readKnown, type Known } from "@/lib/drills";
import { readGame, type Game } from "@/lib/floor";
import { NEW_RUN, readRun, type Run } from "@/lib/practice";
import { readKelpie, type Kelpie } from "@/lib/kelpie/company";
import type { Store } from "@/lib/store";

export const RUN: Store<Run> = { key: "spark-spread.practice", read: readRun, initial: NEW_RUN };
export const KNOWN: Store<Known> = { key: "spark-spread.known", read: readKnown, initial: {} };
/** The game on the trading page, and the one being played as part of the practice steps */
export const GAME: Store<Game | null> = { key: "spark-spread.floor", read: readGame, initial: null };
export const LIVE: Store<Game | null> = { key: "spark-spread.live", read: readGame, initial: null };

/** The company being run, how it stood at the start of the month, and the most one's ever been worth, in £m */
export const KELPIE: Store<Kelpie | null> = { key: "spark-spread.kelpie", read: readKelpie, initial: null };
export const KEPT: Store<Kelpie | null> = { key: "spark-spread.kept", read: readKelpie, initial: null };
export const BEST: Store<number> = { key: "spark-spread.best", read: (v) => (typeof v === "number" ? v : null), initial: 0 };
