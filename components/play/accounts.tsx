"use client";

import { Rich, Sheet } from "@/components/rich";
import { Skills, Speaker, inMillions } from "@/components/parts";
import { Share } from "@/components/share";
import { Bar, Go, Quiet } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import { FACILITY, LINES, LINE_KEYS, VAR_LIMIT, covered, draw, endingOf, has, marginFor, monthName, open, profitOf, value, varNow, type Kelpie, type Month } from "@/lib/kelpie/company";
import { record } from "@/lib/kelpie/jobs";
import { FREEZE, dateOf } from "@/lib/kelpie/year";
import { BEST } from "@/lib/stores";
import { pct } from "@/lib/units";

/** A month by where the money came from, then what it did to the cash. */
function Table({ m }: { m: Month }) {
  const rows = LINE_KEYS.filter((k) => Math.abs(m[k]) >= 0.05);
  const profit = profitOf(m);
  const row = (name: string, n: number, bold = false) => (
    <div key={name} className={bold ? "flex justify-between gap-4 border-t-2 border-text py-1.5 font-bold" : "flex justify-between gap-4 py-1"}>
      <dt>
        <Rich>{name}</Rich>
      </dt>
      <dd className="tabular-nums">{inMillions(n, true)}</dd>
    </div>
  );
  return (
    <dl>
      {rows.map((k) => row(LINES[k], m[k]))}
      {row("Profit", profit, true)}
      {Math.abs(m.spent) >= 0.05 && row("Building and hiring", m.spent)}
      {Math.abs(m.margin) >= 0.05 && row("[[variationmargin|Margin]] and loans", m.margin)}
      {row("Change in cash", profit + m.spent + m.margin, true)}
    </dl>
  );
}

function ruthSays(s: Kelpie, m: Month): string {
  const profit = profitOf(m);
  if (s.day >= FREEZE) return "The forecast’s awful. Get some sleep tonight, because you won’t tomorrow.";
  if (s.trust < 25) return "I’m getting letters about you. If people stop trusting us, I’ll have to run this place myself. Answer your desk.";
  if (s.cash < 4) return "We’re nearly out of cash. Don’t spend another penny until some comes in.";
  if (m.margin < -3) return "We made a profit, more or less, and we’ve got less money than before. That’s margin on the hedges. Keep something back for it.";
  if (s.farms === 1) return "One wind farm won’t pay for this office. Build another as soon as you can.";
  if (!has(s, "desk")) return "Every penny we make depends on the price on the day. I’d like someone to do something about that.";
  if (covered(s) > 1.05) return "You’ve promised more wind than we’ll have. If the price goes up, that’s our problem.";
  if (s.day > 120 && covered(s) < 0.35) return "Winter’s coming and we’ve sold hardly any of it. What if the price falls?";
  if (!has(s, "office")) return "Who’s checking these deals? Nobody seems to know.";
  if (!has(s, "risk")) return "How much could we lose in a bad week? You ought to have someone who can tell me.";
  if (!has(s, "board") && s.day > 200) return "I’d like to talk to the banks before the winter gets going. We’ll need somewhere to put them.";
  if (s.cash > 18) return "That’s a lot of money sitting still. What are you going to build with it?";
  return profit > 0 ? "That’s a good month. Same again, please." : "We lost money. Have a look at where, and tell me what you’ll do about it.";
}

export function MonthSheet({ s, n, onClose }: { s: Kelpie; n: number; onClose: () => void }) {
  const m = s.months[n];
  if (!m) return null;
  return (
    <Sheet title={`${monthName(n)} at Kelpie`} onClose={onClose}>
      <Table m={m} />
      <Speaker who="ruth" className="mt-5" />
      <p className="mt-2 text-[17px]">“{ruthSays(s, m)}”</p>
      <Go className="mt-5 w-full" onClick={onClose}>
        {n < 10 ? `On to ${monthName(n + 1)}` : "See how it ended"}
      </Go>
    </Sheet>
  );
}

