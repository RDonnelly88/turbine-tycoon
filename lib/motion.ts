import type { Transition } from "motion/react";

/*
 * How things move, so they all move alike. What comes, goes or changes is Motion's. What never stops, like a
 * turbine, is CSS in globals.css, which a phone can keep up without any help from the page.
 */

/** From one place to another. */
export const SLIDE = { type: "spring", stiffness: 480, damping: 34 } satisfies Transition;
/** Lands, with a bounce. */
export const POP = { type: "spring", stiffness: 420, damping: 18 } satisfies Transition;
/** Comes into view, and settles. */
export const SETTLE = { type: "spring", stiffness: 260, damping: 26 } satisfies Transition;
