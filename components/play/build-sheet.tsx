"use client";

import { Tip } from "@/components/play/coach";
import { Rich, Sheet, ShowMe } from "@/components/rich";
import { Go } from "@/components/ui";
import {
  IDEAS,
  IDEA_KEYS,
  MAX_FARMS,
  MAX_HOMES,
  PARK,
  RATION,
  SEA,
  SEATS,
  TARIFF,
  SEAT_KEYS,
  blocked,
  buy,
  costOf,
  cushion,
  type Buy,
  type Kingsley,
} from "@/lib/kingsley/company";
import { reach } from "@/lib/kingsley/goals";
import { term } from "@/lib/terms";
import { inMillions, num, pct } from "@/lib/units";

const THINGS: { key: Buy; name: string; why: string; count?: (s: Kingsley) => string }[] = [
  {
    key: "farm",
    name: "Wind farm",
    why: "Makes about 50 MW on average, enough for 150,000 homes, and never has to buy any fuel. This is your share of the cost. A lender pays the rest, and you pay them back every day. The last one needs the boardroom.",
    count: (s) => `${s.farms} of ${MAX_FARMS}`,
  },
  {
    key: "homes",
    name: "50,000 homes",
    why: `You promise them a fixed **£${TARIFF}** a MWh, then find whatever power they use. You make money when it costs less than that, and lose it when it costs more.`,
    count: (s) => `${s.homes} of ${MAX_HOMES}`,
  },
  ...SEAT_KEYS.map((k) => ({ key: k, name: SEATS[k].name, why: SEATS[k].why })),
  {
    key: "plant",
    name: "Firehill gas plant",
    why: `400 MW that runs whenever power’s worth more than its gas and carbon. Handy cover for a still day, though in a freeze there’s only enough gas to run at **${pct(RATION)}**. Dear to look after.`,
  },
  {
    key: "battery",
    name: "Battery",
    why: "Fills up when power’s cheap and sells it back when it’s dear. The wilder the day, the more it makes.",
  },
  {
    key: "sea",
    name: "Share of an offshore wind farm",
    why: `**${SEA.mw} MW** of Thistle Bank, twelve miles out. It’s windier at [[offshore|sea]] and it’s never quite still, so it’s worth the most on the worst days. It takes most of a year to pay for itself. Needs the boardroom.`,
  },
  {
    key: "park",
    name: "Battery park",
    why: `**${num(PARK.mwh)} MWh** of batteries, about three times the first one. Slow to pay for itself in a quiet month, and very quick in a wild one.`,
  },
];
const cash = (m: number) => `£${m}m`;

function Row({
  s,
  what,
  name,
  why,
  price,
  count,
  onBuy,
}: {
  s: Kingsley;
  what: Buy;
  name: string;
  why: string;
  price: string;
  count?: string;
  onBuy: () => void;
}) {
  const no = blocked(s, what);
  const done = no === "Done" || no === "All built";
  const left = s.cash - costOf(s, what);
  // A bank facility is what you'd want if you were short
  const tight = no === null && what !== "facility" && left < s.cash && left < cushion(s);
  return (
    <li className="border-t border-edge py-3 first:border-0">
      <div className="flex items-center gap-3">
        <h3 className="mr-auto text-lg leading-tight font-bold">
          {name} {count && <span className="text-[15px] font-normal text-muted">{count}</span>}
        </h3>
        {done ? (
          <span className="font-semibold text-good">{no}</span>
        ) : (
          <Go disabled={no !== null} onClick={onBuy} aria-label={`${name}, ${price}`}>
            {price}
          </Go>
        )}
      </div>
      <p className="mt-1 max-w-[60ch] text-[15px]">
        <Rich>{why}</Rich>
      </p>
      {what === "homes" && <ShowMe id="supplier">How do homes make money?</ShowMe>}
      {no && !done && <p className="mt-1 text-[15px] font-semibold text-fair">{no}</p>}
      {tight && (
        <p className="mt-1 text-[15px] font-semibold text-fair">
          That would leave you {inMillions(left)}, which is cutting it fine
          {s.flags.includes("rescued") && ", and Ruth can’t bail you out again"}.
        </p>
      )}
    </li>
  );
}

type Props = { s: Kingsley; set: (next: Kingsley) => void; onClose: () => void; tip?: string };

export function BuildSheet({ s, set, onClose, tip }: Props) {
  const get = (what: Buy) => {
    const next = reach(buy(s, what));
    set(next);
    // Somebody's come to say hello
    if (next.notices.length > s.notices.length) onClose();
  };
  return (
    <Sheet title="Build and hire" onClose={onClose}>
      {tip && <Tip>{tip}</Tip>}
      <p className="mb-2">
        You have <strong>£{s.cash.toFixed(1)}m</strong>. Try to keep about{" "}
        <strong>{inMillions(cushion(s))}</strong> of it: that’s two weeks’ costs
        {s.sold !== 0 &&
          ", and what the exchange would take if winter power moved £10 the wrong way"}
        .
      </p>
      <ul>
        {THINGS.map((t) => (
          <Row
            key={t.key}
            s={s}
            what={t.key}
            name={t.name}
            why={t.why}
            price={cash(costOf(s, t.key))}
            count={t.count?.(s)}
            onBuy={() => get(t.key)}
          />
        ))}
      </ul>
    </Sheet>
  );
}

export function IdeasSheet({ s, set, onClose }: Props) {
  return (
    <Sheet title="Ideas" onClose={onClose}>
      <p className="mb-2">
        You have <strong>{s.know} know-how</strong>. You earn it by getting jobs right, and by
        meeting goals.
      </p>
      <ul>
        {IDEA_KEYS.map((k) => {
          const { name, does, term: word, know } = IDEAS[k];
          const known = word && term(word);
          return (
            <Row
              key={k}
              s={s}
              what={k}
              name={name}
              why={known ? `${does} Word to know: [[${word}|${known.name}]].` : does}
              price={String(know)}
              onBuy={() => set(reach(buy(s, k)))}
            />
          );
        })}
      </ul>
    </Sheet>
  );
}