export function AccountsSheet({ s, set, onClose }: { s: Kelpie; set: (next: Kelpie) => void; onClose: () => void }) {
  const risk = varNow(s);
  const jump = marginFor(s, 80);
  const tone = risk > VAR_LIMIT ? "bad" : risk > VAR_LIMIT * 0.8 ? "fair" : "good";
  return (
    <Sheet title="Accounts" onClose={onClose}>
      <h3 className="display text-xl">This month so far</h3>
      <div className="mt-1">
        <Table m={s.month} />
      </div>
      <h3 className="display mt-6 text-xl">What could go wrong</h3>
      {has(s, "risk") ? (
        <div className="mt-2">
          <p className="mb-2 flex justify-between gap-4">
            <span>
              <Rich>[[var|Value at Risk]]</Rich>
            </span>
            <span className="font-bold tabular-nums">
              £{risk.toFixed(1)}m of £{VAR_LIMIT}m
            </span>
          </p>
          <Bar share={risk / VAR_LIMIT} tone={tone} label={`VaR is ${pct(risk / VAR_LIMIT)} of its limit`} />
          <p className="mt-2 text-[15px]">
            {open(s) > 0 ? `${Math.round(open(s))} MW of winter wind has no price on it, so a fall would hurt.` : `You’re ${Math.round(-open(s))} MW over what the wind should make, so a rise would hurt.`} One day in twenty should be worse than this.
          </p>
        </div>
      ) : (
        <p className="mt-1">Nobody’s working it out. That’s what a risk team’s for.</p>
      )}
      {has(s, "stress") && (
        <p className="mt-3 rounded-xl bg-soft px-4 py-3">
          <strong>Stress test: </strong>
          {jump > 0 ? `if winter jumped £80 in a few days, the exchange would want ${inMillions(jump)}. You have ${inMillions(s.cash)}${has(s, "facility") && !s.loan ? ` and a £${FACILITY}m bank facility` : ""}. ${jump > s.cash + (has(s, "facility") && !s.loan ? FACILITY : 0) ? "That would finish you." : "You’d get through it."}` : "nothing’s sold ahead, so a jump in the price wouldn’t cost you any margin."}
        </p>
      )}
      {has(s, "facility") && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-soft px-4 py-3">
          <p className="mr-auto">
            <strong>Bank facility: </strong>
            {s.loan ? `£${s.loan}m drawn` : `£${FACILITY}m, ready when you need it`}
          </p>
          {!s.loan && <Quiet onClick={() => set(draw(s))}>Draw it</Quiet>}
        </div>
      )}
      {s.months.length > 0 && (
        <>
          <h3 className="display mt-6 text-xl">Month by month</h3>
          <ul className="mt-1">
            {s.months.map((m, i) => (
              <li key={monthName(i)} className="flex justify-between gap-4 py-1">
                <span>{monthName(i)}</span>
                <span className="font-semibold tabular-nums">{inMillions(profitOf(m), true)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className="display mt-6 text-xl">News</h3>
      <ul className="mt-1 flex flex-col gap-1.5 text-[15px]">
        {s.news.map((n) => (
          <li key={`${n.day}${n.text}`}>{n.text}</li>
        ))}
      </ul>
    </Sheet>
  );
}

/** What to tell people about it. */
const boast = (s: Kelpie) =>
  s.over === "done"
    ? `I ran a made-up power company for a year in Spark Spread, and it’s worth £${Math.round(value(s))}m. Can you beat that?`
    : `I ran a made-up power company in Spark Spread and ${s.over === "sold" ? "it went bust" : "got sacked"} on ${dateOf(s.day)}. Can you get it through the winter?`;

export function EndSheet({ s, kept, onAgain, onBack, onClose }: { s: Kelpie; kept: Kelpie | null; onAgain: () => void; onBack: () => void; onClose: () => void }) {
  const { title, text } = endingOf(s);
  const { value: best } = useStored(BEST);
  const { count, tally } = record(s);
  const worth = s.over === "done" ? Math.round(value(s)) : 0;
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="text-[17px]">{text}</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-soft px-4 py-3">
        {[
          ["Kelpie’s worth", s.over === "done" ? `£${worth}m` : "Not much"],
          ["Your best", best ? `£${best}m` : "–"],
          ["Profit", inMillions(Math.round(s.profit))],
          ["Trust", String(Math.round(s.trust))],
        ].map(([name, is]) => (
          <div key={name}>
            <dt className="text-[15px]">{name}</dt>
            <dd className="display text-2xl tabular-nums">{is}</dd>
          </div>
        ))}
      </dl>
      {count > 0 && (
        <div className="mt-5">
          <h3 className="display mb-2 text-xl">How you did on {count === 1 ? "one job" : `${count} jobs`}</h3>
          <Skills tally={tally} />
        </div>
      )}
      <div className="mt-6 flex flex-col gap-2">
        {s.over !== "done" && kept && <Go onClick={onBack}>Go back to 1 {monthName(kept.months.length)}</Go>}
        {s.over === "done" ? <Go onClick={onAgain}>Another year, with different weather</Go> : <Quiet onClick={onAgain}>Start again from April</Quiet>}
        <Share text={boast(s)} />
      </div>
    </Sheet>
  );
}
