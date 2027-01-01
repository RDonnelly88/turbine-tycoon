"use client";

import {
  ArrowLeftRight,
  ChartNoAxesColumn,
  ChevronRight,
  FastForward,
  Hammer,
  Lightbulb,
  Megaphone,
  Menu,
  Pause,
  Play as PlayIcon,
  Plus,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { motion } from "motion/react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useState } from "react";

import { CAN_SEND, Feedback } from "@/components/feedback";
import { AccountsSheet, EndSheet, MonthSheet } from "@/components/play/accounts";
import { BuildSheet, IdeasSheet } from "@/components/play/build-sheet";
import { CashSheet } from "@/components/play/cash-sheet";
import { Coach } from "@/components/play/coach";
import { FreezeCard, PlanSheet, ThawedSheet } from "@/components/play/freeze";
import { JobSheet } from "@/components/play/job-sheet";
import { MeetSheet } from "@/components/play/meet-sheet";
import { Hello, NewCompany, Sent } from "@/components/play/new-company";
import { CoverSheet, RulesSheet, VarSheet } from "@/components/play/rules";
import { SellAhead } from "@/components/play/sell-ahead";
import { ShortSheet } from "@/components/play/short-sheet";
import { Thoughts } from "@/components/play/thoughts";
import { TradeSheet } from "@/components/play/trade-sheet";
import { Sheet } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import { World } from "@/components/world";
import { useNoises } from "@/hooks/use-noises";
import { useStored } from "@/hooks/use-stored";
import { cn } from "@/lib/cn";
import { readChallenge, weekSeed, type Challenge } from "@/lib/kingsley/challenge";
import {
  IDEA_KEYS,
  SEAT_KEYS,
  blocked,
  cushion,
  dealsCash,
  monthName,
  newKingsley,
  runningOf,
  today,
  value,
  windToday,
  type Buy,
  type Kingsley,
} from "@/lib/kingsley/company";
import { GOAL_KNOW, goalsOf, reach, seasonOf } from "@/lib/kingsley/goals";
import { isMet } from "@/lib/kingsley/intros";
import { job } from "@/lib/kingsley/jobs";
import { LESSONS, lessonAt, tipFor, type Spot } from "@/lib/kingsley/lesson";
import { FARM_PLOTS, PLOTS, headOf, pin } from "@/lib/kingsley/map";
import { nextDay } from "@/lib/kingsley/run";
import { startOf } from "@/lib/kingsley/starts";
import { WINTER, cold, dateOf, isFirst } from "@/lib/kingsley/year";
import { SLIDE } from "@/lib/motion";
import { NOISES } from "@/lib/sound";
import { load, save } from "@/lib/store";
import { BEST, KINGSLEY, KEPT, SENT, SOUND } from "@/lib/stores";
import { money, pct } from "@/lib/units";

/** Milliseconds a day takes: stopped, at a walk, at a run, and skipping to the next thing */
const PACE = [0, 1500, 400, 70] as const;
/** There's more to look at in the freeze, so its days are longer */
const COLD_PACE = [0, 2600, 900, 900] as const;
const SKIP = 3;
type Speed = 0 | 1 | 2 | typeof SKIP;
type Open =
  | { is: "job"; id: string }
  | { is: "trade" | "build" | "ideas" | "accounts" | "goal" | "menu" | "rules" | "new" | "note" }
  | null;

/** Moves the company on by a day, and keeps a copy at the start of each month. Says whether anything’s turned up. */
function passDay(): boolean {
  const was = load(KINGSLEY);
  if (!was || was.over) return true;
  const s = nextDay(was);
  save(KINGSLEY, s);
  if (s.over === "done") {
    const best = load(BEST);
    const start = s.start ?? "wind";
    save(BEST, { ...best, [start]: Math.max(best[start] ?? 0, Math.round(value(s))) });
  } else if (!s.over && isFirst(s.day)) save(KEPT, s);
  return (
    !!s.over || s.notices.length > 0 || s.live.some((l) => !was.live.some((w) => w.id === l.id))
  );
}

const RING = "ring-4 ring-sun";
/** To a tenth, until there’s so much that there’s no room for one */
const tenths = (m: number) =>
  `${m <= -0.05 ? "−" : ""}£${Math.abs(m).toFixed(Math.abs(m) < 99.95 ? 1 : 0)}m`;

const Gauge = ({ name, children, warn }: { name: string; children: string; warn?: boolean }) => (
  <div>
    <dt className="text-[13px] leading-tight">{name}</dt>
    <dd
      className={cn(
        "display text-xl whitespace-nowrap tabular-nums sm:text-2xl",
        warn && "text-bad",
      )}
    >
      {children}
    </dd>
  </div>
);

/** Where this month's cash has come from and gone, in the fewest words there are. The accounts have the rest. */
function CashLine({ s, open }: { s: Kingsley; open: (o: Open) => void }) {
  const parts = [
    { name: "running", is: runningOf(s.month) },
    { name: "exchange", is: dealsCash(s.month) },
    { name: "built", is: s.month.spent },
    { name: "loans", is: s.month.loans ?? 0 },
  ].filter((p, i) => i === 0 || Math.abs(p.is) >= 0.05);
  return (
    <button
      type="button"
      onClick={() => open({ is: "accounts" })}
      className="mt-1 flex min-h-7 w-full flex-wrap items-center gap-x-2 border-t border-edge pt-1 text-[13px] whitespace-nowrap"
    >
      <span className="sr-only">Cash in </span>
      <span className="font-semibold">{monthName(s, s.months.length).slice(0, 3)}</span>
      {parts.map((p) => (
        <span key={p.name}>
          {p.name}{" "}
          <span
            className={cn(
              "font-bold tabular-nums",
              p.is <= -0.05 ? "text-bad" : p.is >= 0.05 && "text-good",
            )}
          >
            {p.is >= 0.05 && "+"}
            {tenths(p.is)}
          </span>
        </span>
      ))}
      <ChevronRight className="ml-auto size-4 text-muted" aria-hidden />
    </button>
  );
}

function Top({
  s,
  speed,
  setSpeed,
  open,
  spot,
}: {
  spot?: Spot;
  s: Kingsley;
  speed: Speed;
  setSpeed: (n: Speed) => void;
  open: (o: Open) => void;
}) {
  const speeds = [
    { name: "Pause", icon: Pause },
    { name: "Play", icon: PlayIcon },
    { name: "Fast", icon: FastForward },
    { name: "Skip to the next thing", icon: SkipForward },
  ];
  const goal = goalsOf(s)[s.goal];
  return (
    <header className="z-10 mx-auto w-full max-w-[760px] px-2 pt-2 text-text">
      <div className="rounded-2xl bg-card px-3 pt-1.5 pb-2 shadow-[0_3px_0_rgb(4_28_32/0.35)]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Menu"
            onClick={() => open({ is: "menu" })}
            className="-ml-1.5 grid size-11 place-items-center rounded-lg hover:bg-soft"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="mr-auto font-bold tabular-nums">{dateOf(s.day)}</h1>
          <div role="group" aria-label="Speed" className="flex gap-1">
            {speeds.map(({ name, icon: Icon }, i) => (
              <button
                key={name}
                type="button"
                aria-label={name}
                aria-pressed={speed === i}
                onClick={() => setSpeed(i as Speed)}
                className={cn(
                  "grid h-10 w-10 place-items-center rounded-lg sm:w-11",
                  speed === i ? "bg-sun text-ink" : "bg-soft",
                )}
              >
                <Icon className="size-4.5" fill="currentColor" aria-hidden />
              </button>
            ))}
          </div>
        </div>
        <dl aria-label="How Kingsley stands" className="mt-1 grid grid-cols-4 gap-2">
          <Gauge name="Cash" warn={s.cash < cushion(s)}>
            {tenths(s.cash)}
          </Gauge>
          <Gauge name="Profit">{tenths(s.profit)}</Gauge>
          <Gauge name="Trust" warn={s.trust < 25}>
            {String(Math.round(s.trust))}
          </Gauge>
          <Gauge name="Know-how">{String(s.know)}</Gauge>
        </dl>
        {!s.over && <CashLine s={s} open={open} />}
      </div>
      {goal && (
        <button
          type="button"
          onClick={() => open({ is: "goal" })}
          className={cn(
            "mt-1.5 flex min-h-10 max-w-full items-center gap-2 rounded-full bg-ink/85 py-1 pr-4 pl-1.5 text-left text-[15px] leading-tight font-semibold text-white",
            spot === "goal" && RING,
          )}
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sun text-[13px] text-ink tabular-nums">
            {s.goal + 1}
          </span>
          {goal.text}
        </button>
      )}
    </header>
  );
}

/** Work waiting on desks, and plots that could be built on today. */
function Pins({ s, open }: { s: Kingsley; open: (o: Open) => void }) {
  const spots: { what: Buy; at: [number, number]; name: string }[] = [
    { what: "farm", at: FARM_PLOTS[s.farms] ?? [0, 0], name: "a wind farm" },
    ...SEAT_KEYS.map((k) => ({
      what: k,
      at: PLOTS[k],
      name: `the ${k === "board" ? "boardroom" : k === "office" ? "middle office" : k === "desk" ? "trading desk" : "risk team"}`,
    })),
    { what: "plant", at: PLOTS.plant, name: "the gas plant" },
    { what: "battery", at: PLOTS.battery, name: "a battery" },
    { what: "homes", at: PLOTS.homes, name: "homes" },
    { what: "sea", at: PLOTS.sea, name: "a share of an offshore wind farm" },
    { what: "park", at: PLOTS.park, name: "a battery park" },
  ];
  // Two jobs can be waiting on the same desk
  const seen = new Map<string, number>();
  return (
    <>
      {spots
        .filter((p) => blocked(s, p.what) === null && !(p.what === "homes" && s.homes > 0))
        .map((p) => (
          <button
            key={p.what}
            type="button"
            aria-label={`Build ${p.name}`}
            onClick={() => open({ is: "build" })}
            style={pin(p.at)}
            className="absolute z-1 grid size-11 -translate-1/2 place-items-center"
          >
            <span className="grid size-8 place-items-center rounded-full border-2 border-ink bg-white text-ink">
              <Plus className="size-5" strokeWidth={3} aria-hidden />
            </span>
          </button>
        ))}
      {s.live.map((l, i) => {
        const j = job(l.id);
        if (!j) return null;
        const [x, y] = headOf(j.who, s.seats);
        const stack = seen.get(`${x},${y}`) ?? 0;
        seen.set(`${x},${y}`, stack + 1);
        const left = l.due === null ? null : l.due - s.day;
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => open({ is: "job", id: l.id })}
            style={{ ...pin([x, y - stack * 52]), animationDelay: `${-i * 0.4}s` }}
            className={cn(
              "hop absolute z-1 -translate-y-full rounded-xl border-2 border-ink px-2.5 py-1.5 text-[15px] leading-tight font-bold whitespace-nowrap text-ink",
              x > 100 ? "-translate-x-4/5" : "-translate-x-1/2",
              left === null ? "bg-white" : "bg-sun",
            )}
          >
            {j.label}
            {left !== null && (
              <span className="ml-1.5 text-[13px] font-semibold">
                {left === 1 ? "1 day" : `${left} days`}
              </span>
            )}
            <svg
              viewBox="0 0 16 9"
              className={cn(
                "absolute top-full -mt-px h-2.5 w-4 -translate-x-1/2",
                x > 100 ? "left-4/5" : "left-1/2",
              )}
              aria-hidden
            >
              <path
                d="M1 0L8 8L15 0"
                className={cn("stroke-ink", left === null ? "fill-white" : "fill-sun")}
                strokeWidth="2"
              />
            </svg>
          </button>
        );
      })}
    </>
  );
}

