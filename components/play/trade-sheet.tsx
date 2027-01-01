"use client";

import { useState } from "react";

import { LineChart } from "@/components/line-chart";
import { Tip } from "@/components/play/coach";
import { ruthWants } from "@/components/play/rules";
import { SellAhead } from "@/components/play/sell-ahead";
import { Rich, Sheet, ShowMe } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  NOTHING,
  coming,
  covered,
  cushion,
  deal,
  fixedAhead,
  gap,
  has,
  homesAhead,
  open,
  soldGain,
  swing,
  today,
  type Kingsley,
} from "@/lib/kingsley/company";
import { reach } from "@/lib/kingsley/goals";
import { DAYS, WINTER, dateOf, hoursLeft, year } from "@/lib/kingsley/year";
import { normal, random, hash } from "@/lib/random";
import { inMillions, money, pct, price } from "@/lib/units";

/** What the weather might do. Good for tomorrow, and worse with each day after. */
function Ahead({ s }: { s: Kingsley }) {
  const days = Array.from({ length: has(s, "forecast") ? 7 : 3 }, (_, i) => s.day + 1 + i).filter(
    (d) => d <= DAYS,
  );
  return (
    <section className="mt-6 border-t border-edge pt-4">
      <h3 className="display text-xl">The next few days</h3>
      <p className="mt-1 text-[15px] text-muted">
        Each day’s wind that isn’t sold ahead goes at that day’s price. It’s done for you. This is
        how windy it should be.
      </p>
      <ol className="mt-3 grid grid-flow-col gap-1.5">
        {days.map((d, i) => {
          const guess = Math.min(
            0.95,
            Math.max(
              0.03,
              year(s.seed)[d].wind + normal(random(hash(`${s.seed}:guess:${d}`))) * 0.025 * (i + 1),
            ),
          );
          return (
            <li key={d} className="flex flex-col items-center gap-1 text-[13px]">
              <span className="font-bold tabular-nums">{pct(guess)}</span>
              <span className="relative h-14 w-full max-w-12 overflow-hidden rounded-md bg-soft">
                <span
                  className="absolute inset-x-0 bottom-0 bg-chart"
                  style={{ height: pct(guess) }}
                />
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
  const fixed = due ? fixedAhead(s) / due : 0;
  const homes = due ? homesAhead(s) / due : Math.min(1, homesAhead(s));
  const sold = due ? Math.max(0, s.sold) / due : 0;
  const most = Math.max(1.25, fixed + homes + sold + 0.1);
  const at = (n: number) => `${Math.min(100, Math.max(0, (n / most) * 100))}%`;
  const wants = ruthWants(s);
  const over = covered(s) > 1;
  const left = Math.round(open(s));
  const share = covered(s) >= NOTHING ? "Far too much" : pct(covered(s));
  return (
    <section className="mb-4">
      <h3 className="flex items-baseline justify-between gap-2">
        <span className="font-bold">Winter’s power, promised so far</span>
        <span className={cn("text-lg font-bold tabular-nums", over && "text-bad")}>{share}</span>
      </h3>
      <div
        role="img"
        aria-label={`${s.cfd ? `${Math.round(fixedAhead(s))} MW on a CfD, ` : ""}${Math.round(homesAhead(s))} MW to homes and ${Math.max(0, s.sold)} MW sold ahead, out of ${Math.round(due)} MW`}
        className="relative mt-2 h-6 overflow-hidden rounded-md bg-soft"
      >
        <span className="absolute inset-y-0 left-0 bg-muted" style={{ width: at(fixed) }} />
        <span
          className={cn("absolute inset-y-0 bg-fair", fixed > 0 && "border-l-2 border-card")}
          style={{ left: at(fixed), width: at(homes) }}
        />
        <span
          className="absolute inset-y-0 border-l-2 border-card bg-chart"
          style={{ left: at(fixed + homes), width: at(sold) }}
        />
        <span className="absolute inset-y-0 w-0.5 bg-text" style={{ left: at(1) }} />
      </div>
      {wants && (
        <div className="relative mt-1 h-2" aria-hidden>
          <span
            className="absolute inset-y-0 rounded-full bg-good"
            style={{ left: at(wants.low), width: `${((1 - wants.low) / most) * 100}%` }}
          />
        </div>
      )}
      <p className="mt-1.5 text-[15px]">
        {s.cfd && (
          <span className="mr-3 inline-flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm bg-muted" />
            CfD {Math.round(fixedAhead(s))} MW
          </span>
        )}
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
        {wants && (
          <span className="mr-3 inline-flex items-center gap-1.5">
            <span aria-hidden className="h-2 w-4 rounded-full bg-good" />
            What Ruth wants
          </span>
        )}
      </p>
      {wants && (
        <p
          className={cn(
            "mt-2 rounded-xl px-3 py-2 text-[15px]",
            wants.fine ? "bg-soft" : "bg-fair-soft",
          )}
        >
          <Rich>{wants.text}</Rich>
        </p>
      )}
      <p className="mt-1 text-[15px]">
        <Rich>
          {`${due ? `The upright line is all the power you should have${bought ? ", with what you’ve bought" : ""}: **${Math.round(due)} MW**.` : "You’ve no power coming at all."} ${left > 0 ? `**${left} MW** of it isn’t sold, so you’re [[long]].` : left < 0 ? `You’ve promised **${-left} MW**${due ? " more than that" : ""}, so you’re [[short]].` : "It’s all sold, so you’re [[flat]]."}${s.cfd ? ` The CfD farm gets **£${s.cfd}** whatever happens, so it’s covered already.` : ""}`}
        </Rich>
      </p>
      <p className="mt-3 font-bold">What you’d earn over the winter</p>
      <dl
        aria-label="What a change in the price would do"
        className="mt-1.5 grid grid-cols-2 gap-2"
      >
        {[-MOVE, MOVE].map((move) => {
          const change = (open(s) * hoursLeft(s.day) * move) / 1e6;
          return (
            <div key={move} className="rounded-xl bg-soft px-3 py-2">
              <dt className="text-[15px]">
                If it {move < 0 ? "falls" : "rises"} £{MOVE}
              </dt>
              <dd
                className={cn(
                  "display text-xl tabular-nums",
                  change <= -0.05 ? "text-bad" : change >= 0.05 && "text-good",
                )}
              >
                {Math.abs(change) < 0.05 ? "No change" : inMillions(change, true)}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/** Within this many MW of having sold it all, there's nothing to put right */
const NEAR = 5;
const RULE = [
  {
    is: "long",
    name: "You’ve power to spare",
    high: "Sell more",
    low: "Sell only what Ruth wants",
  },
  {
    is: "short",
    name: "You’ve promised too much",
    high: "Buy enough to get to 100%",
    low: "Buy, and maybe a bit extra",
  },
] as const;

/** Whether to buy or sell. What you've got comes first, and the price second. */
function Which({ s, from }: { s: Kingsley; from: number }) {
  const left = open(s);
  const at = Math.abs(left) <= NEAR ? null : left > 0 ? "long" : "short";
  const past = year(s.seed).slice(from, s.day + 1);
  const usual = past.reduce((n, d) => n + d.winter, 0) / past.length;
  return (
    <details className="mb-4 rounded-xl bg-soft px-4 py-3">
      <summary className="cursor-pointer font-bold">Should I buy or sell?</summary>
      <p className="mt-2">Look at what you’ve got first, and the price second.</p>
      <table className="mt-2 w-full border-separate border-spacing-0 text-left text-[15px] leading-snug">
        <thead>
          <tr>
            <th aria-label="What you’ve got" />
            <th scope="col" className="px-2 pb-1 align-bottom">
              Price looks high
            </th>
            <th scope="col" className="px-2 pb-1 align-bottom">
              Price looks low
            </th>
          </tr>
        </thead>
        <tbody>
          {RULE.map((r) => (
            <tr
              key={r.is}
              aria-current={at === r.is || undefined}
              className={cn("align-top", at === r.is && "bg-card")}
            >
              <th scope="row" className="w-[36%] rounded-l-lg border-t border-edge p-2">
                {r.name}
                {at === r.is && (
                  <span className="block font-semibold text-good">That’s you now</span>
                )}
              </th>
              <td className="border-t border-edge p-2">{r.high}</td>
              <td className="rounded-r-lg border-t border-edge p-2">{r.low}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {at === null && (
        <p className="mt-2">
          You’ve promised about as much as you’ll have, so there’s nothing you need to do.
        </p>
      )}
      <p className="mt-2 text-[15px]">
        {past.length > 14 &&
          `It’s £${Math.round(today(s).winter)} now, and it’s averaged £${Math.round(usual)} lately. `}
        A low price can always go lower, and a high one higher.
      </p>
    </details>
  );
}

/** What the deals do to the bank balance between now and the winter, which isn't what they'll earn. */
function Cash({ s }: { s: Kingsley }) {
  if (!s.sold) {
    return (
      <div className="mt-4 rounded-xl bg-soft px-4 py-3">
        <h3 className="font-bold">What it does to your cash</h3>
        <p className="mt-1">
          Nothing today. After that, the exchange settles up with you each night as the price moves,
          until the power’s delivered.
        </p>
        <ShowMe id="variationmargin">Show me how that works</ShowMe>
      </div>
    );
  }
  const sold = s.sold > 0;
  const gain = soldGain(s);
  const tight = s.cash < cushion(s);
  const pound = money(swing(s, 1) * 1e6);
  return (
    <div className="mt-4 rounded-xl bg-soft px-4 py-3">
      <h3 className="font-bold">What it’s doing to your cash</h3>
      <p className="mt-1">
        You don’t get the money for a deal on the day. The exchange settles up with you each night
        instead, for as long as you hold it.
      </p>
      <dl className="mt-2 grid grid-cols-2 gap-2">
        {[-1, 1].map((way) => {
          const get = sold === way < 0;
          return (
            <div key={way} className="rounded-lg bg-card px-3 py-2">
              <dt className="text-[15px]">Each £1 it {way < 0 ? "falls" : "rises"}</dt>
              <dd className={cn("font-bold tabular-nums", get ? "text-good" : "text-bad")}>
                you {get ? "get" : "pay"} {pound}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-2">
        <Rich>{`You ${sold ? "sold" : "bought"} at **${price(s.soldAt)}** on average, and it’s **${price(today(s).winter)}** now. On what’s still to be delivered, ${Math.abs(gain) < 0.05 ? "you’re about even" : gain > 0 ? `the exchange has paid you **${inMillions(gain)}**` : `you’ve paid the exchange **${inMillions(-gain)}**`} so far.`}</Rich>
      </p>
      {tight && (
        <p className="mt-2 font-semibold text-fair">
          You have {inMillions(s.cash)}, and a £10 move the wrong way would take{" "}
          {inMillions(swing(s, 10))}. That’s cutting it fine.
        </p>
      )}
      <ShowMe id="variationmargin">Show me how that works</ShowMe>
    </div>
  );
}

const SIZES = [10, 20, 50];
const MOVE = 20;

type Props = {
  s: Kingsley;
  set: (next: Kingsley) => void;
  onClose: () => void;
  onBuild: () => void;
  tip?: string;
};

export function TradeSheet({ s, set, onClose, onBuild, tip }: Props) {
  const [why, setWhy] = useState(false);
  const [last, setLast] = useState("");
  const now = today(s);
  const from = Math.max(0, s.day - 90);
  const side = gap(s) / 2;
  const before = s.day < WINTER;
  const buyer = open({ ...s, sold: 0 }) < 0;
  const winter = before ? "Next winter" : "The rest of winter";
  const go = (mw: number) => {
    const at = now.winter - Math.sign(mw) * side;
    const all = inMillions((Math.abs(mw) * hoursLeft(s.day) * at) / 1e6);
    // What dealing against an earlier deal finishes off. It's been paid already, so it's no use looking for it in the bank
    const undone = s.sold * mw < 0 ? soldGain(s) * Math.min(1, Math.abs(mw / s.sold)) : 0;
    const already =
      Math.abs(undone) < 0.05
        ? "No cash moves today."
        : undone > 0
          ? `You made ${inMillions(undone)} on that part, and the exchange has already paid you.`
          : `You lost ${inMillions(-undone)} on that part, and you’ve already paid it.`;
    setLast(
      `${mw > 0 ? `Sold ${mw} MW at ${price(at)}. That fixes about ${all}, to come in over the winter.` : `Bought ${-mw} MW at ${price(at)}, about ${all} over the winter.`} ${already}`,
    );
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
            You make power, so you’re a seller. Sell some of the winter now and that part gets
            today’s price, whatever happens later.{" "}
            <button
              type="button"
              onClick={() => setWhy(true)}
              className="font-semibold underline underline-offset-3"
            >
              Why would I?
            </button>
          </>
        )}
      </p>
      {before && (
        <details className="mt-2">
          <summary className="cursor-pointer py-1 font-semibold">Why only the winter?</summary>
          <p className="mt-1 max-w-[66ch]">
            It’s windier, homes use more, and the price moves about most, so it’s when most is won
            or lost. Summer’s power is sold day by day, at whatever the price is. Real companies
            sell summers ahead too, often years before. Here, one price is plenty to keep an eye on.
          </p>
        </details>
      )}
      {has(s, "desk") ? (
        <>
          <div className="mt-4">
            <Cover s={s} />
          </div>
          <Which s={s} from={from} />
          <div className="grid grid-cols-2 gap-3">
            {([1, -1] as const).map((way) => (
              <div key={way} className="flex flex-col gap-1.5">
                <p className="font-bold">
                  {way > 0 ? "Sell at" : s.sold > 0 ? "Buy back at" : "Buy at"}{" "}
                  <span className="tabular-nums">{price(now.winter - way * side)}</span>
                </p>
                <div className="flex gap-1.5">
                  {SIZES.map((mw) => (
                    <button
                      key={mw}
                      type="button"
                      disabled={deal(s, way * mw) === s}
                      aria-label={`${way > 0 ? "Sell" : "Buy"} ${mw} MW`}
                      onClick={() => go(way * mw)}
                      className={cn(
                        "min-h-12 flex-1 rounded-lg text-lg font-bold disabled:opacity-40",
                        way > 0 ? "bg-chart text-card" : "border-2 border-chart",
                      )}
                    >
                      {mw}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-1.5 text-[13px] text-muted">
            MW, for every hour of {before ? "next winter" : "what’s left of winter"}.{" "}
            {buyer
              ? "You’d only sell if you’d bought too much."
              : "You’d only buy to undo a sale, or if you’ve promised too much."}
          </p>
          <p aria-live="polite" className="font-semibold not-empty:mt-2">
            {last}
          </p>
          <Cash s={s} />
          <div className="mt-5">
            <LineChart
              name={`${winter}’s price`}
              unit="£/MWh"
              values={year(s.seed)
                .slice(from, s.day + 1)
                .map((d) => d.winter)}
              steps={Math.max(10, s.day - from)}
              stepName="Day"
            />
          </div>
        </>
      ) : (
        <div className="mt-3 rounded-xl bg-soft px-4 py-4">
          <p className="max-w-[60ch]">
            It’s trading at <strong>£{Math.round(now.winter)}</strong> today. You need a trading
            desk before you can deal in any.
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
      {why && (
        <SellAhead
          title="Why sell it now?"
          button="Got it"
          onClose={() => setWhy(false)}
          onGo={() => setWhy(false)}
        />
      )}
    </Sheet>
  );
}
