"use client";

import { useState } from "react";

import { Rich, Sheet } from "@/components/rich";
import { Go, Pick } from "@/components/ui";
import { cn } from "@/lib/cn";

const SHARES = ["none", "half", "all"] as const;
type Share = (typeof SHARES)[number];
const SOLD: Record<Share, number> = { none: 0, half: 0.5, all: 1 };
const NAMES: Record<Share, string> = { none: "None of it", half: "Half", all: "All of it" };
const SAYS: Record<Share, string> = {
  none: "It all rides on the price. It could be a great winter or an awful one.",
  half: "A bad price hurts half as much, and a good one helps half as much.",
  all: "You know just what you’ll get. You also miss out if the price jumps, and if the wind’s light you’ve sold power you won’t have.",
};
const NOW = 130;
const LATER = [
  { price: 90, name: "It falls to £90" },
  { price: NOW, name: "It stays at £130" },
  { price: 170, name: "It jumps to £170" },
];
/** One wind farm's winter: 50 MW for 182 days */
const MWH = 50 * 182 * 24;
const income = (share: Share, price: number) =>
  (MWH * (SOLD[share] * NOW + (1 - SOLD[share]) * price)) / 1e6;
const MOST = income("none", 170);

/** Why anyone would sell a winter in April: try it, and see what each price would leave them with. */
export function SellAhead({
  title,
  button,
  onClose,
  onGo,
}: {
  title: string;
  button: string;
  onClose: () => void;
  onGo: () => void;
}) {
  const [share, setShare] = useState<Share>("none");
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="text-[17px]">
        Nobody knows what power will cost in winter. Sell some now and you get today’s price for
        that part, whatever happens.
      </p>
      <p className="mt-4 mb-1.5 font-semibold">
        It’s £{NOW} today. How much of your winter do you sell?
      </p>
      <Pick
        label="How much to sell now"
        options={SHARES}
        value={share}
        onChange={setShare}
        names={NAMES}
      />
      <div className="mt-3 rounded-xl bg-soft px-4 py-3">
        <p className="mb-2 font-semibold">When winter comes, you earn</p>
        <dl className="flex flex-col gap-2">
          {LATER.map(({ price, name }) => (
            <div key={price}>
              <div className="flex justify-between gap-4">
                <dt>{name}</dt>
                <dd className="font-bold tabular-nums">£{income(share, price).toFixed(1)}m</dd>
              </div>
              <div aria-hidden className="mt-1 h-2.5 overflow-hidden rounded-full bg-card">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width]",
                    price < NOW ? "bg-bad" : "bg-chart",
                  )}
                  style={{ width: `${(income(share, price) / MOST) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
        <p aria-live="polite" className="mt-3">
          {SAYS[share]}
        </p>
      </div>
      <h3 className="display mt-5 text-xl">So are you buying or selling?</h3>
      <p className="mt-1">
        <Rich>
          {
            "Selling. You make the power, so you start out [[long]]. The people buying are suppliers, who’ll need it for their customers. You’d only buy to undo a sale, or if you’d promised more than the wind will make."
          }
        </Rich>
      </p>
      <h3 className="display mt-5 text-xl">When do you get the money?</h3>
      <p className="mt-1">
        <Rich>
          {
            "In winter, as the power’s delivered. **Nothing comes in on the day you sell.** Until then the exchange settles up with you each night: you pay when the price goes up, and get paid when it goes down. So keep some cash by. [[variationmargin|Try it with small numbers]]."
          }
        </Rich>
      </p>
      <Go className="mt-5 w-full" onClick={onGo}>
        {button}
      </Go>
    </Sheet>
  );
}
