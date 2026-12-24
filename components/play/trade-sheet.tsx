"use client";

import { LineChart } from "@/components/line-chart";
import { Rich, Sheet } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import { cn } from "@/lib/cn";
import { band, covered, deal, gap, has, homesAhead, marginFor, open, soldGain, today, windAhead, type Kelpie } from "@/lib/kelpie/company";
import { reach } from "@/lib/kelpie/goals";
import { DAYS, WINTER, dateOf, year } from "@/lib/kelpie/year";
import { normal, random, hash } from "@/lib/random";
import { money, pct, price } from "@/lib/units";

/** What the weather might do. Good for tomorrow, and worse with each day after. */
function Ahead({ s }: { s: Kelpie }) {
  const days = Array.from({ length: has(s, "forecast") ? 7 : 3 }, (_, i) => s.day + 1 + i).filter((d) => d <= DAYS);
  return (
    <section className="mb-5">
      <h3 className="display text-xl">Wind ahead</h3>
      <ol className="mt-2 grid grid-flow-col gap-1.5">
        {days.map((d, i) => {
          const guess = Math.min(0.95, Math.max(0.03, year(s.seed)[d].wind + normal(random(hash(`${s.seed}:guess:${d}`))) * 0.025 * (i + 1)));
          return (
            <li key={d} className="flex flex-col items-center gap-1 text-[13px]">
              <span className="font-bold tabular-nums">{pct(guess)}</span>
              <span className="relative h-14 w-full max-w-12 overflow-hidden rounded-md bg-soft">
                <span className="absolute inset-x-0 bottom-0 bg-chart" style={{ height: pct(guess) }} />
              </span>
              <span className="text-muted">{dateOf(d).split(" ")[0].replace(",", "")}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** How much of the winter's wind is promised, and to whom. */
function Cover({ s }: { s: Kelpie }) {
  const wind = windAhead(s);
  const homes = homesAhead(s) / wind;
  const sold = s.sold / wind;
  const most = Math.max(1.25, homes + Math.max(0, sold) + 0.1);
  const at = (n: number) => `${Math.min(100, Math.max(0, (n / most) * 100))}%`;
  const [low, high] = band(s.day);
  const over = covered(s) > 1;
  const left = Math.round(open(s));
  return (
    <section className="mb-5">
      <h3 className="flex items-baseline justify-between gap-2">
        <span className="display text-xl">Winter promised</span>
        <span className={cn("text-lg font-bold tabular-nums", over && "text-bad")}>{pct(covered(s))}</span>
      </h3>
      <div role="img" aria-label={`${pct(homes)} to homes, ${pct(sold)} sold ahead`} className="relative mt-2 h-6 overflow-hidden rounded-md bg-soft">
        <span className="absolute inset-y-0 left-0 bg-fair" style={{ width: at(homes) }} />
        <span className="absolute inset-y-0 border-l-2 border-card bg-chart" style={{ left: at(homes), width: at(sold) }} />
        <span className="absolute inset-y-0 w-0.5 bg-text" style={{ left: at(1) }} />
      </div>
      {has(s, "bands") && (
        <div className="relative mt-1 h-2" role="img" aria-label={`The glide path is ${pct(low)} to ${pct(high)}`}>
          <span className="absolute inset-y-0 rounded-full bg-good" style={{ left: at(low), width: `${((high - low) / most) * 100}%` }} />
        </div>
      )}
      <p className="mt-1.5 text-[15px]">
        <span className="mr-3 inline-flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-sm bg-fair" />
          Homes {Math.round(homesAhead(s))} MW
        </span>
        <span className="mr-3 inline-flex items-center gap-1.5">
          <span aria-hidden className="size-3 rounded-sm bg-chart" />
          Sold {s.sold} MW
        </span>
        {has(s, "bands") && (
          <span className="mr-3 inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-4 rounded-full bg-good" />
            Glide path
          </span>
        )}
      </p>
      <p className="mt-1 text-[15px] text-muted">
        <Rich>
          {`The wind should make ${Math.round(wind)} MW. ${left > 0 ? `${left} MW isn’t promised to anyone, so you’re [[long]]: if the price goes up, you gain.` : left < 0 ? `You’ve promised ${-left} MW more than that, so you’re [[short]]: if the price goes up, you lose.` : "You’ve promised all of it, so you’re [[flat]]."}`}
        </Rich>
      </p>
    </section>
  );
}

const SIZES = [10, 20, 50];

export function TradeSheet({ s, set, onClose, onBuild }: { s: Kelpie; set: (next: Kelpie) => void; onClose: () => void; onBuild: () => void }) {
  const now = today(s);
  const from = Math.max(0, s.day - 90);
  const side = gap(s) / 2;
  const go = (mw: number) => set(reach(deal(s, mw)));
  return (
    <Sheet title="Trade" onClose={onClose}>
      <Ahead s={s} />
      {has(s, "desk") ? (
        <>
          <Cover s={s} />
          <LineChart name={s.day < WINTER ? "Next winter’s power" : "The rest of winter"} unit="£/MWh" values={year(s.seed).slice(from, s.day + 1).map((d) => d.winter)} steps={Math.max(10, s.day - from)} stepName="Day" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            {([1, -1] as const).map((way) => (
              <div key={way} className="flex flex-col gap-1.5">
                <p className="font-bold">
                  {way > 0 ? "Sell at" : "Buy at"} <span className="tabular-nums">{price(now.winter - way * side)}</span>
                </p>
                <div className="flex gap-1.5">
                  {SIZES.map((mw) => (
                    <button key={mw} type="button" disabled={deal(s, way * mw) === s} aria-label={`${way > 0 ? "Sell" : "Buy"} ${mw} MW`} onClick={() => go(way * mw)} className={cn("min-h-12 flex-1 rounded-lg text-lg font-bold disabled:opacity-40", way > 0 ? "bg-chart text-card" : "border-2 border-chart")}>
                      {mw}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[13px] text-muted">MW, for every hour of {s.day < WINTER ? "next winter" : "what’s left of winter"}</p>
          {s.sold !== 0 && (
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-xl bg-soft px-4 py-3">
              <dt>{s.sold > 0 ? "Sold" : "Bought"} at, on average</dt>
              <dd className="text-right font-semibold tabular-nums">{price(s.soldAt)}</dd>
              <dt>
                <Rich>[[mtm|Worth now]]</Rich>
              </dt>
              <dd className="text-right font-semibold tabular-nums">{money(soldGain(s) * 1e6, true)}</dd>
              {s.sold > 0 && (
                <>
                  <dt>
                    <Rich>[[variationmargin|Margin]] if it rises £10</Rich>
                  </dt>
                  <dd className="text-right font-semibold tabular-nums">{money(marginFor(s, 10) * 1e6)}</dd>
                </>
              )}
            </dl>
          )}
        </>
      ) : (
        <div className="rounded-xl bg-soft px-4 py-4">
          <p className="max-w-[60ch]">
            Power’s <strong>£{Math.round(now.power)}</strong> today, and next winter’s is trading at <strong>£{Math.round(now.winter)}</strong>. You need a trading desk before you can sell any of it.
          </p>
          <Go className="mt-3" onClick={onBuild}>
            See what it costs
          </Go>
        </div>
      )}
      <Quiet className="mt-5 w-full" onClick={onClose}>
        Close
      </Quiet>
    </Sheet>
  );
}
