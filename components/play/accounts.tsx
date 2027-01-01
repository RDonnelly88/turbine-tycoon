"use client";

import { Trophy } from "lucide-react";

import { Skills, Speaker } from "@/components/parts";
import { FreezeStory } from "@/components/play/freeze";
import { moragWants } from "@/components/play/rules";
import { Rich, Sheet, ShowMe } from "@/components/rich";
import { Share } from "@/components/share";
import { Bar, Go, Quiet } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import { awardsOf } from "@/lib/kingsley/awards";
import { linkTo } from "@/lib/kingsley/challenge";
import {
  FACILITY,
  LINES,
  LINE_KEYS,
  TARIFF,
  VAR_LIMIT,
  canRepay,
  changeOf,
  covered,
  cushion,
  dealsCash,
  draw,
  endingOf,
  good,
  has,
  homesMw,
  isLast,
  marginFor,
  monthName,
  open,
  profitOf,
  repay,
  runningOf,
  swing,
  today,
  value,
  varNow,
  type Kingsley,
  type Month,
} from "@/lib/kingsley/company";
import { record } from "@/lib/kingsley/jobs";
import { RIVAL, RIVAL_IN_FULL, rivalWorth } from "@/lib/kingsley/rival";
import { FREEZE, dateOf } from "@/lib/kingsley/year";
import { BEST } from "@/lib/stores";
import { inMillions, money, num, pct } from "@/lib/units";

/** The month's cash in a sentence, with whatever moved it most. */
function story(m: Month) {
  const [change, running, deals] = [changeOf(m), runningOf(m), dealsCash(m)];
  const loans = m.loans ?? 0;
  const parts = [
    Math.abs(running) >= 0.05 &&
      (running > 0
        ? `the business brought in ${inMillions(running)}`
        : `the business cost ${inMillions(-running)} more than it earned`),
    Math.abs(deals) >= 0.05 &&
      (deals > 0
        ? `the exchange paid you ${inMillions(deals)} on your winter deals`
        : `the exchange took ${inMillions(-deals)} on your winter deals`),
    m.spent <= -0.05 && `you spent ${inMillions(-m.spent)} on building and hiring`,
    Math.abs(loans) >= 0.05 &&
      (loans > 0
        ? `you borrowed ${inMillions(loans)}`
        : `${inMillions(-loans)} went out for other reasons`),
  ].filter((p) => typeof p === "string");
  const said = parts.length
    ? `: ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]}`
    : "";
  return `**${Math.abs(change) < 0.05 ? "Your cash hardly moved" : `Your cash went ${change > 0 ? "up" : "down"} ${inMillions(Math.abs(change))}`}**${said}.`;
}

/** Every penny in and out in a month, and then what that has to do with profit. */
function Table({ m }: { m: Month }) {
  const rows = LINE_KEYS.filter((k) => k !== "hedge" && Math.abs(m[k]) >= 0.05);
  const deals = dealsCash(m);
  const row = (name: string, n: number, bold = false) => (
    <div
      key={name}
      className={
        bold
          ? "flex justify-between gap-4 border-t-2 border-text py-1.5 font-bold"
          : "flex justify-between gap-4 py-1"
      }
    >
      <dt>
        <Rich>{name}</Rich>
      </dt>
      <dd className="shrink-0 whitespace-nowrap tabular-nums">{inMillions(n, true)}</dd>
    </div>
  );
  return (
    <>
      <p className="mb-3 rounded-xl bg-soft px-4 py-3">
        <Rich>{story(m)}</Rich>
      </p>
      <dl>
        {rows.map((k) => row(LINES[k], m[k]))}
        {Math.abs(deals) >= 0.05 && row("[[variationmargin|To and from the exchange]]", deals)}
        {Math.abs(m.spent) >= 0.05 && row("Building and hiring", m.spent)}
        {Math.abs(m.loans ?? 0) >= 0.05 && row("Loans", m.loans ?? 0)}
        {row("Change in cash", changeOf(m), true)}
      </dl>
      <p className="mt-1 text-[15px]">
        <Rich>
          {`**Profit was ${inMillions(profitOf(m))}.** ${m.spent <= -0.05 ? "That leaves out building, as you still own what you built. " : ""}${Math.abs(m.hedge) >= 0.05 ? `It counts ${inMillions(m.hedge, true)} from winter deals that finished this month. The cash for those came or went earlier, a bit each night.` : Math.abs(m.margin) >= 0.05 ? "It leaves out the exchange too, until those deals are finished." : ""}`}
        </Rich>
      </p>
    </>
  );
}

/** What the CfD's doing today. */
function Contract({ s }: { s: Kingsley }) {
  if (!s.cfd) return null;
  const { power } = today(s);
  const gap = Math.round(power) - s.cfd;
  return (
    <>
      <h3 className="display mt-6 text-xl">Your CfD</h3>
      <p className="mt-1">
        <Rich>{`One of your wind farms gets **£${s.cfd}** a MWh, whatever power costs. It’s **£${Math.round(power)}** today, so ${gap > 0 ? `it **pays back £${gap}** on each MWh, which goes towards people’s bills` : gap < 0 ? `it’s **topped up by £${-gap}** on each MWh` : "nobody owes anybody anything"}. Its winter’s covered already, so you don’t need to sell it ahead.`}</Rich>
      </p>
    </>
  );
}