/** What the wind's making and earning today, and beside it the price of the winter. */
function Ticker({ s, spot }: { s: Kingsley; spot?: Spot }) {
  const now = today(s);
  const said = s.said && s.said.day > (s.news[0]?.day ?? 0) ? s.said.text : null;
  const cell = (name: string, is: string) => (
    <div key={name}>
      <dt className="text-[12px] leading-tight whitespace-nowrap text-white/80">{name}</dt>
      <dd className="font-bold whitespace-nowrap tabular-nums">{is}</dd>
    </div>
  );
  return (
    <div className="mb-1.5 rounded-2xl bg-ink/90 px-1.5 py-2 text-[15px] leading-snug text-white">
      <div className="flex gap-1.5">
        <dl
          aria-label="Today"
          className={cn(
            "grid flex-1 grid-cols-[auto_auto_auto] gap-2 rounded-lg px-1.5",
            spot === "today" && RING,
          )}
        >
          {cell("Wind today", pct(now.wind))}
          {cell("Power today", `£${Math.round(now.power)}`)}
          {cell("Wind earns", money(windToday(s)))}
        </dl>
        <dl
          aria-label="Ahead"
          className={cn("rounded-lg border-l-2 border-white/25 px-2", spot === "winter" && RING)}
        >
          {cell(s.day < WINTER ? "Next winter" : "Rest of winter", `£${Math.round(now.winter)}`)}
        </dl>
      </div>
      <p aria-live="polite" className="mt-1 px-1.5">
        {said ? (
          <>
            <Megaphone
              className="mr-1.5 inline size-4.5 text-sun"
              role="img"
              aria-label="Over the tannoy:"
            />
            {said}
          </>
        ) : (
          s.news[0]?.text
        )}
      </p>
      <FreezeCard s={s} />
    </div>
  );
}

