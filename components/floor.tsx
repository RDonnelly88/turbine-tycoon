"use client";

import { ArrowRight, Undo2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { Landscape } from "@/components/landscape";
import { LineChart } from "@/components/line-chart";
import { Rich, Text } from "@/components/rich";
import {
  Badge,
  Bar,
  Card,
  Go,
  MAIN,
  PageHead,
  Pick,
  Quiet,
  Verdict,
  type Tone,
} from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import {
  LEGS,
  LEG_KEYS,
  PRODUCTS,
  SCENARIOS,
  advance,
  breaches,
  cover,
  dealProduct,
  deskVar,
  explain,
  held,
  locked,
  newGame,
  outlook,
  path,
  quoteProduct,
  result,
  undo,
  worth,
  type Game,
  type Leg,
  type Move,
  type ScenarioKey,
} from "@/lib/floor";
import { GAME } from "@/lib/stores";
import type { Weather } from "@/lib/tasks";
import { money, num, pct, price } from "@/lib/units";

const VIEWS: Record<ScenarioKey, Weather> = { wind: "windy", plant: "dusk", desk: "calm" };
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function Choose({ onStart }: { onStart: (key: ScenarioKey) => void }) {
  return (
    <main className={MAIN}>
      <PageHead
        inLearn
        title="The trading floor"
        help="Three trading games, to play as often as you like. The market’s different every time."
      />
      <div className="flex flex-col gap-4">
        {Object.values(SCENARIOS).map((s) => (
          <section
            key={s.key}
            aria-label={s.title}
            className="overflow-hidden rounded-2xl bg-card text-text"
          >
            <Landscape weather={VIEWS[s.key]} className="h-28 w-full" />
            <div className="p-4 sm:p-6">
              <h2 className="display text-3xl">{s.title}</h2>
              <p className="font-semibold text-muted">{s.tag}</p>
              <div className="my-4 flex flex-col gap-3">
                <Text lines={s.brief} />
              </div>
              <Go onClick={() => onStart(s.key)}>
                Start <ArrowRight className="size-5" aria-hidden />
              </Go>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

function Stat({ name, value, children }: { name: ReactNode; value: string; children?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[15px]">{name}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      {children}
    </div>
  );
}

/** Where the book stands: how much is hedged, what's at risk, and what it's made. */
function Book({ game, now }: { game: Game; now: Move }) {
  const s = SCENARIOS[game.scenario];
  const pnl = worth(game.trades, now.prices, s.hours);
  if (!s.asset) {
    const used = deskVar(game, now.prices);
    const share = used / (s.varLimit ?? 1);
    const tone: Tone = share > 1 ? "bad" : share >= 0.8 ? "fair" : "good";
    const lost = Math.max(0, -pnl) / (s.stop ?? 1);
    return (
      <div className="grid gap-5 sm:grid-cols-2">
        <Stat name={<Rich>{"One-day [[var|VaR]]"}</Rich>} value={money(used)}>
          <Bar share={share} tone={tone} marks={[0.8]} label={`${pct(share)} of the limit`} />
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge tone={tone}>
              {share > 1 ? "Breach" : share >= 0.8 ? "Early warning" : "Within"}
            </Badge>{" "}
            limit {money(s.varLimit ?? 0)}
          </p>
        </Stat>
        <Stat
          name={<Rich>{"Profit so far, [[mtm|marked to market]]"}</Rich>}
          value={money(pnl, true)}
        >
          <Bar
            share={lost}
            tone={lost > 0.6 ? "bad" : "fair"}
            label={`${pct(lost)} of the way to the stop-loss`}
          />
          <p className="mt-1.5 text-sm text-muted">
            {pct(lost)} of the way to the {money(s.stop ?? 0)} stop-loss
          </p>
        </Stat>
      </div>
    );
  }
  const { expected, low, atRisk } = outlook(game, now.prices);
  const unhedged = outlook(game, now.prices, []).atRisk;
  const c = cover(game);
  const band = s.band?.(game.step);
  const share = s.band ? c.total : locked(game);
  const out = band && (share < band[0] - 1e-9 || share > band[1] + 1e-9);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Stat
        name={<Rich>{s.band ? "[[hedgeratio|Hedge ratio]]" : "Spread locked in"}</Rich>}
        value={pct(share)}
      >
        <Bar
          share={share}
          tone={out ? "bad" : "good"}
          marks={band ? [...band] : []}
          label={
            band
              ? `${pct(share)} hedged. The band is ${pct(band[0])} to ${pct(band[1])}`
              : `${pct(share)} locked in`
          }
        />
        <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted">
          {band ? (
            <>
              <Badge tone={out ? "bad" : "good"}>
                {out ? (share < band[0] ? "Below the band" : "Above the band") : "In the band"}
              </Badge>{" "}
              {pct(band[0])} to {pct(band[1])} this month
            </>
          ) : (
            "Counts only power, gas and carbon in equal amounts"
          )}
        </p>
        {s.band && c.proxy > 0 && (
          <p className="mt-1 text-sm text-muted">
            {pct(c.power)} power, {pct(c.proxy)} gas and carbon
          </p>
        )}
      </Stat>
      <Stat name={<Rich>{"[[par|Profit at Risk]], to delivery"}</Rich>} value={money(atRisk)}>
        <Bar
          share={atRisk / unhedged}
          tone={atRisk > unhedged ? "bad" : "good"}
          label={`${pct(atRisk / unhedged)} of what it would be with no hedges`}
        />
        <p className="mt-1.5 text-sm text-muted">
          {atRisk > unhedged * 1.02
            ? "More than with no hedges at all"
            : `${pct(atRisk / unhedged)} of what it’d be unhedged`}
          . Expect {money(expected)}; one time in twenty, under {money(low)}.
        </p>
      </Stat>
      <p className="text-sm text-muted sm:col-span-2">
        Hedges so far, <Rich>{"[[mtm|marked to market]]"}</Rich>:{" "}
        <strong className="text-text tabular-nums">{money(pnl, true)}</strong>. On their own they
        tell you nothing. What they hedge has moved the other way.
      </p>
    </div>
  );
}

function Ticket({
  game,
  now,
  onDeal,
  onUndo,
}: {
  game: Game;
  now: Move;
  onDeal: (g: Game) => void;
  onUndo: () => void;
}) {
  const s = SCENARIOS[game.scenario];
  const products = PRODUCTS[game.scenario];
  const [key, setKey] = useState(products[0].key);
  const [size, setSize] = useState(String(s.sizes[1]));
  const product = products.find((p) => p.key === key) ?? products[0];
  const mw = Number(size);
  const today = game.trades.filter((t) => t.step === game.step);
  const position = held(game.trades);
  // What the farm should make, less what's been sold of it, in power or in gas and carbon
  const wind =
    s.band && s.asset && game.trades.length
      ? Math.round(s.asset.mw * (1 - cover(game).total))
      : null;
  const legs = LEG_KEYS.filter((l) => product.legs[l]);
  return (
    <Card>
      <h2 className="display text-2xl">Deal</h2>
      <div className="mt-3 flex flex-col gap-3">
        <Pick
          label="Product"
          options={products.map((p) => p.key)}
          value={key}
          onChange={setKey}
          names={Object.fromEntries(products.map((p) => [p.key, p.name]))}
        />
        <Pick
          label="Size"
          options={s.sizes.map(String)}
          value={size}
          onChange={setSize}
          names={Object.fromEntries(s.sizes.map((x) => [String(x), `${x} MW`]))}
        />
        <p className="text-[15px] text-muted">
          {legs
            .map(
              (l) =>
                `${legs.length > 1 || l !== "power" ? `${LEGS[l].name}: ` : ""}${LEGS[l].native(mw, s.hours)}`,
            )
            .join(" · ")}{" "}
          for all of {s.product}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {([-1, 1] as const).map((way) => (
            <button
              key={way}
              type="button"
              onClick={() => onDeal(dealProduct(game, now.prices, product, way * mw))}
              className="rounded-xl border-2 border-chart px-3 py-2.5 text-center hover:bg-soft"
            >
              <span className="display block text-lg">{way < 0 ? product.sell : product.buy}</span>
              <span className="tabular-nums">
                at {price(quoteProduct(now.prices, product, way * mw))}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px]">
            <strong>You hold:</strong>{" "}
            {LEG_KEYS.filter((l) => position[l]).map((l, i) => (
              <span key={l}>
                {i > 0 && ", "}
                <Rich>{`${position[l] > 0 ? "[[long]]" : "[[short]]"} ${num(Math.abs(position[l]))} MW of ${LEGS[l].name.toLowerCase()}`}</Rich>
              </span>
            ))}
            {!LEG_KEYS.some((l) => position[l]) && "nothing"}
          </p>
          {wind !== null && (
            <p className="w-full text-[15px] text-muted">
              <Rich>{`With the wind farm as well, you’re ${wind > 0 ? `[[long]] about ${num(wind)} MW, so a higher price is still good for you` : wind < 0 ? `[[short]] about ${num(-wind)} MW, so a higher price now hurts` : "about [[flat]], so the price hardly matters"}.`}</Rich>
            </p>
          )}
          {today.length > 0 && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-3"
            >
              <Undo2 className="size-4" aria-hidden /> Undo last deal
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}

function LastStep({ game, moves }: { game: Game; moves: Move[] }) {
  const by = explain(game, moves);
  const now = moves[game.step];
  if (!by) return null;
  const lines = LEG_KEYS.map((l): [Leg, number] => [l, by[l]]).filter(([, v]) => Math.abs(v) > 0);
  const total = lines.reduce((a, [, v]) => a + v, 0);
  return (
    <p className="text-[15px]">
      {now.came !== null && <strong>{now.came ? "It came true. " : "It came to nothing. "}</strong>}
      {lines.length ? (
        <>
          Your trades {total < 0 ? "lost" : "made"}{" "}
          <strong className="tabular-nums">{money(Math.abs(total))}</strong>
          {lines.length > 1 && (
            <>
              {" "}
              ({lines.map(([l, v]) => `${LEGS[l].name.toLowerCase()} ${money(v, true)}`).join(", ")}
              )
            </>
          )}
          .
        </>
      ) : (
        "You held nothing, so nothing changed."
      )}
    </p>
  );
}

function Prices({ moves, steps, stepName }: { moves: Move[]; steps: number; stepName: string }) {
  const [table, setTable] = useState(false);
  const spread = moves.map((m) => m.prices.power - m.prices.gas - m.prices.carbon);
  return (
    <Card>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-4">
        {LEG_KEYS.map((l) => (
          <LineChart
            key={l}
            name={l === "power" ? "Power" : `${LEGS[l].name} in it`}
            unit="£/MWh"
            values={moves.map((m) => m.prices[l])}
            steps={steps}
            stepName={stepName}
          />
        ))}
        <LineChart
          name="What’s left"
          unit="£/MWh"
          values={spread}
          steps={steps}
          stepName={stepName}
        />
      </div>
      <details className="mt-2" open={table} onToggle={(e) => setTable(e.currentTarget.open)}>
        <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">
          Every price so far
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-[15px] tabular-nums">
            <thead>
              <tr>
                {[stepName, "Power", "Gas", "Carbon", "Left"].map((h) => (
                  <th key={h} scope="col" className="px-2 py-1 first:text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {moves.map((m, i) => (
                <tr key={m.step} className="border-t border-edge">
                  <th scope="row" className="px-2 py-1 text-left font-normal">
                    {m.step}
                  </th>
                  {[m.prices.power, m.prices.gas, m.prices.carbon, spread[i]].map((v, j) => (
                    // oxlint-disable-next-line react/no-array-index-key
                    <td key={j} className="px-2 py-1">
                      {num(v, 2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}

/** What the player should take from how it went. It judges the decisions, since the outcome's partly luck. */
function lessons(game: Game, r: ReturnType<typeof result>): string[] {
  const s = SCENARIOS[game.scenario];
  const c = cover(game);
  const out: string[] = [];
  if (game.scenario === "wind") {
    out.push(
      r.wind < 0.97
        ? `The wind came in at ${pct(r.wind)} of forecast. ${c.total > r.wind ? "You’d sold more than that, so part of the hedge was a bet against yourself. That’s [[overhedged|over-hedging]]." : "You’d left enough unsold to absorb it."}`
        : `The wind came in at ${pct(r.wind)} of forecast. What was over the hedge was sold at whatever the market paid.`,
    );
    if (c.proxy > 0.2)
      out.push(
        "A good part of your hedge was gas and carbon. It cost less to put on, and left you holding the spread: [[basis|basis risk]].",
      );
  }
  if (game.scenario === "plant") {
    const left = r.prices.power - r.prices.gas - r.prices.carbon;
    const mw = held(game.trades);
    if (r.asset === 0)
      out.push(
        "The spread ended negative, so the plant stayed off. Whatever you’d locked in was still yours. Those are the two halves of the option.",
      );
    else
      out.push(
        `The plant ran, with ${price(left)} left after gas and allowances and before the £18 [[cps|support]].`,
      );
    if (Math.abs(mw.power + mw.gas) + Math.abs(mw.power + mw.carbon) > 1)
      out.push(
        "Your three legs weren’t equal, so part of it wasn’t a hedge but a position in power, gas or carbon.",
      );
  }
  if (game.scenario === "desk") {
    if (game.step < s.steps)
      out.push(
        "You hit the [[stoploss|stop-loss]]. VaR said how bad a normal bad day might be. The stop is there because several can come in a row.",
      );
    out.push(
      `You paid ${money(r.costs)} in bid-offer. ${r.costs > Math.abs(r.total) ? "That’s more than the result itself, which is the usual fate of a busy trader with thin odds." : "Every one of those trades had to earn that back first."}`,
    );
  } else out.push(`Dealing cost ${money(r.costs)}.`);
  out.push(
    r.breaches
      ? `You were outside your limits for ${plural(r.breaches, s.step)}. Each one of those lands on the risk team’s desk the same day.`
      : "You stayed inside your limits throughout, which is the part the risk team looks at.",
  );
  return out;
}

function Debrief({ game, children }: { game: Game; children: ReactNode }) {
  const s = SCENARIOS[game.scenario];
  const r = result(game);
  const rows = s.asset
    ? [
        { name: "You", value: r.total },
        { name: "Hedged nothing", value: r.asset },
        { name: "Hedged it all on day one", value: r.allAtOnce },
      ]
    : [{ name: "You", value: r.total }];
  const most = Math.max(...rows.map((x) => Math.abs(x.value)), 1);
  return (
    <Card>
      <h2 className="display text-3xl">
        {s.asset
          ? `${s.product} delivered`
          : game.step < s.steps
            ? "The book’s closed"
            : "Twenty days done"}
      </h2>
      <p className="mt-1 text-[17px]">
        You ended with <strong className="tabular-nums">{money(r.total, !s.asset)}</strong>
        {s.asset && (
          <>
            {" "}
            ({money(r.asset)} from the {game.scenario === "wind" ? "wind farm" : "plant"} and{" "}
            {money(r.hedges, true)} from the hedges)
          </>
        )}
        .
      </p>
      {rows.length > 1 && (
        <dl className="mt-4 flex flex-col gap-2.5">
          {rows.map((x, i) => (
            <div key={x.name}>
              <dt className="flex justify-between gap-3">
                <span className={i ? "" : "font-bold"}>{x.name}</span>
                <span className="font-bold tabular-nums">{money(x.value)}</span>
              </dt>
              <dd className="h-3 rounded-full bg-soft">
                <div
                  className={i ? "h-full rounded-full bg-muted" : "h-full rounded-full bg-chart"}
                  style={{ width: `${(Math.max(0, x.value) / most) * 100}%` }}
                />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {rows.length > 1 && (
        <p className="mt-3 text-[15px] text-muted">
          Whichever came out on top this time was luck. Run it again and it may be another. The
          point of hedging is a narrower range, not a higher number.
        </p>
      )}
      <div className="mt-4">
        <Verdict
          tone={r.breaches ? "fair" : "good"}
          title={
            r.breaches
              ? `Outside limits for ${plural(r.breaches, s.step)}`
              : "Inside limits all the way"
          }
        >
          {lessons(game, r).map((l) => (
            <p key={l}>
              <Rich>{l}</Rich>
            </p>
          ))}
        </Verdict>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">{children}</div>
    </Card>
  );
}

/** One game, from the first deal to how it ended. `after` is what to press once it's over. */
export function Round({
  game,
  set,
  after,
}: {
  game: Game;
  set: (g: Game) => void;
  after: ReactNode;
}) {
  const top = useRef<HTMLDivElement>(null);
  const s = SCENARIOS[game.scenario];
  const moves = path(game);
  const now = moves[game.step];
  const count = breaches(game, moves);
  return (
    <div ref={top} className="flex scroll-mt-28 flex-col gap-4">
      {game.ended ? (
        <Debrief game={game}>{after}</Debrief>
      ) : (
        <Card>
          <p className="display text-xl">
            {s.step === "month"
              ? `${plural(s.steps - game.step, "month")} to delivery`
              : `Day ${game.step + 1} of ${s.steps}`}
            {count > 0 && (
              <span className="text-bad"> · outside limits for {plural(count, s.step)}</span>
            )}
          </p>
          <LastStep game={game} moves={moves} />
          <p className="mt-1 text-[17px]">
            <strong>What&rsquo;s about: </strong>
            {now.news.text}
            {now.news.odds < 1 && (
              <span className="text-muted"> About {pct(now.news.odds)} likely.</span>
            )}
          </p>
        </Card>
      )}
      <Prices moves={moves} steps={s.steps} stepName={s.step === "month" ? "Month" : "Day"} />
      {!game.ended && (
        <>
          <Card>
            <Book game={game} now={now} />
          </Card>
          <Ticket game={game} now={now} onDeal={set} onUndo={() => set(undo(game))} />
          <Go
            className="self-start"
            onClick={() => {
              set(advance(game));
              top.current?.scrollIntoView({ block: "start" });
            }}
          >
            {game.step + 1 < s.steps ? `Next ${s.step}` : s.asset ? "Deliver" : "Last close"}{" "}
            <ArrowRight className="size-5" aria-hidden />
          </Go>
        </>
      )}
    </div>
  );
}

/** A new market, different from the last. */
export const freshGame = (scenario: ScenarioKey) => newGame(scenario, Date.now() % 1_000_000_007);

function Play({ game, set }: { game: Game; set: (g: Game | null) => void }) {
  return (
    <main className={MAIN}>
      <header className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h1 className="display text-3xl sm:text-4xl">{SCENARIOS[game.scenario].title}</h1>
        <button
          type="button"
          onClick={() => set(null)}
          className="min-h-11 font-semibold underline underline-offset-3"
        >
          Leave
        </button>
      </header>
      <Round
        game={game}
        set={set}
        after={
          <>
            <Go onClick={() => set(freshGame(game.scenario))}>Again, in a new market</Go>
            <Quiet onClick={() => set(null)}>Try another</Quiet>
          </>
        }
      />
    </main>
  );
}

export function Floor() {
  const { ready, value: game, set } = useStored(GAME);
  if (!ready) return <main className={MAIN} aria-busy />;
  if (!game)
    return (
      <Choose
        onStart={(key) => {
          set(freshGame(key));
          window.scrollTo(0, 0);
        }}
      />
    );
  return <Play game={game} set={set} />;
}
