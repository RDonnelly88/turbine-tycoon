import type { ReactNode } from "react";

import { Speaker } from "@/components/parts";
import { Rich, Sheet } from "@/components/rich";
import { Go, Quiet, type Tone } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  NOTHING,
  SACKED,
  VAR_LIMIT,
  badDay,
  covered,
  cushion,
  has,
  least,
  lenders,
  moragLooks,
  open,
  putRight,
  ruthLooks,
  stillDay,
  value,
  varNow,
  wellCovered,
  type Kingsley,
} from "@/lib/kingsley/company";
import { readiness } from "@/lib/kingsley/freeze";
import { startOf } from "@/lib/kingsley/starts";
import { DAYS, dateOf, hoursLeft } from "@/lib/kingsley/year";
import { inMillions, num, pct, price } from "@/lib/units";

const inLimit = (s: Kingsley) => varNow(s) <= VAR_LIMIT;

/** The deal that would do it, in words. */
function deal(s: Kingsley, right: (s: Kingsley) => boolean, so: string) {
  const mw = putRight(s, right);
  if (!has(s, "desk"))
    return `You’ll need a trading desk before you can ${open(s) > 0 ? "sell" : "buy"} any of it.`;
  if (mw === null) return "That’s more than a deal can fix. Building a wind farm would help.";
  return `**${mw > 0 ? "Sell" : "Buy"} ${Math.abs(mw)} MW** in Trade ${so}.`;
}

/** Where they are against what Ruth will want the next time she looks. Nothing once she's finished for the winter. */
export function ruthWants(s: Kingsley): { text: string; fine: boolean; low: number } | null {
  const day = ruthLooks(s.day);
  if (day === null) return null;
  const fine = wellCovered(s, day);
  return {
    fine,
    low: least(day),
    text: `Ruth checks on **${dateOf(day)}**, and wants **${pct(least(day))} to 100%**. ${fine ? "You’re there." : deal(s, (x) => wellCovered(x, day), "by then, or it’ll cost you 3 trust")}`,
  };
}

/** What to do about the VaR, and when it's next looked at. */
export function moragWants(s: Kingsley): string {
  const day = moragLooks(s.day);
  const next =
    day === null
      ? ""
      : ` Morag next checks on **${dateOf(day)}**${inLimit(s) ? "." : ", and it’ll cost you 1 trust if you’re still over."}`;
  return `${inLimit(s) ? "You’re inside the limit." : deal(s, inLimit, "to get back under the limit")}${next}`;
}

const Said = ({ children }: { children: string }) => (
  <p>
    <Rich>{children}</Rich>
  </p>
);

/** Ruth's rule: once to explain it, and again as a reminder for anyone who's paid for one. */
export function CoverSheet({
  s,
  again,
  onClose,
  onTrade,
}: {
  s: Kingsley;
  again?: boolean;
  onClose: () => void;
  onTrade: () => void;
}) {
  const wants = ruthWants(s);
  return (
    <Sheet
      title={again ? "Ruth checks in a week" : "How much of the winter’s covered?"}
      onClose={onClose}
    >
      <Speaker who="ruth" />
      <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
        {!again && (
          <>
            <Said>
              {
                "“The banks have started asking me about the winter. On the first of each month I’ll look at how much of its power is **covered**. That means it’s been sold ahead or promised to homes.”"
              }
            </Said>
            <Said>
              {
                "“Too little, and a fall in the price could sink us. More than 100%, and we’ve promised power we won’t have. I’ll want a bit more covered each month, up to 60% by October.”"
              }
            </Said>
            {s.farms > 0 && (
              <Said>{`“Get it right and it pays. Lenders like knowing what we’ll earn, so each month they’ll take **£${lenders(s)}m** off the payments on every wind farm.”`}</Said>
            )}
          </>
        )}
        <div
          className={cn("rounded-xl px-4 py-3", wants?.fine === false ? "bg-fair-soft" : "bg-soft")}
        >
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-bold">Covered so far</span>
            <span className="display text-2xl tabular-nums">
              {covered(s) >= NOTHING ? "Far too much" : pct(covered(s))}
            </span>
          </p>
          {wants && <Said>{wants.text}</Said>}
        </div>
        {!again && <p>It’s always at the top of Trade, so you won’t need to remember it.</p>}
      </div>
      <Buttons
        onTrade={wants?.fine === false && has(s, "desk") ? onTrade : undefined}
        onClose={onClose}
      />
    </Sheet>
  );
}