function MenuSheet({
  onShow,
  onRules,
  onNew,
  onNote,
  onClose,
}: {
  onShow?: () => void;
  onRules: () => void;
  onNew: () => void;
  onNote?: () => void;
  onClose: () => void;
}) {
  const { value: sound, set: setSound } = useStored(SOUND);
  const links: { href: Route; name: string }[] = [
    { href: "/learn", name: "Learn the ropes" },
    { href: "/about", name: "About" },
    { href: "/", name: "Home" },
  ];
  return (
    <Sheet title="Menu" onClose={onClose}>
      <p>Your game’s saved as you go, on this device.</p>
      {onShow && (
        <Go className="mt-3 w-full" onClick={onShow}>
          Show me how to play
        </Go>
      )}
      <Quiet className="mt-2 w-full" onClick={onRules}>
        The rules, and how you’re doing
      </Quiet>
      <button
        type="button"
        role="switch"
        aria-checked={sound}
        onClick={() => setSound(!sound)}
        className="my-2 flex min-h-12 w-full items-center gap-3 text-lg font-semibold"
      >
        {sound ? (
          <Volume2 className="size-6" aria-hidden />
        ) : (
          <VolumeX className="size-6" aria-hidden />
        )}
        Sound
        <span
          className={cn(
            "ml-auto flex h-7 w-12 items-center rounded-full p-1",
            sound ? "justify-end bg-chart" : "bg-muted",
          )}
        >
          <motion.span layout transition={SLIDE} className="size-5 rounded-full bg-card" />
        </span>
      </button>
      <ul>
        {links.map((l) => (
          <li key={l.href} className="border-t border-edge first:border-0">
            <Link
              href={l.href}
              className="flex min-h-12 items-center text-lg font-semibold underline underline-offset-3"
            >
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
      <Quiet className="mt-4 w-full" onClick={onNew}>
        Start a new company
      </Quiet>
      {onNote && (
        <Quiet className="mt-2 w-full" onClick={onNote}>
          Tell me what you think
        </Quiet>
      )}
    </Sheet>
  );
}

const TOOLS = [
  { is: "trade", name: "Trade", icon: ArrowLeftRight },
  { is: "build", name: "Build", icon: Hammer },
  { is: "ideas", name: "Ideas", icon: Lightbulb },
  { is: "accounts", name: "Accounts", icon: ChartNoAxesColumn },
] as const;

/** Opens a new company, in place of whatever was there. */
function found({ seed, start, beat }: Challenge) {
  save(KEPT, null);
  save(SENT, null);
  save(KINGSLEY, newKingsley(seed, start, beat));
}

export function Play() {
  const { ready, value: s, set } = useStored(KINGSLEY);
  const { value: kept } = useStored(KEPT);
  const [speed, setSpeed] = useState<Speed>(1);
  const [open, setOpen] = useState<Open>(null);

  const { value: sent, set: setSent } = useStored(SENT);

  const begin = (c: Challenge) => {
    found(c);
    setOpen(null);
    setSpeed(1);
  };
  // Someone may have come by a link, with a year in it that somebody else has played
  useEffect(() => {
    if (!ready) return;
    const linked = readChallenge(window.location.search);
    if (linked) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.hash,
      );
    }
    const wanted = linked ?? load(SENT);
    const mine = load(KINGSLEY);
    if (wanted && mine && !mine.over && mine.day > startOf(mine).day) save(SENT, wanted);
    else if (wanted || !mine) found(wanted ?? { seed: weekSeed(), start: "wind" });
  }, [ready]);

  const { value: sound } = useStored(SOUND);
  const notice = open || sent ? undefined : s?.notices[0];
  const at = s && !s.over ? lessonAt(s) : null;
  const lesson = at === null ? undefined : LESSONS[at];
  const running = !!s && !s.over && !open && !sent && !notice && !lesson;
  const pace = running ? (cold(s.day) ? COLD_PACE : PACE)[speed] : 0;
  useEffect(() => {
    if (!pace) return;
    const timer = setInterval(() => {
      if (!document.hidden && passDay() && speed === SKIP) setSpeed(1);
    }, pace);
    return () => clearInterval(timer);
  }, [pace, speed]);

  useNoises(s, sound, pace > 0);

  if (!s) return <main className="h-dvh bg-bg" aria-busy />;

  const close = () => setOpen(null);
  // Read afresh, as closing a notice can follow straight on from answering it
  const seen = () => {
    const latest = load(KINGSLEY);
    if (latest) set({ ...latest, notices: latest.notices.slice(1) });
  };
  const to = (is: "trade" | "build" | "ideas") => {
    seen();
    setOpen({ is });
  };
  const toTrade = () => to("trade");
  const pat = (which: "cat" | "sheep") => {
    const latest = load(KINGSLEY);
    if (latest) set({ ...latest, pats: (latest.pats ?? 0) + 1 });
    if (sound) NOISES[which === "cat" ? "miaow" : "baa"]();
  };
  const teach = (step: number | null) => {
    const latest = load(KINGSLEY);
    if (latest) set({ ...latest, lesson: step });
  };
  const onNext = () => teach(at === null || at === LESSONS.length - 1 ? null : at + 1);
  const spot = lesson?.spot;
  // Bubbles and pluses would only get in the way until they're explained
  const pins = !s.over && (at === null || at === LESSONS.length - 1);
  const now = today(s);
  const wind = now.full || now.wind < 0.16 ? 0 : now.wind < 0.45 ? 1 : 2;
  const [kind, which] = (notice ?? "").split(":");
  const sheet = { s, set, onClose: close };
  const goals = goalsOf(s);
  const goal = goals[s.goal];
  const place = TOOLS.find((t) => t.is === goal?.where);
  const note = CAN_SEND ? () => setOpen({ is: "note" }) : undefined;
  const ideas = IDEA_KEYS.filter((k) => blocked(s, k) === null).length;
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-[#6db795]">
      <Top s={s} speed={lesson ? 0 : speed} setSpeed={setSpeed} open={setOpen} spot={spot} />
      <div className="z-10 mx-auto mt-auto w-full max-w-[760px] px-2 pb-2">
        {lesson && !lesson.demo && !notice && at !== null && (
          <Coach s={s} at={at} onNext={onNext} onSkip={() => teach(null)} />
        )}
        <Ticker s={s} spot={spot} />
        <nav
          aria-label="Run the company"
          className="grid grid-cols-4 gap-1 rounded-2xl bg-card p-1 text-text shadow-[0_3px_0_rgb(4_28_32/0.35)]"
        >
          {TOOLS.map(({ is, name, icon: Icon }) => (
            <button
              key={is}
              type="button"
              onClick={() => setOpen({ is })}
              className={cn(
                "relative flex min-h-13 flex-col items-center justify-center rounded-xl text-[13px] font-bold hover:bg-soft",
                spot === is && RING,
              )}
            >
              <Icon className="size-5" aria-hidden />
              {name}
              {is === "ideas" && ideas > 0 && (
                <span className="absolute top-1 left-1/2 ml-2 grid size-5 place-items-center rounded-full bg-sun text-xs text-ink">
                  {ideas}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
      {/* It's behind everything else, but it comes last for anyone on a keyboard. With turbines at sea there's more sky to fit in */}
      <div
        className={cn("absolute inset-0 bottom-24", s.sea ? "top-36" : "top-28")}
        style={{ containerType: "size" }}
      >
        <World
          farms={s.farms}
          plant={s.plant}
          plantOn={s.plantOn}
          battery={s.battery}
          sea={s.sea}
          park={s.park}
          homes={s.homes}
          seats={s.seats.join(" ")}
          season={seasonOf(s.day)}
          wind={wind}
          flock={s.live.some((l) => l.id === "s-sheep")}
          className="absolute inset-0 size-full overflow-visible"
        />
        {pins && <Pins s={s} open={setOpen} />}
        {pins && <Thoughts s={s} onPat={pat} />}
      </div>

      {open?.is === "job" && <JobSheet key={open.id} id={open.id} {...sheet} />}
      {open?.is === "trade" && (
        <TradeSheet {...sheet} tip={tipFor(s, "trade")} onBuild={() => setOpen({ is: "build" })} />
      )}
      {open?.is === "build" && <BuildSheet {...sheet} tip={tipFor(s, "build")} />}
      {open?.is === "ideas" && <IdeasSheet {...sheet} />}
      {open?.is === "accounts" && <AccountsSheet {...sheet} />}
      {open?.is === "menu" && (
        <MenuSheet
          onRules={() => setOpen({ is: "rules" })}
          onShow={
            s.farms
              ? () => {
                  teach(0);
                  close();
                }
              : undefined
          }
          onNew={() => setOpen({ is: "new" })}
          onNote={note}
          onClose={close}
        />
      )}
      {open?.is === "rules" && <RulesSheet s={s} onClose={close} />}
      {open?.is === "new" && <NewCompany s={s} onStart={begin} onClose={close} />}
      {open?.is === "note" && <Feedback onClose={close} />}
      {sent && !open && <Sent s={s} sent={sent} onStart={begin} onClose={() => setSent(null)} />}
      {open?.is === "goal" && goal && (
        <Sheet title={goal.text} onClose={close}>
          <p className="text-[17px]">{goal.why}</p>
          <p className="mt-2 text-muted">
            Goal {s.goal + 1} of {goals.length}. Worth {GOAL_KNOW} know-how.
          </p>
          {place && (
            <Go className="mt-5 w-full" onClick={() => setOpen({ is: place.is })}>
              Open {place.name}
            </Go>
          )}
          <Quiet className={cn("w-full", place ? "mt-2" : "mt-5")} onClick={close}>
            Back to work
          </Quiet>
        </Sheet>
      )}
      {lesson?.demo && !open && !notice && (
        <SellAhead title={lesson.title} button="Next" onClose={onNext} onGo={onNext} />
      )}

      {kind === "hello" && (
        <Hello
          s={s}
          onClose={seen}
          onShow={() => {
            seen();
            teach(0);
          }}
        />
      )}
      {kind === "cash" && <CashSheet s={s} onClose={seen} />}
      {(kind === "low" || kind === "rescued") && (
        <ShortSheet s={s} lent={kind === "rescued"} onClose={seen} onTrade={toTrade} />
      )}
      {(kind === "cover" || kind === "warned") && (
        <CoverSheet s={s} again={kind === "warned"} onClose={seen} onTrade={toTrade} />
      )}
      {kind === "meet" && isMet(which) && (
        <MeetSheet key={which} s={s} what={which} onClose={seen} onOpen={to} />
      )}
      {kind === "var" && <VarSheet s={s} onClose={seen} onTrade={toTrade} />}
      {kind === "plan" && <PlanSheet s={s} set={set} onClose={seen} />}
      {kind === "thawed" && <ThawedSheet s={s} onClose={seen} />}
      {kind === "month" && <MonthSheet key={which} s={s} n={Number(which)} onClose={seen} />}
      {kind === "job" && (
        <JobSheet key={which} s={s} id={which} set={(next) => set(reach(next))} onClose={seen} />
      )}
      {kind === "end" && (
        <EndSheet
          s={s}
          kept={kept}
          onAgain={() => setOpen({ is: "new" })}
          onNote={note}
          onBack={() => {
            if (kept) set(kept);
          }}
          onClose={seen}
        />
      )}
      {s.over && !notice && !open && (
        <div className="absolute inset-x-0 top-1/2 z-10 flex justify-center">
          <Go onClick={() => set({ ...s, notices: ["end"] })}>See how it ended</Go>
        </div>
      )}
    </main>
  );
}
