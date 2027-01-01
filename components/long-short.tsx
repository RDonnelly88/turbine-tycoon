"use client";

import { useState } from "react";

import { Pick } from "@/components/ui";
import { cn } from "@/lib/cn";
import { money, num } from "@/lib/units";

/** The words the explainer is for, and what it starts out showing for each. */
const STARTS: Record<string, [have: number, owed: number]> = {
  long: [100, 0],
  short: [0, 100],
  flat: [100, 100],
};
export const isSide = (id: string) => id in STARTS;

const AMOUNTS = ["0", "50", "100", "150"] as const;
type Amount = (typeof AMOUNTS)[number];
const MOST = 150;
const MOVE = 20;

function Row({
  name,
  value,
  onChange,
  colour,
}: {
  name: string;
  value: number;
  onChange: (n: number) => void;
  colour: string;
}) {
  return (
    <div>
      <p className="mb-1 font-semibold">{name}, in MWh</p>
      <Pick
        label={name}
        options={AMOUNTS}
        value={String(value) as Amount}
        onChange={(v) => onChange(Number(v))}
      />
      <div aria-hidden className="mt-1.5 h-3 overflow-hidden rounded-full bg-card">
        <div
          className={cn("h-full rounded-full transition-[width]", colour)}
          style={{ width: `${(value / MOST) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** Change what you have and what you've promised, and see which way round that leaves you. */
function Try({ start }: { start: [number, number] }) {
  const [have, setHave] = useState(start[0]);
  const [owed, setOwed] = useState(start[1]);
  const left = have - owed;
  const size = num(Math.abs(left));
  const made = money(Math.abs(left) * MOVE);
  return (
    <section aria-label="Try it" className="flex flex-col gap-3 rounded-xl bg-soft px-4 py-4">
      <Row name="You own, make or have bought" value={have} onChange={setHave} colour="bg-chart" />
      <Row name="You’ve sold or promised" value={owed} onChange={setOwed} colour="bg-fair" />
      <div aria-live="polite">
        <p className="display text-2xl">
          {left > 0
            ? `You’re long ${size} MWh`
            : left < 0
              ? `You’re short ${size} MWh`
              : "You’re flat"}
        </p>
        <p>
          {left > 0
            ? `You’ve ${size} left over that you still have to sell. You want a high price.`
            : left < 0
              ? `You’re missing ${size}, so you still have to buy it. You want a low price.`
              : have
                ? "What you have is exactly what you’ve promised. There’s nothing left to buy or sell."
                : "You have nothing and you’ve promised nothing."}
        </p>
        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
          {[1, -1].map((way) => {
            const good = left * way;
            return (
              <div key={way} className="contents">
                <dt>
                  Price {way > 0 ? "rises" : "falls"} £{MOVE}
                </dt>
                <dd
                  className={cn(
                    "text-right font-bold tabular-nums",
                    good > 0 && "text-good",
                    good < 0 && "text-bad",
                  )}
                >
                  {good ? `${made} ${good > 0 ? "better" : "worse"} off` : "No change"}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}

const ANSWERS = [
  ["Pleased", "You’re long", "To get out, sell"],
  ["Annoyed", "You’re short", "To get out, buy"],
  ["Don’t mind", "You’re flat", "Nothing to do"],
];
const MIXUPS: [string, string][] = [
  ["It’s nothing to do with time.", "You can be short for years and long for an afternoon."],
  [
    "Think “short of milk”.",
    "You need it and you haven’t got it, so you’ll have to buy some. You’d like it to be cheap.",
  ],
  [
    "You can be long without buying anything.",
    "A wind farm is. It makes power it hasn’t sold yet.",
  ],
  [
    "Selling doesn’t always make you short.",
    "Sell some of what you have and you’re only less long. You’re short once you’ve sold more than you’ll have.",
  ],
  [
    "A hedge is two sides at once.",
    "Look at the sale by itself and it’s short: if the price rises it shows a loss. The wind behind it is long, and gains about the same.",
  ],
];

/** Long, short and flat, explained together, since each only makes sense next to the others. */
export function LongShort({ id }: { id: string }) {
  return (
    <div className="mt-4 flex flex-col gap-5">
      <section>
        <h3 className="display text-xl">Ask yourself one thing</h3>
        <p className="mt-1">The price has just gone up. How do you feel?</p>
        <ul className="mt-2 flex flex-col gap-1.5">
          {ANSWERS.map(([feel, side, out]) => (
            <li
              key={feel}
              className="grid grid-cols-[6.5rem_1fr] gap-x-3 rounded-lg border-2 border-edge px-3 py-2"
            >
              <span>{feel}</span>
              <span>
                <strong>{side}.</strong> <span className="text-muted">{out}.</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="display text-xl">Try it</h3>
        <p className="mt-1 mb-2">
          Take what you’ve promised away from what you have. Anything left over is long. Anything
          missing is short.
        </p>
        <Try start={STARTS[id]} />
      </section>
      <section>
        <h3 className="display text-xl">What trips people up</h3>
        <ul className="mt-1 flex flex-col gap-2">
          {MIXUPS.map(([head, more]) => (
            <li key={head}>
              <strong>{head}</strong> {more}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