/** Morag's rule, worked through with the player's own winter. */
export function VarSheet({
  s,
  onClose,
  onTrade,
}: {
  s: Kingsley;
  onClose: () => void;
  onTrade: () => void;
}) {
  const left = Math.round(open(s));
  const [mw, way, does] = [Math.abs(left), left > 0 ? "falls" : "rises", left > 0 ? "sell" : "buy"];
  const after = [20, 50]
    .filter((n) => n < mw)
    .map((n) => ({ n, risk: varNow({ ...s, sold: s.sold + Math.sign(left) * n }) }));
  return (
    <Sheet title="How much could you lose?" onClose={onClose}>
      <Speaker who="morag" />
      <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
        <p>
          “Morag Hardie, risk. Dev does the sums and I do the worrying. We tell you what you could
          lose, before you lose it.”
        </p>
        <Said>{`“You’ve **${mw} MW** of the winter ${left < 0 ? "promised that you haven’t got" : "with no price on it yet"}. On a bad day the price ${way} about **${price(badDay(s))}**. So here’s what one bad day would cost you.”`}</Said>
        <dl className="rounded-xl bg-soft px-4 py-3 tabular-nums">
          {[
            [left < 0 ? "Promised, but not covered" : "Not sold yet", `${mw} MW`],
            ["Hours of winter left", `× ${num(hoursLeft(s.day))}`],
            ["A bad day", `× ${price(badDay(s))}`],
          ].map(([name, is]) => (
            <div key={name} className="flex justify-between gap-3">
              <dt>{name}</dt>
              <dd>{is}</dd>
            </div>
          ))}
          <div className="mt-1.5 flex items-baseline justify-between gap-3 border-t border-edge pt-1.5 font-bold">
            <dt>You’d lose</dt>
            <dd className="display text-2xl">£{varNow(s).toFixed(1)}m</dd>
          </div>
        </dl>
        <Said>{`“That’s your [[var|Value at Risk]], or **VaR**. It isn’t the most you could lose, as about one day in twenty will be worse. Keep it under **£${VAR_LIMIT}m**. I check every fortnight, and it costs you 1 trust if you’re over.”`}</Said>
      </div>
      {after.length > 0 && (
        <>
          <h3 className="display mt-5 text-xl">
            {left > 0 ? "Sell some and it shrinks" : "Buy some and it shrinks"}
          </h3>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            {after.map(({ n, risk }) => (
              <div key={n} className="rounded-xl bg-soft px-3 py-2">
                <dt className="text-[15px]">
                  If you {does} {n} MW
                </dt>
                <dd className="display text-xl tabular-nums">£{risk.toFixed(1)}m</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <p className="mt-4 max-w-[66ch]">
        <Rich>
          {
            "The catch is cash. The more you’ve dealt ahead, the more the [[variationmargin|exchange]] can ask for when the price goes the other way. So it’s a balance, and you don’t need to get VaR down to nothing."
          }
        </Rich>
      </p>
      <p className="mt-3 max-w-[66ch] rounded-xl bg-soft px-4 py-3">
        <Rich>{moragWants(s)}</Rich>
      </p>
      <Buttons onTrade={!inLimit(s) && has(s, "desk") ? onTrade : undefined} onClose={onClose} />
    </Sheet>
  );
}

const Buttons = ({ onTrade, onClose }: { onTrade?: () => void; onClose: () => void }) => (
  <div className="mt-5 flex flex-col gap-2">
    {onTrade && <Go onClick={onTrade}>Open Trade</Go>}
    {onTrade ? (
      <Quiet onClick={onClose}>Back to work</Quiet>
    ) : (
      <Go onClick={onClose}>Back to work</Go>
    )}
  </div>
);

const TONE = {
  good: "bg-good-soft text-good",
  fair: "bg-fair-soft text-fair",
  bad: "bg-bad-soft text-bad",
};

function Rule({
  name,
  now,
  tone,
  children,
}: {
  name: string;
  /** How it's going, in a word or two */ now?: string;
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <li className="border-t border-edge py-4 first:border-0 first:pt-0">
      <div className="flex items-start justify-between gap-3">
        <h3 className="display text-xl">{name}</h3>
        {now && (
          <span
            className={cn(
              "mt-0.5 shrink-0 rounded-full px-2.5 py-0.5 text-[15px] font-bold whitespace-nowrap tabular-nums",
              tone ? TONE[tone] : "bg-soft",
            )}
          >
            {now}
          </span>
        )}
      </div>
      <div className="mt-1 flex max-w-[66ch] flex-col gap-1.5">{children}</div>
    </li>
  );
}

/** Everything they're judged on, how it's going, and what happens if it goes wrong. */
export function RulesSheet({ s, onClose }: { s: Kingsley; onClose: () => void }) {
  const wants = ruthWants(s);
  const risk = varNow(s);
  const ready = stillDay(s).short;
  return (
    <Sheet title="The rules" onClose={onClose}>
      <ol>
        <Rule
          name="Don’t run out of cash"
          now={inMillions(s.cash)}
          tone={s.cash < cushion(s) ? "bad" : "good"}
        >
          <Said>{`${s.flags.includes("rescued") ? `Ruth’s bailed you out once${s.ruth ? `, and you owe her **£${s.ruth}m**` : ""}. Go below nothing again and **the game’s over**.` : "Go below nothing and Ruth will lend you some, **but only once**. After that, **the game’s over**."} Keep about **${inMillions(cushion(s))}** back, for two weeks’ costs and a £10 move in the price.`}</Said>
        </Rule>
        <Rule
          name="Keep people’s trust"
          now={String(Math.round(s.trust))}
          tone={s.trust < 25 ? "bad" : s.trust < 45 ? "fair" : "good"}
        >
          <Said>{`Fall below **${SACKED}** and **Ruth takes the keys back**. It goes up when you help people well. It goes down when you get things wrong or leave a yellow bubble too long. You need it to supply more homes, too.`}</Said>
        </Rule>
        <Rule
          name="Cover enough of the winter, but not too much"
          now={
            !wants || !has(s, "desk")
              ? undefined
              : covered(s) >= NOTHING
                ? "Too much"
                : pct(covered(s))
          }
          tone={wants?.fine ? "good" : "fair"}
        >
          <p>
            Covered means sold ahead or promised to homes. Too little and a fall in the price hurts.
            Over 100% and you’ve promised power you won’t have. Get it right on the day Ruth checks
            and the lenders take £{lenders(s)}m off that month’s payments for each wind farm.
          </p>
          <Said>
            {!wants
              ? "Ruth’s finished checking for this winter."
              : has(s, "desk")
                ? wants.text
                : "Ruth starts checking once you’ve a trading desk. It costs you 3 trust each time you’re outside what she wants."}
          </Said>
        </Rule>
        <Rule
          name="Don’t bet too much on the price"
          now={has(s, "risk") ? `£${risk.toFixed(1)}m of £${VAR_LIMIT}m` : undefined}
          tone={risk > VAR_LIMIT ? "bad" : risk > VAR_LIMIT * 0.8 ? "fair" : "good"}
        >
          <Said>{`[[var|Value at Risk]], or VaR, is what one bad day for the price would cost you. The more of the winter that’s neither sold nor bought, the bigger it is.`}</Said>
          <Said>
            {has(s, "risk")
              ? moragWants(s)
              : `Nobody’s counting it yet. Once you’ve a risk team, the limit’s £${VAR_LIMIT}m, and it costs you 1 trust each fortnight that you’re over.`}
          </Said>
        </Rule>
        <Rule
          name="Be ready for a still, freezing day"
          now={s.cold ? undefined : ready > 0 ? `${num(ready)} MW short` : "Ready"}
          tone={ready > 0 ? "fair" : "good"}
        >
          <Said>
            {s.cold
              ? "You’ve had it. It’s in the results, with what it cost."
              : `${readiness(s)} There’s a freeze most winters. From October you can get one thing ready for it each month.`}
          </Said>
        </Rule>
        <Rule name="Get to the end of February" now={`£${Math.round(value(s))}m`}>
          <Said>{`You have **${DAYS - s.day} days** to go. Your score’s what Kingsley’s worth: its cash less any loan, what you’ve built, your homes and your trust. For a good ending, finish on **£${startOf(s).best}m** with trust of **75**. There’s a better one at **£${startOf(s).legend}m**, and hardly anyone gets it.`}</Said>
        </Rule>
      </ol>
      <Go className="mt-2 w-full" onClick={onClose}>
        Back to work
      </Go>
    </Sheet>
  );
}
