"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { Rich } from "@/components/rich";
import { Go, Verdict } from "@/components/ui";
import {
  costOf,
  gapAt,
  level,
  range,
  takes,
  toggled,
  total,
  usedUp,
  type Moment,
  type Offer,
} from "@/lib/balance";
import { cn } from "@/lib/cn";
import type { Answer } from "@/lib/marking";
import type { TaskOf, WireMap } from "@/lib/tasks";
import { money, num, signed } from "@/lib/units";

const short = (gw: number) => num(gw, Number.isInteger(gw) ? 0 : 1);

/** Two places with a wire between them that can't carry any more. */
function Map({ top, bottom, wire }: WireMap) {
  const place = (p: WireMap["top"], y: number) => (
    <g>
      <rect x="1" y={y} width="358" height="58" rx="12" className="fill-soft" />
      <text x="16" y={y + 25} className="fill-text text-[17px] font-bold">
        {p.name}
      </text>
      <text x="16" y={y + 45} className="fill-text text-[14px]">
        Makes {short(p.makes)} GW, uses {short(p.uses)} GW
      </text>
      <text x="344" y={y + 36} textAnchor="end" className="fill-text text-[17px] font-bold">
        {signed(p.makes - p.uses, 0)} GW
      </text>
    </g>
  );
  return (
    <svg
      viewBox="0 0 360 178"
      role="img"
      aria-label={`${top.name} makes ${top.makes} GW and uses ${top.uses}. The wires to ${bottom.name} carry ${wire} GW at most.`}
      className="mb-4 w-full max-w-[480px]"
    >
      <path d="M150 56V122M180 56V122M210 56V122" className="stroke-bad" strokeWidth="7" />
      {place(top, 0)}
      {place(bottom, 120)}
      <text x="226" y="86" className="fill-text text-[15px] font-bold">
        Full: {num(wire, 1)} GW
      </text>
      <text x="226" y="103" className="fill-text text-[13px]">
        is all they carry
      </text>
    </svg>
  );
}

const say = (gap: number) =>
  gap ? `${num(Math.abs(gap))} MW ${gap > 0 ? "too much" : "short"}` : "Level";

/** A needle that has to be brought back to the middle. */
function Needle({ where, gap, most }: { where: string; gap: number; most: number }) {
  const at = 50 + Math.max(-1, Math.min(1, gap / most)) * 44;
  return (
    <div>
      <p className="flex justify-between gap-3">
        <span className="font-semibold">{where}</span>
        <strong className={gap ? "text-bad" : "text-good"}>{say(gap)}</strong>
      </p>
      <div className="relative mt-1.5 h-3 rounded-full bg-soft" aria-hidden>
        <span className="absolute -top-1 left-1/2 h-5 w-1 -translate-x-1/2 bg-edge" />
        <span
          className={cn(
            "absolute top-1/2 size-5 -translate-1/2 rounded-full ring-3 ring-card transition-[left] duration-300",
            gap ? "bg-bad" : "bg-good",
          )}
          style={{ left: `${at}%` }}
        />
      </div>
    </div>
  );
}

const terms = (o: Offer) => (o.cost < 0 ? `Pays you £${-o.cost}` : `£${o.cost}`);

