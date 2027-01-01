"use client";

import { useState } from "react";

import { Speaker } from "@/components/parts";
import { Sheet, ShowMe } from "@/components/rich";
import { Go, Pick, Quiet } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import { cn } from "@/lib/cn";
import { anySeed, weekSeed, type Challenge } from "@/lib/kingsley/challenge";
import { ruthLooks, type Kingsley } from "@/lib/kingsley/company";
import { STARTS, START_KEYS, startOf } from "@/lib/kingsley/starts";
import { dateOf } from "@/lib/kingsley/year";
import { BEST } from "@/lib/stores";

const WEATHER = { week: "This week’s", same: "This one again", new: "A new one" } as const;
type Weather = keyof typeof WEATHER;

/** Which company to run next, and in what weather. */
export function NewCompany({
  s,
  onStart,
  onClose,
}: {
  s: Kingsley;
  onStart: (c: Challenge) => void;
  onClose: () => void;
}) {
  const { value: best } = useStored(BEST);
  const [start, setStart] = useState(s.start ?? "wind");
  const week = weekSeed();
  const mine = s.seed === week;
  const [weather, setWeather] = useState<Weather>(mine ? "new" : "week");
  return (
    <Sheet title="Start a new company" onClose={onClose}>
      {!s.over && s.day > startOf(s).day && (
        <p className="mb-3 font-semibold">
          It’ll replace the company you’re running now, on {dateOf(s.day)}.
        </p>
      )}
      <div role="group" aria-label="How to begin" className="flex flex-col gap-2">
        {START_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={start === k}
            onClick={() => setStart(k)}
            className={cn(
              "rounded-xl border-2 px-4 py-2.5 text-left",
              start === k ? "border-chart bg-soft" : "border-edge hover:bg-soft",
            )}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-bold">{STARTS[k].name}</span>
              {best[k] !== undefined && (
                <span className="text-[15px] whitespace-nowrap text-muted">Best £{best[k]}m</span>
              )}
            </span>
            <span className="block text-[15px]">{STARTS[k].text}</span>
          </button>
        ))}
      </div>
      <h3 className="mt-5 mb-1.5 font-bold">Weather and prices</h3>
      <Pick
        label="Weather and prices"
        options={mine ? (["new", "same"] as const) : (["week", "new", "same"] as const)}
        value={weather}
        onChange={setWeather}
        names={{ ...WEATHER, ...(mine && { same: "This week’s again" }) }}
      />
      <p className="mt-2 text-[15px]">
        {weather === "week"
          ? "Everyone who plays this week gets the same, so you can compare how you did."
          : weather === "same"
            ? "You know what’s coming this time."
            : "Nobody’s seen this one."}
      </p>
      <Go
        className="mt-5 w-full"
        onClick={() =>
          onStart({
            seed: weather === "week" ? week : weather === "same" ? s.seed : anySeed(),
            start,
            beat: weather === "same" ? s.beat : undefined,
          })
        }
      >
        Start
      </Go>
    </Sheet>
  );
}

/** Somebody's sent them a year to play, and they've a company of their own on the go. */
export function Sent({
  s,
  sent,
  onStart,
  onClose,
}: {
  s: Kingsley;
  sent: Challenge;
  onStart: (c: Challenge) => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      title={sent.beat ? `Can you beat £${sent.beat}m?` : STARTS[sent.start].name}
      onClose={onClose}
    >
      <p className="text-[17px]">
        {sent.beat
          ? `Somebody’s sent you their year. You’d get the same start, the same weather and the same prices as they did: “${STARTS[sent.start].name}”.`
          : STARTS[sent.start].text}
      </p>
      <p className="mt-3 font-semibold">
        It’d take the place of the company you’re running now, on {dateOf(s.day)}.
      </p>
      <Go className="mt-5 w-full" onClick={() => onStart(sent)}>
        {sent.beat ? "Take it on" : "Start this one"}
      </Go>
      <Quiet className="mt-2 w-full" onClick={onClose}>
        Carry on with mine
      </Quiet>
    </Sheet>
  );
}

const USUAL: [string, string][] = [
  ["You make power and sell it.", "Each day’s wind goes at that day’s price, by itself."],
  [
    "Your big decision is the winter.",
    "It’s the windiest part of the year. Sell some of it now at a price you know, or wait and see.",
  ],
  ["Build, hire and help people", "along the way, and don’t run out of cash."],
];

export function Hello({
  s,
  onClose,
  onShow,
}: {
  s: Kingsley;
  onClose: () => void;
  onShow: () => void;
}) {
  const { hello, points = USUAL } = startOf(s);
  // Its first lesson is about selling wind, and there isn't any
  const teach = s.farms > 0;
  return (
    <Sheet title="Welcome to Kingsley Power" onClose={onClose}>
      {s.beat !== undefined && (
        <p className="mb-4 rounded-xl border-2 border-sun bg-fair-soft px-4 py-3">
          <strong>Somebody’s sent you their year.</strong> They finished on £{s.beat}m. You’ve got
          the same weather, prices and rival, so it’s a fair fight.
        </p>
      )}
      <Speaker who="ruth" className="mb-4" />
      <div className="flex flex-col gap-3 text-[17px]">
        <p>
          “I’m Ruth. I own the place, and from today you run it. Everyone here works for you, apart
          from Ron the cat, who works for nobody.”
        </p>
        {hello.map((h) => (
          <p key={h}>{h}</p>
        ))}
      </div>
      <ul className="mt-4 flex list-disc flex-col gap-1.5 rounded-xl bg-soft py-3 pr-4 pl-8">
        {points.map(([what, more]) => (
          <li key={what}>
            <strong>{what}</strong> {more}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[17px]">
        Three things to watch: <strong>cash</strong>, <strong>trust</strong>, and{" "}
        <strong>
          {ruthLooks(s.day) === null
            ? "how much a bad day could cost you"
            : `how much of the winter you’ve ${s.farms ? "sold" : "bought"}`}
        </strong>
        . The rules are in the menu, and people will tell you more when it matters.
      </p>
      {s.homes > 0 && <ShowMe id="supplier">How do homes make money?</ShowMe>}
      {teach && (
        <Go className="mt-5 w-full" onClick={onShow}>
          Show me how
        </Go>
      )}
      {teach ? (
        <Quiet className="mt-2 w-full" onClick={onClose}>
          Skip that and start work
        </Quiet>
      ) : (
        <Go className="mt-5 w-full" onClick={onClose}>
          Start work
        </Go>
      )}
    </Sheet>
  );
}
