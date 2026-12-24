"use client";

import { Rich, Sheet } from "@/components/rich";
import { Skills, Speaker, inMillions } from "@/components/parts";
import { Share } from "@/components/share";
import { Trophy } from "lucide-react";
import { Bar, Go, Quiet } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import { awardsOf } from "@/lib/kingsley/awards";
import { FACILITY, LINES, LINE_KEYS, VAR_LIMIT, covered, draw, endingOf, good, has, isLast, marginFor, monthName, open, profitOf, value, varNow, type Kingsley, type Month } from "@/lib/kingsley/company";
import { linkTo } from "@/lib/kingsley/challenge";
import { record } from "@/lib/kingsley/jobs";
import { RIVAL, RIVAL_IN_FULL, rivalWorth } from "@/lib/kingsley/rival";
import { FREEZE, dateOf } from "@/lib/kingsley/year";
import { BEST } from "@/lib/stores";
import { num, pct } from "@/lib/units";

/** A month by where the money came from, then what it did to the cash. */
function Table({ m }: { m: Month }) {
  const rows = LINE_KEYS.filter((k) => Math.abs(m[k]) >= 0.05);
  const profit = profitOf(m);
  const row = (name: string, n: number, bold = false) => (
    <div key={name} className={bold ? "flex justify-between gap-4 border-t-2 border-text py-1.5 font-bold" : "flex justify-between gap-4 py-1"}>
      <dt>
        <Rich>{name}</Rich>
      </dt>
      <dd className="shrink-0 whitespace-nowrap tabular-nums">{inMillions(n, true)}</dd>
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

function ruthSays(s: Kingsley, m: Month): string {
  const profit = profitOf(m);
  if (s.day >= FREEZE) return "The forecast’s awful. Get some sleep tonight, because you won’t tomorrow.";
  if (s.trust < 25) return "I’m getting letters about you. If people stop trusting us, I’ll have to run this place myself. Answer your desk.";
  if (s.cash < 4) return "We’re nearly out of cash. Don’t spend another penny until some comes in.";
  if (m.margin < -3) return "We made a profit, more or less, and we’ve got less money than before. That’s margin on the hedges. Keep something back for it.";
  if (!s.farms) return "Every bit of power our homes use, we’ve had to buy. A wind farm of our own would change that.";
  if (s.farms === 1) return "That wind farm’s doing us proud. Build another as soon as you can, and give it some company.";
  if (!has(s, "desk")) return "Every penny we make depends on the price on the day. I’d like someone to do something about that.";
  if (covered(s) > 1.05) return "You’ve promised more power than we’ll have. If the price goes up, that’s our problem.";
  if (s.day > 120 && covered(s) < 0.35) return "Winter’s coming and we’ve sold hardly any of it. What if the price falls?";
  if (!has(s, "office")) return "Who’s checking these deals? Nobody seems to know.";
  if (!has(s, "risk")) return "How much could we lose in a bad week? You ought to have someone who can tell me.";
  if (!has(s, "board") && s.day > 200) return "I’d like to talk to the banks before the winter gets going. We’ll need somewhere to put them.";
  if (s.cash > 18) return "That’s a lot of money sitting still. What are you going to build with it?";
  return profit > 0 ? "That’s a good month. Same again, please." : "We lost money. Have a look at where, and tell me what you’ll do about it.";
}

export function MonthSheet({ s, n, onClose }: { s: Kingsley; n: number; onClose: () => void }) {
  const m = s.months[n];
  if (!m) return null;
  return (
    <Sheet title={`${monthName(s, n)} at Kingsley`} onClose={onClose}>
      <Table m={m} />
      <Speaker who="ruth" className="mt-5" />
      <p className="mt-2 text-[17px]">“{ruthSays(s, m)}”</p>
      <Go className="mt-5 w-full" onClick={onClose}>
        {isLast(s, n) ? "See how it ended" : `On to ${monthName(s, n + 1)}`}
      </Go>
    </Sheet>
  );
}

export function AccountsSheet({ s, set, onClose }: { s: Kingsley; set: (next: Kingsley) => void; onClose: () => void }) {
  const risk = varNow(s);
  const jump = marginFor(s, 80);
  const tone = risk > VAR_LIMIT ? "bad" : risk > VAR_LIMIT * 0.8 ? "fair" : "good";
  return (
    <Sheet title="Accounts" onClose={onClose}>
      <h3 className="display text-xl">This month so far</h3>
      <div className="mt-1">
        <Table m={s.month} />
      </div>
      <Rivals s={s} />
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
            {open(s) > 0 ? `${Math.round(open(s))} MW of the winter has no price on it, so a fall would hurt.` : `You’ve promised ${Math.round(-open(s))} MW more than you have coming, so a rise would hurt.`} One day in twenty should be worse than this.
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
              <li key={monthName(s, i)} className="flex justify-between gap-4 py-1">
                <span>{monthName(s, i)}</span>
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

const thousands = (n: number) => num(Math.round(n / 1000) * 1000);

/** The wind farms' own good work, for the end of the year. */
function Good({ s }: { s: Kingsley }) {
  const { homes, co2 } = good(s);
  if (homes < 1000) return null;
  return (
    <p className="mt-4 rounded-xl bg-good-soft px-4 py-3">
      <strong className="display block text-xl text-good">Your wind farms could power {thousands(homes)} homes</strong>
      That’s for a whole year. If a gas plant had made it instead, there’d be {thousands(co2)} more tonnes of CO₂ in the air.
    </p>
  );
}

const ahead = (s: Kingsley) => Math.round(value(s)) - Math.round(rivalWorth(s));

/** Kingsley beside the other company, as things stand. */
function Rivals({ s }: { s: Kingsley }) {
  const [us, them] = [Math.round(value(s)), Math.round(rivalWorth(s))];
  const most = Math.max(us, them);
  const by = Math.abs(ahead(s));
  return (
    <section>
      <h3 className="display mt-6 text-xl">Who’s ahead</h3>
      <dl className="mt-1 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
        {[
          { name: "Kingsley Power", is: us, fill: "bg-chart" },
          { name: RIVAL_IN_FULL, is: them, fill: "bg-muted" },
        ].map((c) => (
          <div key={c.name} className="contents">
            <dt>{c.name}</dt>
            <dd aria-hidden className="h-3 rounded-full bg-soft">
              <div className={`h-full rounded-full ${c.fill}`} style={{ width: `${(c.is / most) * 100}%` }} />
            </dd>
            <dd className="text-right font-bold tabular-nums">£{c.is}m</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-[15px]">{by === 0 ? "Neck and neck." : ahead(s) > 0 ? `You’re worth £${by}m more than they are.` : `They’re worth £${by}m more than you are.`} It counts cash, what’s been built, homes and trust.</p>
    </section>
  );
}

/** What to tell people about it. */
function boast(s: Kingsley) {
  const [award] = awardsOf(s);
  if (s.over !== "done") return `I ran a made-up power company in Spark Spread and ${s.over === "sold" ? "it went bust" : "got sacked"} on ${dateOf(s.day)}. They gave me an award for it: “${award.name}”. Same weather, same prices: can you get it through the winter?`;
  const { homes } = good(s);
  return `My made-up power company in Spark Spread is worth £${Math.round(value(s))}m${homes >= 1000 ? `, and its wind farms could power ${thousands(homes)} homes` : ""}. I also won “${award.name}”. Same weather, same prices: can you beat that?`;
}

/** How it compares with the score they were sent, or else with the company down the road. */
function against(s: Kingsley) {
  const worth = Math.round(value(s));
  if (s.beat !== undefined) return worth > s.beat ? `You were sent £${s.beat}m to beat, and you beat it by £${worth - s.beat}m!` : worth === s.beat ? `You were sent £${s.beat}m to beat, and that’s exactly what you got.` : `You were sent £${s.beat}m to beat, and you were £${s.beat - worth}m short. It’s the same weather every time, so have another go.`;
  const by = ahead(s);
  return by > 0 ? `You finished £${by}m ahead of ${RIVAL}.` : by < 0 ? `${RIVAL} finished £${-by}m ahead of you.` : `You and ${RIVAL} finished dead level.`;
}

export function EndSheet({ s, kept, onAgain, onBack, onNote, onClose }: { s: Kingsley; kept: Kingsley | null; onAgain: () => void; onBack: () => void; onNote?: () => void; onClose: () => void }) {
  const { title, text } = endingOf(s);
  const { value: all } = useStored(BEST);
  const { count, tally } = record(s);
  const done = s.over === "done";
  const best = all[s.start ?? "wind"];
  const back = !done && kept;
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="text-[17px]">{text}</p>
      {done && <p className="mt-3 text-[17px] font-bold">{against(s)}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-soft px-4 py-3">
        {[
          ["Kingsley’s worth", done ? `£${Math.round(value(s))}m` : "Not much"],
          [`${RIVAL}’s`, `£${Math.round(rivalWorth(s))}m`],
          ["Your best", best ? `£${best}m` : "–"],
          ["Trust", String(Math.round(s.trust))],
        ].map(([name, is]) => (
          <div key={name}>
            <dt className="text-[15px]">{name}</dt>
            <dd className="display text-2xl tabular-nums">{is}</dd>
          </div>
        ))}
      </dl>
      <section className="mt-5">
        <h3 className="display text-xl">The office awards</h3>
        <ul className="mt-2 flex flex-col gap-2">
          {awardsOf(s).map((a) => (
            <li key={a.name} className="flex gap-3 rounded-xl bg-soft px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sun text-ink">
                <Trophy className="size-5" aria-hidden />
              </span>
              <p>
                <strong className="display block text-lg">{a.name}</strong>
                {a.why}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <Good s={s} />
      {count > 0 && (
        <div className="mt-5">
          <h3 className="display mb-2 text-xl">How you did on {count === 1 ? "one job" : `${count} jobs`}</h3>
          <Skills tally={tally} />
        </div>
      )}
      <div className="mt-6 flex flex-col gap-2">
        {back && <Go onClick={onBack}>Go back to 1 {monthName(back, back.months.length)}</Go>}
        <Share text={boast(s)} url={linkTo(s)} />
        {back ? <Quiet onClick={onAgain}>Start a new company</Quiet> : <Go onClick={onAgain}>Play again</Go>}
        {onNote && <Quiet onClick={onNote}>Tell me what you think</Quiet>}
      </div>
    </Sheet>
  );
}