/** What the homes are making today, and why. */
function Homes({ s }: { s: Kingsley }) {
  if (!s.homes) return null;
  const { need, power } = today(s);
  const mw = homesMw(s, need);
  const made = mw * 24 * (TARIFF - power);
  return (
    <>
      <h3 className="display mt-6 text-xl">Your homes</h3>
      <p className="mt-1">
        <Rich>{`Your **${s.homes * 50},000 homes** are using **${Math.round(mw)} MW** today. They pay you **£${TARIFF}** a MWh and it costs **£${Math.round(power)}**, so you’re ${made < 0 ? "losing" : "making"} about **${money(Math.abs(made))}** on them today. ${s.farms ? "When power’s dear they earn you less, but your wind earns more." : "With no wind of your own, there’s nothing to make up for it when power’s dear."}`}</Rich>
      </p>
      <ShowMe id="supplier">How do homes make money?</ShowMe>
    </>
  );
}

function ruthSays(s: Kingsley, m: Month): string {
  const profit = profitOf(m);
  if (s.day >= FREEZE) {
    return "The forecast’s awful. Get some sleep tonight, because you won’t tomorrow.";
  }
  if (s.trust < 25) {
    return "I’m getting letters about you. If people stop trusting us, I’ll have to run this place myself. Answer your desk.";
  }
  if (s.cash < 4) {
    return `We’re nearly out of cash. ${m.spent < Math.min(-1, dealsCash(m)) ? `It went on building: ${inMillions(-m.spent)} of it this month. ` : dealsCash(m) < -0.5 ? `The exchange had ${inMillions(-dealsCash(m))} of it, as winter power moved against what we’ve dealt. ` : ""}Don’t spend another penny until some comes in.`;
  }
  if (dealsCash(m) < -3) {
    return "We’re doing fine, and we’ve still got less money than before. That’s the exchange, settling up on our winter deals. Keep something back for it.";
  }
  if (!s.farms) {
    return "Every bit of power our homes use, we’ve had to buy. A wind farm of our own would change that.";
  }
  if (s.farms === 1) {
    return "That wind farm’s doing us proud. Build another as soon as you can, and give it some company.";
  }
  if (!has(s, "desk")) {
    return "Every penny we make depends on the price on the day. I’d like someone to do something about that.";
  }
  if (covered(s) > 1.05) {
    return "You’ve promised more power than we’ll have. If the price goes up, that’s our problem.";
  }
  if (s.day > 120 && covered(s) < 0.35) {
    return "Winter’s coming and we’ve sold hardly any of it. What if the price falls?";
  }
  if (!has(s, "office")) return "Who’s checking these deals? Nobody seems to know.";
  if (!has(s, "risk")) {
    return "How much could we lose in a bad week? You ought to have someone who can tell me.";
  }
  if (!has(s, "board") && s.day > 200) {
    return "I’d like to talk to the banks before the winter gets going. We’ll need somewhere to put them.";
  }
  if (s.cash > 18) {
    return "That’s a lot of money sitting still. What are you going to build with it?";
  }
  return profit > 0
    ? "That’s a good month. Same again, please."
    : "We lost money. Have a look at where, and tell me what you’ll do about it.";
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

export function AccountsSheet({
  s,
  set,
  onClose,
}: {
  s: Kingsley;
  set: (next: Kingsley) => void;
  onClose: () => void;
}) {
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
      <Contract s={s} />
      <Homes s={s} />
      <h3 className="display mt-6 text-xl">What could go wrong</h3>
      <h4 className="mt-2 text-lg font-bold">Could you run out of cash?</h4>
      <p className="mt-1">
        <Rich>{`You have **${inMillions(s.cash)}**. ${s.sold ? `If winter power moved £10 the wrong way, the exchange would take **${inMillions(swing(s, 10))}**. ` : "You’ve no winter deals, so the exchange can’t ask you for anything. "}With two weeks’ costs, that makes **${inMillions(cushion(s))}** worth keeping back.${s.ruth ? ` You owe Ruth **£${s.ruth}m**, and you’ll pay it back by yourself once there’s enough.` : ""}`}</Rich>
      </p>
      <h4 className="mt-4 text-lg font-bold">Could your winter be worth less?</h4>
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
          <Bar
            share={risk / VAR_LIMIT}
            tone={tone}
            label={`VaR is ${pct(risk / VAR_LIMIT)} of its limit`}
          />
          <p className="mt-2 text-[15px]">
            {open(s) > 0
              ? `${Math.round(open(s))} MW of the winter has no price on it, so a fall would hurt.`
              : `You’ve promised ${Math.round(-open(s))} MW more than you have coming, so a rise would hurt.`}{" "}
            One day in twenty should be worse than this.
          </p>
          <p className="mt-2 text-[15px]">
            <Rich>{moragWants(s)}</Rich>
          </p>
        </div>
      ) : (
        <p className="mt-1">Nobody’s working it out. That’s what a risk team’s for.</p>
      )}
      {has(s, "stress") && (
        <p className="mt-3 rounded-xl bg-soft px-4 py-3">
          <strong>Stress test: </strong>
          {jump > 0
            ? `if winter jumped £80 in a few days, the exchange would want ${inMillions(jump)}. You have ${inMillions(s.cash)}${has(s, "facility") && !s.loan ? ` and a £${FACILITY}m bank facility` : ""}. ${jump > s.cash + (has(s, "facility") && !s.loan ? FACILITY : 0) ? "That would finish you." : "You’d get through it."}`
            : "nothing’s sold ahead, so a jump in the price wouldn’t cost you any margin."}
        </p>
      )}
      {has(s, "facility") && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-soft px-4 py-3">
          <p className="mr-auto">
            <strong>Bank facility: </strong>
            {s.loan ? `£${s.loan}m drawn` : `£${FACILITY}m, ready when you need it`}
          </p>
          {s.loan ? (
            <Quiet disabled={!canRepay(s)} onClick={() => set(repay(s))}>
              Pay it back
            </Quiet>
          ) : (
            <Quiet onClick={() => set(draw(s))}>Draw it</Quiet>
          )}
          <p className="w-full text-[15px]">
            It’s for getting through a bad week. You can’t build anything big while you owe it.
          </p>
        </div>
      )}
      {s.months.length > 0 && (
        <>
          <h3 className="display mt-6 text-xl">Profit, month by month</h3>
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
      <strong className="display block text-xl text-good">
        Your wind farms could power {thousands(homes)} homes
      </strong>
      That’s for a whole year. If a gas plant had made it instead, there’d be {thousands(co2)} more
      tonnes of CO₂ in the air.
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
              <div
                className={`h-full rounded-full ${c.fill}`}
                style={{ width: `${(c.is / most) * 100}%` }}
              />
            </dd>
            <dd className="text-right font-bold tabular-nums">£{c.is}m</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-[15px]">
        {by === 0
          ? "Neck and neck."
          : ahead(s) > 0
            ? `You’re worth £${by}m more than they are.`
            : `They’re worth £${by}m more than you are.`}{" "}
        It counts cash, what’s been built, homes and trust.
      </p>
    </section>
  );
}