function Hour({
  moment,
  picked,
  gone,
  onPick,
}: {
  moment: Moment;
  picked: number;
  gone: ReadonlySet<string>;
  onPick: (i: number) => void;
}) {
  const places = moment.need.map((n) => n.where);
  return (
    <>
      {/* Stays in sight, under the header, while the offers go by */}
      <div
        className="sticky top-24 z-10 -mx-2 flex flex-col gap-2 rounded-b-xl bg-card px-2 pt-3 pb-3 sm:top-13"
        aria-live="polite"
      >
        {moment.need.map((n) => (
          <Needle
            key={n.where}
            where={n.where}
            gap={gapAt(moment, picked, n.where)}
            most={Math.abs(n.mw)}
          />
        ))}
      </div>
      {places.map((where) => (
        <div
          key={where}
          role="group"
          aria-label={`Offers in ${where}`}
          className="flex flex-col gap-1.5"
        >
          {places.length > 1 && <h3 className="mt-1 font-bold">Offers in {where}</h3>}
          {moment.offers.map((o, i) => {
            if (o.where !== where) return null;
            const on = takes(picked, i);
            const used = gone.has(o.name);
            return (
              <button
                key={o.name}
                type="button"
                aria-pressed={on}
                disabled={used}
                onClick={() => onPick(i)}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-3 py-2 text-left",
                  on ? "border-chart bg-chart text-card" : "border-edge",
                  !on && !used && "hover:border-chart hover:bg-soft",
                  used && "opacity-55",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-md border-2",
                    on ? "border-card" : "border-edge",
                  )}
                >
                  {on && <Check className="size-4" strokeWidth={4} aria-hidden />}
                </span>
                <span className="mr-auto min-w-0">
                  <span className="block leading-tight font-semibold">{o.name}</span>
                  <span className="block text-[15px] leading-tight opacity-85">
                    {used ? "Empty. You’ve used it already" : o.note}
                  </span>
                </span>
                <span className="text-right whitespace-nowrap tabular-nums">
                  <strong className="block">{signed(o.mw, 0)} MW</strong>
                  <span className="text-[15px]">{terms(o)}</span>
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </>
  );
}

const NO_ONE: ReadonlySet<string> = new Set();
const bill = (n: number) => (n < 0 ? `You were paid ${money(-n)}` : money(n));

/** What each hour came to, against the cheapest way through. */
function Result({ task, picks }: { task: TaskOf<"balance">; picks: number[] }) {
  const { best } = range(task.moments);
  const [yours, least] = [total(task.moments, picks), total(task.moments, best)];
  const matched = yours <= least;
  const names = (m: Moment, n: number) =>
    m.offers
      .filter((_, i) => takes(n, i))
      .map((o) => o.name)
      .join(", ");
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {task.moments.map((m, i) => (
          <li key={m.when} className="rounded-xl border-2 border-edge px-3 py-2.5">
            <p className="flex justify-between gap-3 font-semibold">
              <span>{m.when}</span>
              <span className="tabular-nums">{bill(costOf(m, picks[i]))}</span>
            </p>
            <p className="text-[15px]">{names(m, picks[i])}</p>
            {picks[i] !== best[i] && (
              <p className="mt-1.5 rounded-lg bg-soft px-3 py-2 text-[15px]">
                <strong>In the cheapest plan: </strong>
                {names(m, best[i])}, {bill(costOf(m, best[i])).replace("You were", "and you’re")}
              </p>
            )}
          </li>
        ))}
      </ul>
      <Verdict
        tone={matched ? "good" : "fair"}
        title={
          matched
            ? "The cheapest there was"
            : `Level, for ${money(yours - least)} more than it had to be`
        }
      >
        <p className="max-w-[66ch]">
          <Rich>{task.so}</Rich>
        </p>
      </Verdict>
    </div>
  );
}

/** The grid's job: put each hour right with the offers there are, as cheaply as you can. */
export function BalanceTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"balance">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const [settled, setSettled] = useState<number[]>([]);
  const [picked, setPicked] = useState(0);
  const chart = task.map && <Map {...task.map} />;
  if (answer?.picks) {
    return (
      <>
        {chart}
        <Result task={task} picks={answer.picks} />
      </>
    );
  }
  const at = settled.length;
  const moment = task.moments[at];
  const many = task.moments.length > 1;
  const accept = () => {
    const picks = [...settled, picked];
    if (picks.length === task.moments.length) return onAnswer({ picks });
    setSettled(picks);
    setPicked(0);
  };
  const cost = costOf(moment, picked);
  return (
    <>
      {chart}
      <div className="flex flex-col gap-3">
        {many && (
          <div className="rounded-xl bg-soft px-4 py-3">
            <h3 className="display text-xl">
              {moment.when}{" "}
              <span className="text-base">
                ({at + 1} of {task.moments.length})
              </span>
            </h3>
            <p>{moment.what}</p>
          </div>
        )}
        <Hour
          moment={moment}
          picked={picked}
          gone={many ? usedUp(task.moments, settled) : NO_ONE}
          onPick={(i) => setPicked(toggled(picked, i))}
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Go disabled={!level(moment, picked)} onClick={accept}>
            Send the orders
          </Go>
          <p className="font-semibold tabular-nums">
            {cost < 0 ? `You’d be paid ${money(-cost)}` : `This hour costs ${money(cost)}`}
          </p>
        </div>
      </div>
    </>
  );
}
