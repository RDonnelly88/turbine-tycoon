import { Rich, Sheet } from "@/components/rich";
import { Badge, Bar, type Tone } from "@/components/ui";
import { Portrait } from "@/components/world";
import { cn } from "@/lib/cn";
import { share, type Tally } from "@/lib/marking";
import { PEOPLE, type Person } from "@/lib/people";
import { CRIB, POLICY } from "@/lib/policy";
import { GAUGES, GAUGE_KEYS, SKILLS, SKILL_KEYS, type Effect } from "@/lib/tasks";
import { inMillions, money } from "@/lib/units";

/* Pieces that the game and the practice steps both use. */

const toneFor = (s: number): Tone => (s >= 0.75 ? "good" : s >= 0.5 ? "fair" : "bad");
export const percent = (s: number) => `${Math.round(s * 100)}%`;

/** Who's talking. */
export function Speaker({ who, className }: { who: Person; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Portrait who={who} className="size-12" />
      <p className="leading-tight">
        <span className="block font-bold">{PEOPLE[who].name}</span>
        <span className="text-sm text-muted">{PEOPLE[who].role}</span>
      </p>
    </div>
  );
}

export function Skills({ tally }: { tally: Tally }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {SKILL_KEYS.map((k) => {
        const s = share(tally[k]);
        return (
          <div key={k}>
            <dt className="flex items-baseline justify-between gap-2">
              <span className="font-bold">{SKILLS[k].name}</span>
              <span className="text-lg font-bold tabular-nums">
                {s === null ? "–" : percent(s)}
              </span>
            </dt>
            <dd>
              <Bar
                share={s ?? 0}
                tone={toneFor(s ?? 0)}
                label={s === null ? "Not tested yet" : `${SKILLS[k].name}: ${percent(s)}`}
              />
              <p className="mt-1 text-sm text-muted">{SKILLS[k].what}</p>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function PolicySheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Crib sheet and policy" onClose={onClose}>
      <dl className="mb-5 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-xl bg-soft px-4 py-3">
        {CRIB.map(([what, is]) => (
          <div key={what} className="contents">
            <dt>{what}</dt>
            <dd className="text-right font-semibold tabular-nums">{is}</dd>
          </div>
        ))}
      </dl>
      {POLICY.map((p) => (
        <section key={p.title} className="mt-4">
          <h3 className="display text-xl">{p.title}</h3>
          <ul className="mt-1.5 flex list-disc flex-col gap-1.5 pl-5">
            {p.rules.map((r) => (
              <li key={r}>
                <Rich>{r}</Rich>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}

/** What something did to them. */
export function Effects({ effects }: { effects: Effect[] }) {
  const lines = effects.flatMap((e) =>
    GAUGE_KEYS.filter((k) => e[k]).map((k) => ({ k, n: e[k] ?? 0 })),
  );
  if (!lines.length) return null;
  return (
    <ul aria-label="What it did" className="flex flex-wrap gap-1.5">
      {lines.map(({ k, n }) => (
        <li key={k}>
          <Badge tone={n < 0 ? "bad" : "good"}>
            {GAUGES[k].name}{" "}
            {k === "trust"
              ? `${n < 0 ? "−" : "+"}${Math.abs(n)}`
              : Math.abs(n) < 0.05
                ? money(n * 1e6, true)
                : inMillions(n, true)}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