/** What to tell people about it. */
function boast(s: Kingsley) {
  const [award] = awardsOf(s);
  if (s.over !== "done") {
    return `I ran a made-up power company in Turbine Tycoon and ${s.over === "sold" ? "it went bust" : "got sacked"} on ${dateOf(s.day)}. They gave me an award for it: “${award.name}”. Same weather, same prices: can you get it through the winter?`;
  }
  const { homes } = good(s);
  return `My made-up power company in Turbine Tycoon is worth £${Math.round(value(s))}m${homes >= 1000 ? `, and its wind farms could power ${thousands(homes)} homes` : ""}. I also won “${award.name}”. Same weather, same prices: can you beat that?`;
}

/** How it compares with the score they were sent, or else with the company down the road. */
function against(s: Kingsley) {
  const worth = Math.round(value(s));
  if (s.beat !== undefined) {
    return worth > s.beat
      ? `You were sent £${s.beat}m to beat, and you beat it by £${worth - s.beat}m!`
      : worth === s.beat
        ? `You were sent £${s.beat}m to beat, and that’s exactly what you got.`
        : `You were sent £${s.beat}m to beat, and you were £${s.beat - worth}m short. It’s the same weather every time, so have another go.`;
  }
  const by = ahead(s);
  return by > 0
    ? `You finished £${by}m ahead of ${RIVAL}.`
    : by < 0
      ? `${RIVAL} finished £${-by}m ahead of you.`
      : `You and ${RIVAL} finished dead level.`;
}

export function EndSheet({
  s,
  kept,
  onAgain,
  onBack,
  onNote,
  onClose,
}: {
  s: Kingsley;
  kept: Kingsley | null;
  onAgain: () => void;
  onBack: () => void;
  onNote?: () => void;
  onClose: () => void;
}) {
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
      <FreezeStory s={s} />
      <Good s={s} />
      {count > 0 && (
        <div className="mt-5">
          <h3 className="display mb-2 text-xl">
            How you did on {count === 1 ? "one job" : `${count} jobs`}
          </h3>
          <Skills tally={tally} />
        </div>
      )}
      <div className="mt-6 flex flex-col gap-2">
        {back && <Go onClick={onBack}>Go back to 1 {monthName(back, back.months.length)}</Go>}
        <Share text={boast(s)} url={linkTo(s)} />
        {back ? (
          <Quiet onClick={onAgain}>Start a new company</Quiet>
        ) : (
          <Go onClick={onAgain}>Play again</Go>
        )}
        {onNote && <Quiet onClick={onNote}>Tell me what you think</Quiet>}
      </div>
    </Sheet>
  );
}
