"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GO } from "@/components/ui";
import { World } from "@/components/world";
import { useStored } from "@/hooks/use-stored";
import { cn } from "@/lib/cn";
import { SEAT_KEYS } from "@/lib/kelpie/company";
import { seasonOf } from "@/lib/kelpie/goals";
import { dateOf } from "@/lib/kelpie/year";
import { KELPIE } from "@/lib/stores";
import { TERMS } from "@/lib/terms";

const PARTS = [
  { href: "/why", title: "Why’s power so expensive?", text: "What’s in your bill, why wind farms get paid to stop, and what might fix it. Four puzzles, with today’s figures." },
  { href: "/practice", title: "Practice", text: "Try any job at a power company, from the market to the gas plant to the boardroom. Start wherever you like." },
  { href: "/floor", title: "The trading floor", text: "Hedge a wind farm, lock in a gas plant’s margin or run your own book. The market’s different every time." },
  { href: "/drills", title: "Drills", text: "Ten quick questions: words, sums, and who’s long or short. New numbers each round, with the working." },
  { href: "/terms", title: "Glossary", text: `${TERMS.length} words, each with what it means and why it matters.` },
  { href: "/about", title: "How it works", text: "A year at a power company, and which parts of this are real." },
];

const EVERYTHING = { farms: 3, plant: true, plantOn: true, battery: true, homes: 4, seats: SEAT_KEYS, day: 100 };

export function Home() {
  const { value: mine } = useStored(KELPIE);
  const on = mine && !mine.over && mine.day > 0;
  const show = on ? mine : EVERYTHING;
  return (
    <main>
      <section className="relative h-[760px] overflow-hidden bg-[#86d2dc] text-ink sm:h-[640px]">
        <div className="absolute inset-x-0 top-56 h-[720px] sm:top-6 sm:left-[36%] sm:h-[640px]">
          <World farms={show.farms} plant={show.plant} plantOn={show.plantOn} battery={show.battery} homes={show.homes} seats={show.seats.join(" ")} season={seasonOf(show.day)} wind={1} bare className="size-full overflow-visible" />
        </div>
        <div className="relative mx-auto max-w-[1080px] px-4 pt-6 sm:pt-24">
          <h1 className="display text-[clamp(44px,11vw,84px)]">Spark Spread</h1>
          <p className="mt-2 max-w-[30ch] text-lg leading-snug font-semibold sm:text-xl">Start with one wind farm. Build a power company, and get it through the winter.</p>
          <Link href="/play" className={cn(GO, "mt-4")}>
            {on ? `Carry on from ${dateOf(mine.day)}` : "Play"} <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </section>
      <section aria-label="More to do" className="mx-auto grid max-w-[1080px] gap-x-10 px-4 pt-3 pb-10 sm:grid-cols-2">
        {PARTS.map((p) => (
          <Link key={p.href} href={p.href} className="group border-t border-white/25 py-5 first:border-0 sm:nth-2:border-0">
            <h2 className="display flex items-center gap-2 text-2xl">
              {p.title} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </h2>
            <p className="mt-1 max-w-[52ch]">{p.text}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
