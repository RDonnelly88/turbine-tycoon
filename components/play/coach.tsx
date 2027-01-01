"use client";

import { Rich } from "@/components/rich";
import { Go } from "@/components/ui";
import type { Kingsley } from "@/lib/kingsley/company";
import { LESSONS } from "@/lib/kingsley/lesson";

/** What to do on a sheet the tutorial's sent someone to. */
export const Tip = ({ children }: { children: string }) => (
  <p
    aria-live="polite"
    className="mb-4 rounded-xl border-2 border-sun bg-fair-soft px-4 py-3 font-semibold"
  >
    <Rich>{children}</Rich>
  </p>
);

/** One step of the tutorial, over the game itself. */
export function Coach({
  s,
  at,
  onNext,
  onSkip,
}: {
  s: Kingsley;
  at: number;
  onNext: () => void;
  onSkip: () => void;
}) {
  const { title, text, task } = LESSONS[at];
  const last = at === LESSONS.length - 1;
  return (
    <section
      aria-label="Tutorial"
      aria-live="polite"
      className="mb-2 rounded-2xl border-2 border-sun bg-card px-4 pt-3 pb-3.5 text-text shadow-[0_3px_0_rgb(4_28_32/0.35)]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="display text-xl">{title}</h2>
        <span className="text-[13px] whitespace-nowrap text-muted tabular-nums">
          {at + 1} of {LESSONS.length}
        </span>
      </div>
      <p className="mt-1">
        <Rich>{text(s)}</Rich>
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        {!last && (
          <button
            type="button"
            onClick={onSkip}
            className="min-h-11 font-semibold underline underline-offset-3"
          >
            Skip the tutorial
          </button>
        )}
        {!task && (
          <Go className="ml-auto" onClick={onNext}>
            {last ? "Start the clock" : "Next"}
          </Go>
        )}
      </div>
    </section>
  );
}
