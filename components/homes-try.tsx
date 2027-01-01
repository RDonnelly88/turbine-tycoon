"use client";

import { useState } from "react";

import { Pick } from "@/components/ui";
import { cn } from "@/lib/cn";
import { HOMES_MW, TARIFF } from "@/lib/kingsley/company";

const FROM = ["day", "ahead", "wind"] as const;
type From = (typeof FROM)[number];
const NAMES: Record<From, string> = {
  day: "Buy it today",
  ahead: "Bought in summer",
  wind: "Your own wind",
};
const AHEAD = 110;
/** What 50,000 homes use on a usual day */
const MWH = HOMES_MW * 24;
const thousands = (perMwh: number) => Math.round((MWH * perMwh) / 1000);
const pounds = (k: number) => `${k < 0 ? "−" : ""}£${Math.abs(k)}k`;

/** What supplying homes is: a price that's fixed, power that isn't, and three ways to find it. */
export function HomesTry() {
  const [price, setPrice] = useState(110);
  const [from, setFrom] = useState<From>("day");
  const buying = from === "ahead" ? AHEAD : price;
  const wind = thousands(price);
  // From the rounded figures, so that what's on the screen adds up
  const all = thousands(TARIFF) - thousands(buying) + (from === "wind" ? wind : 0);
  const row = (name: string, k: number) => (
    <div className="flex justify-between gap-4 py-0.5">
      <dt>{name}</dt>
      <dd className="shrink-0 tabular-nums">{pounds(k)}</dd>
    </div>
  );
  return (
    <section aria-label="Try it with homes" className="mt-4 rounded-xl bg-soft px-4 py-4">
      <h3 className="display text-xl">How homes make you money</h3>
      <p className="mt-1">
        You promise 50,000 homes one price for the whole year: <strong>£{TARIFF}</strong> for each
        MWh. Then you have to find whatever they use, and pay whatever it costs.
      </p>
      <p className="mt-3 mb-1.5 font-semibold">Where’s their power coming from?</p>
      <Pick
        label="Where their power comes from"
        options={FROM}
        value={from}
        onChange={setFrom}
        names={NAMES}
      />
      <label className="mt-3 block font-semibold">
        Power today is <span className="tabular-nums">£{price}</span>
        <input
          type="range"
          min={50}
          max={350}
          step={10}
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="mt-1 block h-8 w-full accent-chart"
        />
      </label>
      <div aria-live="polite">
        <dl className="rounded-lg bg-card px-3 py-2">
          {row("The homes pay you", thousands(TARIFF))}
          {row("Their power costs", -thousands(buying))}
          {from === "wind" && row("Your wind sells for", wind)}
          <div className="mt-1 flex justify-between gap-4 border-t-2 border-text pt-1 font-bold">
            <dt>You {all < 0 ? "lose" : "make"} today</dt>
            <dd className={cn("tabular-nums", all < 0 ? "text-bad" : "text-good")}>
              £{Math.abs(all)}k
            </dd>
          </div>
        </dl>
        <p className="mt-2">
          {from === "day" &&
            (all < 0
              ? "Power costs more than they pay you, and you can’t put their price up."
              : all === 0
                ? "You’re only just breaking even."
                : "Good, but you’re trusting power to stay cheap.")}
          {from === "ahead" &&
            `You bought it for £${AHEAD} in the summer, so today’s price can’t touch you. That’s what suppliers do for most of what they need.`}
          {from === "wind" &&
            "Move the price and it never changes. The more the homes cost you, the more your wind earns. You’d still have the wind farm to run, and it does have to be windy."}
        </p>
      </div>
      <h4 className="mt-4 font-bold">The catch is the cold</h4>
      <p>
        Homes use about half as much again in winter as in summer, and more still when it’s
        freezing. That’s when power’s dearest too, so you’re buying the most at the worst time.
      </p>
      <p className="mt-3 text-[15px]">
        A real bill comes to more than £{TARIFF}. The rest goes on things like wires and pylons, and
        the supplier mostly passes it on.
      </p>
    </section>
  );
}
