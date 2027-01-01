import {
  ArrowRight,
  BookOpen,
  Briefcase,
  ChartCandlestick,
  CircleQuestionMark,
  Timer,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { MAIN, PageHead } from "@/components/ui";
import { TERMS } from "@/lib/terms";

const PARTS: { href: Route; icon: LucideIcon; title: string; text: string }[] = [
  {
    href: "/why",
    icon: CircleQuestionMark,
    title: "Why’s power so expensive?",
    text: "Five short answers, with today’s figures and a puzzle for each.",
  },
  {
    href: "/practice",
    icon: Briefcase,
    title: "Practice",
    text: "Try the jobs at a power company, one at a time.",
  },
  {
    href: "/drills",
    icon: Timer,
    title: "Drills",
    text: "Ten quick questions: words, sums, and who’s long or short.",
  },
  {
    href: "/floor",
    icon: ChartCandlestick,
    title: "The trading floor",
    text: "Three trading games, with a new market every time.",
  },
  {
    href: "/terms",
    icon: BookOpen,
    title: "Glossary",
    text: `${TERMS.length} words, in plain English.`,
  },
];

export function Learn() {
  return (
    <main className={MAIN}>
      <PageHead
        title="Learn the ropes"
        help="You don’t need any of this to play. It’s here if the game’s made you curious."
      />
      <ul className="flex flex-col gap-2.5">
        {PARTS.map(({ href, icon: Icon, title, text }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex items-center gap-4 rounded-2xl bg-card px-4 py-4 text-text hover:brightness-95 dark:hover:brightness-110"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sun text-ink">
                <Icon className="size-6" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="display block text-xl sm:text-2xl">{title}</span>
                <span className="block text-muted">{text}</span>
              </span>
              <ArrowRight
                className="size-5 shrink-0 transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
