"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Landscape } from "@/components/landscape";
import { GO } from "@/components/ui";
import { Portrait, World } from "@/components/world";
import { useStored } from "@/hooks/use-stored";
import { weekSeed } from "@/lib/kingsley/challenge";
import { SEAT_KEYS } from "@/lib/kingsley/company";
import { seasonOf } from "@/lib/kingsley/goals";
import { startOf } from "@/lib/kingsley/starts";
import { dateOf } from "@/lib/kingsley/year";
import { save } from "@/lib/store";
import { KINGSLEY, SENT } from "@/lib/stores";

const CARD = "group block overflow-hidden rounded-2xl bg-card text-text";
const TITLE = "display flex items-center gap-2 text-2xl";
const ARROW = "size-5 shrink-0 transition-transform group-hover:translate-x-1";
const FACES = ["isla", "mark", "kris", "morag"] as const;

const EVERYTHING = {
  farms: 3,
  plant: true,
  plantOn: true,
  battery: true,
  homes: 4,
  seats: SEAT_KEYS,
  day: 100,
};

export function Home() {
  const { value: mine } = useStored(KINGSLEY);
  const on = mine && !mine.over && mine.day > startOf(mine).day;
  const show = on ? mine : EVERYTHING;
  return (
    <main>
      <section className="relative h-[760px] overflow-hidden bg-[#86d2dc] text-ink sm:h-[640px]">
        <div className="absolute inset-x-0 top-56 h-[720px] sm:top-6 sm:left-[36%] sm:h-[640px]">
          <World
            farms={show.farms}
            plant={show.plant}
            plantOn={show.plantOn}
            battery={show.battery}
            homes={show.homes}
            seats={show.seats.join(" ")}
            season={seasonOf(show.day)}
            wind={1}
            bare
            className="size-full overflow-visible"
          />
        </div>
        <div className="relative mx-auto max-w-[1080px] px-4 pt-6 sm:pt-24">
          <h1 className="display text-[clamp(44px,11vw,84px)]">Turbine Tycoon</h1>
          <p className="mt-2 max-w-[30ch] text-lg leading-snug font-semibold sm:text-xl">
            Start with one wind farm. Build a power company, and get it through the winter.
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/play" className={GO}>
              {on ? `Carry on from ${dateOf(mine.day)}` : "Play"}{" "}
              <ArrowRight className="size-5" aria-hidden />
            </Link>
            {!on && (
              <Link
                href="/play"
                onClick={() => save(SENT, { seed: weekSeed(), start: "winter" })}
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-3"
              >
                Only got five minutes?
              </Link>
            )}
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-[1080px] px-4 pt-6 pb-10 sm:pt-10">
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-6">
          <Link href="/why" className={CARD}>
            <Landscape weather="windy" className="h-28 w-full sm:h-36" />
            <span className="block p-4 sm:p-6">
              <span className={TITLE}>
                Why’s power so expensive? <ArrowRight className={ARROW} aria-hidden />
              </span>
              <span className="mt-1 block text-[17px]">
                What’s in your bill, and how much the wind takes off it. Five short answers.
              </span>
            </span>
          </Link>
          <Link href="/learn" className={CARD}>
            <span className="flex h-28 items-end justify-center gap-2 overflow-hidden bg-[#86d2dc] sm:h-36 sm:gap-4">
              {FACES.map((who) => (
                <Portrait
                  key={who}
                  who={who}
                  className="size-20 translate-y-3 rounded-none bg-transparent sm:size-26 sm:translate-y-4"
                />
              ))}
            </span>
            <span className="block p-4 sm:p-6">
              <span className={TITLE}>
                Learn the ropes <ArrowRight className={ARROW} aria-hidden />
              </span>
              <span className="mt-1 block text-[17px]">
                Try the jobs, trade a bit, take a quick quiz, or look up a word.
              </span>
            </span>
          </Link>
        </div>
        <section className="mt-10 max-w-[62ch] sm:mt-14">
          <h2 className="display text-2xl">Why I made this</h2>
          <p className="mt-2 text-[17px]">
            I’ve always loved games like Theme Hospital and RollerCoaster Tycoon, so I wanted to see
            if I could make a little one about the energy business. Have a go, and let me know what
            you think.
          </p>
          <p className="display mt-2 text-xl">Ross</p>
          <Link
            href="/about"
            className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-3"
          >
            More about it, and my other apps
          </Link>
        </section>
      </div>
    </main>
  );
}
