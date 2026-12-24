"use client";

import { useState } from "react";
import { LineChart } from "@/components/line-chart";
import { inMillions } from "@/components/parts";
import { Tip } from "@/components/play/coach";
import { SellAhead } from "@/components/play/sell-ahead";
import { Rich, Sheet } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import { cn } from "@/lib/cn";
import { NOTHING, band, coming, covered, deal, gap, has, homesAhead, marginFor, open, soldGain, today, windAhead, type Kingsley } from "@/lib/kingsley/company";
import { reach } from "@/lib/kingsley/goals";
import { DAYS, WINTER, dateOf, hoursLeft, year } from "@/lib/kingsley/year";
import { normal, random, hash } from "@/lib/random";
import { money, pct, price } from "@/lib/units";

/** What the weather might do. Good for tomorrow, and worse with each day after. */
function Ahead({ s }: { s: Kingsley }) {
  const days = Array.from({ length: has(s, "forecast") ? 7 : 3 }, (_, i) => s.day + 1 + i).filter((d) => d <= DAYS);
  return (
    <section className="mt-6 border-t border-edge pt-4">
      <h3 className="display text-xl">The next few days</h3>
      <p className="mt-1 text-[15px] text-muted">Each day’s wind that isn’t sold ahead goes at that day’s price. It’s done for you. This is how windy it should be.</p>
      <ol className="mt-3 grid grid-flow-col gap-1.5">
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

/** How much of the power that's coming this winter is promised, and to whom. */
function Cover({ s }: { s: Kingsley }) {
  const bought = Math.max(0, -s.sold);
  const due = coming(s);
  // With nothing coming there's nothing to take a share of, so the bar's simply full
  const homes = due ? homesAhead(s) / due : Math.min(1, homesAhead(s));
  const sold = due ? Math.max(0, s.sold) / due : 0;
  const most = Math.max(1.25, homes + sold + 0.1);
  const at = (n: number) => `${Math.min(100, Math.max(0, (n / most) * 100))}%`;
  const [low, high] = band(s.day);
  const over = covered(s) > 1;
  const left = Math.round(open(s));
  const share = covered(s) >= NOTHING ? "Far too much" : pct(covered(s));
  return (
    <section className="mb-4">
      <h3 className="flex items-baseline justify-between gap-2">
        <span className="font-bold">Winter’s power, promised so far</span>
        <span className={cn("text-lg font-bold tabular-nums", over && "text-bad")}>{share}</span>
      </h3>
      <div role="img" aria-label={`${Math.round(homesAhead(s))} MW to homes and ${Math.max(0, s.sold)} MW sold ahead, out of ${Math.round(due)} MW`} className="relative mt-2 h-6 overflow-hidden rounded-md bg-soft">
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
        {s.homes > 0 && (
          <span className="mr-3 inline-flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm bg-fair" />
            Homes {Math.round(homesAhead(s))} MW
          </span>
        )}
        <span className="mr-3 inline-flex items-center gap-1.5">
          {bought === 0 && <span aria-hidden className="size-3 rounded-sm bg-chart" />}
          {bought ? `Bought ${bought} MW` : `Sold ${s.sold} MW`}
        </span>
        {has(s, "bands") && (
          <span className="mr-3 inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-4 rounded-full bg-good" />
            Glide path
          </span>
        )}
      </p>
      <p className="mt-1 text-[15px]">
        <Rich>
          {`${due ? `The upright line is all the power you should have${bought ? ", with what you’ve bought" : ""}: **${Math.round(due)} MW**.` : "You’ve no power coming at all."} ${left > 0 ? `**${left} MW** of it isn’t sold, so you’re [[long]].` : left < 0 ? `You’ve promised **${-left} MW**${due ? " more than that" : ""}, so you’re [[short]].` : "It’s all sold, so you’re [[flat]]."}`}
        </Rich>
      </p>
      <dl aria-label="What a change in the price would do" className="mt-3 grid grid-cols-2 gap-2">
        {[-MOVE, MOVE].map((move) => {
          const change = (open(s) * hoursLeft(s.day) * move) / 1e6;
          return (
            <div key={move} className="rounded-xl bg-soft px-3 py-2">
              <dt className="text-[15px]">
                Price {move < 0 ? "falls" : "rises"} £{MOVE}
              </dt>
              <dd className={cn("display text-xl tabular-nums", change <= -0.05 ? "text-bad" : change >= 0.05 && "text-good")}>{Math.abs(change) < 0.05 ? "No change" : inMillions(change, true)}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

const SIZES = [10, 20, 50];
const MOVE = 20;

type Props = { s: Kingsley; set: (next: Kingsley) => void; onClose: () => void; onBuild: () => void; tip?: string };

export function TradeSheet({ s, set, onClose, onBuild, tip }: Props) {
  const [why, setWhy] = useState(false);
  const [last, setLast] = useState("");
  const now = today(s);
  const from = Math.max(0, s.day - 90);
  const side = gap(s) / 2;
  const before = s.day < WINTER;
  const buyer = homesAhead(s) > windAhead(s);
  const winter = before ? "Next winter" : "The rest of winter";
  const go = (mw: number) => {
    const at = now.winter - Math.sign(mw) * side;
    const all = inMillions((Math.abs(mw) * hoursLeft(s.day) * at) / 1e6);
    setLast(mw > 0 ? `Sold ${mw} MW at ${price(at)}. That’s about ${all} of winter income, settled.` : `Bought ${-mw} MW at ${price(at)}, for about ${all} over the winter.`);
    set(reach(deal(s, mw)));
  };
  return (
    <Sheet title="Trade" onClose={onClose}>
      {tip && <Tip>{tip}</Tip>}
      <h3 className="display text-xl">
        {winter}, {before ? "October to March" : "to the end of March"}
      </h3>
      <p className="mt-1">
        {buyer ? (
          "Your homes need more than you make, so you’re a buyer. Buy some of the winter now and that part costs today’s price, whatever happens later."
        ) : (
          <>
            You make power, so you’re a seller. Sell some of the winter now and that part gets today’s price, whatever happens later.{" "}
            <button type="button" onClick={() => setWhy(true)} className="font-semibold underline underline-offset-3">
              Why would I?
            </button>
          </>
        )}
      </p>
      {has(s, "desk") ? (
        <>
          <div className="mt-4">
            <Cover s={s} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {([1, -1] as const).map((way) => (
              <div key={way} className="flex flex-col gap-1.5">
                <p className="font-bold">
                  {way > 0 ? "Sell at" : s.sold > 0 ? "Buy back at" : "Buy at"} <span className="tabular-nums">{price(now.winter - way * side)}</span>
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
          <p className="mt-1.5 text-[13px] text-muted">MW, for every hour of {before ? "next winter" : "what’s left of winter"}. {buyer ? "You’d only sell if you’d bought too much." : "You’d only buy to undo a sale, or if you’ve promised too much."}</p>
          <p aria-live="polite" className="font-semibold not-empty:mt-2">
            {last}
          </p>
          {s.sold !== 0 && (
            <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-xl bg-soft px-4 py-3">
              <dt>Market price when you {s.sold > 0 ? "sold" : "bought"}</dt>
              <dd className="text-right font-semibold tabular-nums">{price(s.soldAt)}</dd>
              <dt>
                <Rich>What it’s [[mtm|gained or lost]] since</Rich>
              </dt>
              <dd className="text-right font-semibold tabular-nums">{money(soldGain(s) * 1e6, true)}</dd>
              {s.sold > 0 && (
                <>
                  <dt>
                    <Rich>Cash you’d hand over as [[variationmargin|margin]] if it rises £10</Rich>
                  </dt>
                  <dd className="text-right font-semibold tabular-nums">{money(marginFor(s, 10) * 1e6)}</dd>
                </>
              )}
            </dl>
          )}
          <div className="mt-5">
            <LineChart name={`${winter}’s price`} unit="£/MWh" values={year(s.seed).slice(from, s.day + 1).map((d) => d.winter)} steps={Math.max(10, s.day - from)} stepName="Day" />
          </div>
        </>
      ) : (
        <div className="mt-3 rounded-xl bg-soft px-4 py-4">
          <p className="max-w-[60ch]">
            It’s trading at <strong>£{Math.round(now.winter)}</strong> today. You need a trading desk before you can deal in any.
          </p>
          <Go className="mt-3" onClick={onBuild}>
            See what it costs
          </Go>
        </div>
      )}
      <Ahead s={s} />
      <Quiet className="mt-5 w-full" onClick={onClose}>
        Close
      </Quiet>
      {why && <SellAhead title="Why sell it now?" button="Got it" onClose={() => setWhy(false)} onGo={() => setWhy(false)} />}
    </Sheet>
  );
}
