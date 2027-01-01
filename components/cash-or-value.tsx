"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

const SOLD_AT = 90;

/** Sell one unit, move the price, and see when the money comes and goes. */
export function MarginTry() {
  const [now, setNow] = useState(80);
  const paid = SOLD_AT - now;
  return (
    <section aria-label="Try it" className="mt-4 rounded-xl bg-soft px-4 py-4">
      <h3 className="display text-xl">Try it</h3>
      <p className="mt-1">
        In summer you sell some winter power for <strong>£{SOLD_AT}</strong>. It’s only a promise so
        far, so <strong>no cash changes hands</strong>. Then the price moves.
      </p>
      <label className="mt-3 block font-semibold">
        Winter power’s now <span className="tabular-nums">£{now}</span>
        <input
          type="range"
          min={60}
          max={120}
          step={5}
          value={now}
          onChange={(e) => setNow(Number(e.target.value))}
          className="mt-1 block h-8 w-full accent-chart"
        />
      </label>
      <div aria-live="polite">
        <p className={cn("display text-xl", paid > 0 && "text-good", paid < 0 && "text-bad")}>
          {paid > 0
            ? `The exchange has paid you £${paid}`
            : paid < 0
              ? `You’ve paid the exchange £${-paid}`
              : "Nobody’s paid anybody"}
        </p>
        <p>
          {paid
            ? "A bit each night, while the price was moving."
            : "The price hasn’t moved, so there’s nothing to settle."}
        </p>
        <dl className="mt-3 flex flex-col gap-2">
          <div className="rounded-lg bg-card px-3 py-2">
            <dt className="font-bold">If you buy it back today</dt>
            <dd>
              It’s over, and you’ve {paid > 0 ? "made" : paid < 0 ? "lost" : "made"}{" "}
              <strong>£{Math.abs(paid)}</strong>. No more cash moves, because{" "}
              {paid > 0
                ? "you’ve had it already"
                : paid < 0
                  ? "you’ve paid it already"
                  : "there was none to move"}
              .
            </dd>
          </div>
          <div className="rounded-lg bg-card px-3 py-2">
            <dt className="font-bold">If you keep it, and deliver at that price</dt>
            <dd className="tabular-nums">
              Your power sells for £{now}
              {paid > 0
                ? `, and with the £${paid} you’ve been paid that’s`
                : paid < 0
                  ? `, and after the £${-paid} you’ve paid that’s`
                  : ", which is"}{" "}
              <strong>£{SOLD_AT}</strong>. It always comes to £{SOLD_AT}.
            </dd>
          </div>
        </dl>
      </div>
      <h4 className="mt-4 font-bold">Why doesn’t it wait until winter?</h4>
      <p>
        In case you go bust. It’s promised your buyer that power for £{SOLD_AT}, whatever happens to
        you. If the price went to £120 and you vanished, it would have to find the other £30 itself.
        So it collects as the price moves, and nobody ever owes it more than about a day’s worth.
      </p>
      <p className="mt-3 text-[15px]">
        So selling ahead does fix your price. You just need enough cash to get there. (Real
        exchanges want a deposit as well. This one doesn’t.)
      </p>
    </section>
  );
}

const WORRIES = [
  {
    id: "var",
    name: "Value at Risk",
    asks: "How much could what I’m holding lose by tomorrow?",
    about: "What you haven’t fixed a price for",
    sell: "Goes down",
  },
  {
    id: "par",
    name: "Profit at Risk",
    asks: "How far short could the whole year’s profit fall?",
    about: "The same, but held to the end",
    sell: "Goes down",
  },
  {
    id: "stress",
    name: "Cash, or a stress test",
    asks: "Could I pay the exchange if the price jumped this week?",
    about: "What you’ve already sold",
    sell: "Goes up",
  },
];
export const isWorry = (id: string) => WORRIES.some((w) => w.id === id);

/** The three that get mixed up, side by side, and what selling ahead does to each. */
export function Worries({ id }: { id: string }) {
  return (
    <section className="mt-4">
      <h3 className="display text-xl">Three different worries</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {WORRIES.map((w) => (
          <li
            key={w.id}
            className={cn(
              "rounded-xl border-2 px-4 py-3",
              w.id === id ? "border-chart" : "border-edge",
            )}
          >
            <h4 className="font-bold">{w.name}</h4>
            <p>“{w.asks}”</p>
            <p className="mt-1 text-[15px] text-muted">
              {w.about}. If you sell more ahead:{" "}
              <strong className={w.sell === "Goes up" ? "text-bad" : "text-good"}>
                {w.sell.toLowerCase()}
              </strong>
              .
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-3">
        That’s the catch. Selling ahead makes your profit safer, and your cash bumpier on the way
        there. Good companies have run out of cash while they were making money.
      </p>
    </section>
  );
}
