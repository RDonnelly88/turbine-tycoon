import { Speaker } from "@/components/parts";
import { Rich, Sheet } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  MEASURES,
  getReady,
  offered,
  priceOf,
  stillDay,
  type ColdDay,
  type Kingsley,
} from "@/lib/kingsley/company";
import { readiness, reckon, type Reckoning } from "@/lib/kingsley/freeze";
import { FREEZE } from "@/lib/kingsley/year";
import { PEOPLE } from "@/lib/people";
import { inMillions, num } from "@/lib/units";

/* The freeze: getting ready for it, watching it, and working out afterwards what it did. */

type Power = Pick<ColdDay, "owed" | "wind" | "gas" | "spare" | "short">;
const FROM = [
  { key: "wind", name: "Wind", fill: "bg-[var(--from-wind)]" },
  { key: "gas", name: "Firehill", fill: "bg-[var(--from-gas)]" },
  { key: "spare", name: "Bought before", fill: "bg-[var(--from-spare)]" },
  { key: "short", name: "Short", fill: "bg-[var(--from-short)]" },
] as const;

/** What was promised for a day, and where it came from. */
function Sources({
  power,
  dark,
  gap,
}: {
  power: Power;
  /** It's on the ink, whatever the theme */ dark?: boolean;
  /** What to call whatever was missing */ gap: string;
}) {
  const made = power.wind + power.gas + power.spare;
  const short = Math.max(0, power.short);
  const all = Math.max(power.owed, made + short, 1);
  const parts = FROM.map((f) => ({
    ...f,
    name: f.key === "short" ? gap : f.name,
    mw: f.key === "short" ? short : power[f.key],
  })).filter((p) => p.mw >= 0.5);
  return (
    <div className={cn(dark && "on-ink")}>
      <div className="relative pt-1" aria-hidden>
        <div className="flex h-3.5 gap-0.5">
          {parts.map((p) => (
            <div
              key={p.key}
              className={cn("first:rounded-l last:rounded-r", p.fill)}
              style={{ width: `${(p.mw / all) * 100}%` }}
            />
          ))}
        </div>
        <div
          className={cn(
            "absolute top-0 h-5.5 w-0.75 -translate-x-full",
            dark ? "bg-white" : "bg-text",
          )}
          style={{ left: `${(power.owed / all) * 100}%` }}
        />
      </div>
      <dl className="mt-1 flex flex-wrap gap-x-3 text-[13px]">
        <div className="flex items-center gap-1">
          <dt className="flex items-center gap-1">
            <span className={cn("h-3 w-0.75", dark ? "bg-white" : "bg-text")} aria-hidden />
            Promised
          </dt>
          <dd className="font-bold tabular-nums">{num(power.owed)} MW</dd>
        </div>
        {parts.map((p) => (
          <div key={p.key} className="flex items-center gap-1">
            <dt className="flex items-center gap-1">
              <span className={cn("size-2.5 rounded-xs", p.fill)} aria-hidden />
              {p.name}
            </dt>
            <dd className="font-bold tabular-nums">{num(p.mw)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const COUNTS_FROM = FREEZE - 8;
const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** At the foot of the screen: what a still day would do, and then what each one does. */
export function FreezeCard({ s }: { s: Kingsley }) {
  const last = s.cold?.at(-1);
  if (last && last.day === s.day - 1) {
    const { exchange, bought } = last;
    const said = [
      bought >= 0.05 && `Filling the gap cost **${inMillions(bought)}**.`,
      Math.abs(exchange) >= 0.05 &&
        (exchange < 0
          ? `The exchange took **${inMillions(-exchange)}**.`
          : `The exchange gave back **${inMillions(exchange)}**.`),
    ].filter((x) => typeof x === "string");
    return (
      <div className="mt-1.5 border-t-2 border-white/25 px-1.5 pt-1.5">
        <h2 className="flex justify-between gap-2 font-bold">
          <span>How day {last.day - FREEZE + 1} of the freeze went</span>
          <span className="whitespace-nowrap tabular-nums">£{Math.round(last.power)} a MWh</span>
        </h2>
        <Sources power={last} dark gap="Had to buy" />
        <p>
          <Rich>
            {said.join(" ") || "You’d enough of your own, and nobody asked you for money."}
          </Rich>
        </p>
      </div>
    );
  }
  if (s.day < COUNTS_FROM || s.day > FREEZE) return null;
  return (
    <div className="mt-1.5 border-t-2 border-white/25 px-1.5 pt-1.5">
      <h2 className="font-bold">
        {s.day === FREEZE ? "It starts today" : `${days(FREEZE - s.day)} until the freeze`}
      </h2>
      <Sources power={stillDay(s)} dark gap="Short" />
      <p>
        <Rich>{readiness(s)}</Rich>
      </p>
    </div>
  );
}

/** Once a month from October: one thing to do before the cold. */
export function PlanSheet({
  s,
  set,
  onClose,
}: {
  s: Kingsley;
  set: (next: Kingsley) => void;
  onClose: () => void;
}) {
  const choices = offered(s);
  const done = s.ready ?? [];
  return (
    <Sheet title="What if it freezes?" onClose={onClose}>
      <Speaker who="isla" />
      <p className="mt-3 max-w-[66ch] text-[17px]">
        <Rich>
          {done.length
            ? "“We’ve time to get **one more thing** ready this month. It’s dearer than it was, because everyone else has looked out of the window too.”"
            : "“It might not. But if it does, there’ll be no wind and everybody’ll want power at once. We’ve time to get **one thing** ready each month, and it only gets dearer.”"}
        </Rich>
      </p>
      <div className="mt-4 rounded-xl bg-soft px-4 py-3">
        <h3 className="mb-1 font-bold">On a freezing, still day</h3>
        <Sources power={stillDay(s)} gap="Short" />
        <p className="mt-1.5 text-[15px]">
          <Rich>{readiness(s)}</Rich>
        </p>
      </div>
      <ul className="mt-2">
        {choices.map((m) => {
          const { name, who, does } = MEASURES[m];
          const cost = priceOf(s, m);
          return (
            <li key={m} className="border-t border-edge py-3 first:border-0">
              <div className="flex items-center gap-3">
                <h3 className="mr-auto text-lg leading-tight font-bold">
                  {name}{" "}
                  <span className="text-[15px] font-normal text-muted">
                    {PEOPLE[who].name.split(" ")[0]}
                  </span>
                </h3>
                <Go
                  disabled={s.cash < cost}
                  aria-label={`${name}, £${cost}m`}
                  onClick={() => {
                    set(getReady(s, m));
                    onClose();
                  }}
                >
                  £{cost}m
                </Go>
              </div>
              <p className="mt-1 max-w-[60ch] text-[15px]">
                <Rich>{does}</Rich>
              </p>
            </li>
          );
        })}
      </ul>
      {done.length > 0 && (
        <p className="mt-1 text-[15px] text-good">
          Done already:{" "}
          {done
            .map((m) => MEASURES[m].name.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()))
            .join(", ")}
          .
        </p>
      )}
      <Quiet className="mt-4 w-full" onClick={onClose}>
        Not this month
      </Quiet>
    </Sheet>
  );
}

const List = ({ title, lines }: { title: string; lines: string[] }) => (
  <>
    <h4 className="mt-4 text-lg font-bold">{title}</h4>
    <ul className="mt-1 flex max-w-[66ch] list-disc flex-col gap-1.5 pl-5">
      {lines.map((l) => (
        <li key={l}>
          <Rich>{l}</Rich>
        </li>
      ))}
    </ul>
  </>
);

/** What it did, what helped and what didn't. */
function Story({ r, over }: { r: Reckoning; /** It finished them off */ over?: boolean }) {
  return (
    <>
      <dl className="mt-3 grid grid-cols-3 gap-x-3 rounded-xl bg-soft px-4 py-3">
        {[
          ["Profit", inMillions(r.total, true), r.total < -0.05 ? "text-bad" : "text-good"],
          ["Lowest cash", inMillions(r.low), r.low < 0 ? "text-bad" : ""],
          ["Most short", r.worst.short >= 0.5 ? `${num(r.worst.short)} MW` : "Never", ""],
        ].map(([name, is, tone]) => (
          <div key={name}>
            <dt className="text-[13px]">{name}</dt>
            <dd className={cn("display text-xl whitespace-nowrap tabular-nums", tone)}>{is}</dd>
          </div>
        ))}
      </dl>
      <List title={over ? "What helped" : "What saved you"} lines={r.helped} />
      <List title={over ? "What sank you" : "What would have sunk you"} lines={r.hurt} />
      <details className="mt-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-3">
          Where the {inMillions(r.total, true)} came from
        </summary>
        <dl>
          {r.parts.map((p) => (
            <div key={p.name} className="flex justify-between gap-4 py-1">
              <dt>{p.name}</dt>
              <dd className="shrink-0 tabular-nums">{inMillions(p.is, true)}</dd>
            </div>
          ))}
        </dl>
      </details>
    </>
  );
}

/** Ruth goes through it, a few days after. */
export function ThawedSheet({ s, onClose }: { s: Kingsley; onClose: () => void }) {
  const r = reckon(s);
  if (!r) return null;
  return (
    <Sheet title={r.verdict.title} onClose={onClose}>
      <Speaker who="ruth" />
      <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
        <p>{r.verdict.says}</p>
        <p>{r.kind}</p>
      </div>
      <Story r={r} />
      <Go className="mt-5 w-full" onClick={onClose}>
        Back to work
      </Go>
    </Sheet>
  );
}

/** The same again, for the end of the year. */
export function FreezeStory({ s }: { s: Kingsley }) {
  const r = reckon(s);
  if (!r) return null;
  const over = s.over !== "done";
  return (
    <section className="mt-6">
      <h3 className="display text-xl">
        {over ? "What the freeze did" : "How you got through the freeze"}
      </h3>
      <p className="mt-1">
        {!over && <strong>{r.verdict.title}. </strong>}
        {r.kind}
      </p>
      <Story r={r} over={over} />
    </section>
  );
}
