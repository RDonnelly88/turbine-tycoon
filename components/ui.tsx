import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

export const MAIN = "mx-auto w-full max-w-[760px] px-4 pt-6 pb-14";
export const GO =
  "display inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-sun px-5 text-lg text-ink shadow-[0_3px_0_#b98a00] transition hover:brightness-105 active:translate-y-[2px] active:shadow-[0_1px_0_#b98a00]";

/** The thing to press. */
export function Go({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        GO,
        "disabled:translate-y-0 disabled:bg-soft disabled:text-muted disabled:shadow-none disabled:brightness-100",
        className,
      )}
    />
  );
}

/** The other thing to press. */
export function Quiet({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-edge px-4 font-semibold hover:bg-soft disabled:opacity-50 disabled:hover:bg-transparent",
        className,
      )}
    />
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl bg-card p-4 text-text sm:p-6", className)}>{children}</div>
  );
}

export const UP =
  "-ml-1 inline-flex min-h-11 items-center gap-0.5 font-semibold underline underline-offset-3";

export function PageHead({
  title,
  help,
  inLearn,
}: {
  title: string;
  help: ReactNode;
  /** It's one of the pages found through Learn */ inLearn?: boolean;
}) {
  return (
    <header className={cn("mb-5", inLearn && "-mt-3")}>
      {inLearn && (
        <Link href="/learn" className={UP}>
          <ChevronLeft className="size-5" aria-hidden />
          Learn the ropes
        </Link>
      )}
      <h1 className="display text-4xl text-balance sm:text-5xl">{title}</h1>
      <p className="mt-2 max-w-[60ch] text-[17px]">{help}</p>
    </header>
  );
}

/** One of a few, side by side. */
export function Pick<T extends string>({
  label,
  options,
  value,
  onChange,
  names,
}: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (v: T) => void;
  names?: Partial<Record<T, string>>;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={cn(
            "min-h-11 rounded-lg border px-3 text-[15px] font-semibold",
            value === o ? "border-chart bg-chart text-card" : "border-edge hover:bg-soft",
          )}
        >
          {names?.[o] ?? o}
        </button>
      ))}
    </div>
  );
}

const TONES = {
  good: "bg-good-soft text-good",
  fair: "bg-fair-soft text-fair",
  bad: "bg-bad-soft text-bad",
};
export type Tone = keyof typeof TONES;

/** What came of an answer. The word at the front says it, so the colour never has to. */
export function Verdict({
  tone,
  title,
  children,
}: {
  tone: Tone;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("rounded-xl px-4 py-3", TONES[tone])}>
      <p className="display text-lg">{title}</p>
      {children && <div className="mt-1 flex flex-col gap-2 text-text">{children}</div>}
    </div>
  );
}

export const Badge = ({ tone, children }: { tone: Tone; children: ReactNode }) => (
  <span
    className={cn("rounded-md px-2 py-0.5 text-sm font-semibold whitespace-nowrap", TONES[tone])}
  >
    {children}
  </span>
);

const NO_MARKS: number[] = [];

/** How full something is, with marks on the way. */
export function Bar({
  share,
  tone,
  marks = NO_MARKS,
  label,
}: {
  share: number;
  tone: Tone;
  marks?: number[];
  label: string;
}) {
  const fill = { good: "bg-good", fair: "bg-fair", bad: "bg-bad" }[tone];
  return (
    <div role="img" aria-label={label} className="relative h-3 rounded-full bg-soft">
      <div
        className={cn("h-full rounded-full", fill)}
        style={{ width: `${Math.min(100, Math.max(0, share * 100))}%` }}
      />
      {marks.map((m) => (
        <span
          key={m}
          aria-hidden
          className="absolute -top-1 h-5 w-0.5 bg-text"
          style={{ left: `${m * 100}%` }}
        />
      ))}
    </div>
  );
}
