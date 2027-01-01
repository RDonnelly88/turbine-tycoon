import { CAN_SEND } from "@/components/feedback";
import { Rich } from "@/components/rich";
import { Card, MAIN, PageHead } from "@/components/ui";

const OTHERS = [
  {
    name: "Stramash",
    href: "https://playstramash.vercel.app",
    what: "Five Scottish football games a day.",
  },
  {
    name: "Partick Quizzle",
    href: "https://partickquizzle.vercel.app",
    what: "A daily quiz about Partick Thistle.",
  },
  {
    name: "Golf Weather Watcher",
    href: "https://golf-weather-watcher.vercel.app",
    what: "Pick a course and a tee time, and it scores the weather out of a hundred.",
  },
  {
    name: "The Dugout",
    href: "https://the-dugout-fives.vercel.app",
    what: "Fair teams, results and a league table for your five-a-sides.",
  },
  {
    name: "Enigma",
    href: "https://enigma-cyan-omega.vercel.app",
    what: "How the code machine worked and how it was broken, with one to try.",
  },
];

const SEATS = [
  { name: "The market", does: "Watches prices and news, and tells everyone else why they moved." },
  {
    name: "The plant",
    does: "Turns gas into power when the price is worth it, and looks after the machine.",
  },
  {
    name: "The trading desk",
    does: "Sells what the company will make before it’s made, and takes a few risks of its own. The [[frontoffice|front office]].",
  },
  {
    name: "The middle office",
    does: "Books each deal, checks it against the other side’s record and gets it paid. Never deals.",
  },
  {
    name: "The risk team",
    does: "Works out what could go wrong and by how much, and speaks up when it’s getting close.",
  },
  {
    name: "The boardroom",
    does: "Decides what to build, what to spend and what to risk, and answers for all of it.",
  },
];

const RHYTHM = [
  {
    when: "Every morning",
    what: "The market team says why prices moved overnight. The gas plant gets its plan for tomorrow. The desk sells the wind and buys for the homes in the [[dayahead|day-ahead]] auction.",
  },
  {
    when: "Every half hour",
    what: "What was made is measured against what was sold, and any difference is paid for. That’s [[imbalance]]. On a windy day the grid might ring to say stop: the [[constraint|wires are full]].",
  },
  {
    when: "Every month",
    what: "Bills go out to homes. Every deal’s checked, invoiced and paid. The month’s profit is held up against the plan, and somebody explains the gap.",
  },
  {
    when: "Every three months",
    what: "Ofgem sets a new [[pricecap|price cap]], so what homes pay changes. The board looks at how much of next winter’s been sold, and what could still go wrong.",
  },
  {
    when: "Summer",
    what: "Quiet for prices and busy for people. Plants are mended, [[gasstorage|gas stores]] are filled, and a lot of the winter’s sold before anyone’s wearing a coat.",
  },
  {
    when: "Winter",
    what: "What was sold ahead is delivered, a half hour at a time. One cold, still week can matter as much as the other twenty-five.",
  },
  {
    when: "Once in a while",
    what: "A plant trips, a supplier goes bust, or a war shuts a pipeline. The plan for the day goes out of the window.",
  },
];

const REAL = [
  "The figures in “Why’s power so expensive?” Each one says who published it and when.",
  "The words, the units and the sums. A therm, a clean spark spread and VaR work here as they do on a real desk.",
  "The way the work’s split up, so that whoever does a deal is never the one who checks it or pays for it. Most big firms are set up like this.",
  "Merit order pricing, start costs, CfD rounds, calls from the grid, imbalance, margin calls and the supplier of last resort. They’re simplified, and they all happen.",
  "[[remit|REMIT]] and [[ifrs9|IFRS 9]], the rules on inside information and on how hedges are accounted for.",
  "The carbon tax on gas plants, Carbon Price Support, at £18 a tonne.",
];

export function About() {
  return (
    <main className={MAIN}>
      <PageHead
        title="About"
        help="Why I made this, who does what at a power company, and which parts of the game are real."
      />
      <div className="flex flex-col gap-4">
        <Card>
          <h2 className="display text-2xl">Why I made this</h2>
          <div className="mt-2 flex max-w-[66ch] flex-col gap-3">
            <p>
              I’ve always loved games like Theme Hospital and RollerCoaster Tycoon, so I wanted to
              see if I could make a little one about the energy business.
            </p>
            <p>
              It’s a hobby project, made for myself with Claude Code. It started small and I kept
              adding to it, which is why there’s a glossary, a trading floor and a cat.
            </p>
            <p>
              Have a go, and let me know what you think.
              {CAN_SEND && " There’s a button for that at the bottom of the page."}
            </p>
            <p className="display text-xl">Ross</p>
          </div>
          <h3 className="mt-6 text-lg font-bold">My other daft apps</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {OTHERS.map((o) => (
              <li key={o.href}>
                <a
                  href={o.href}
                  target="_blank"
                  rel="noopener"
                  className="block h-full rounded-xl bg-soft px-4 py-3"
                >
                  <span className="font-bold underline underline-offset-2">{o.name}</span>
                  <span className="mt-0.5 block">{o.what}</span>
                </a>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="display text-2xl">Who does what</h2>
          <ol className="mt-3 grid gap-2">
            {SEATS.map((s) => (
              <li key={s.name} className="rounded-xl bg-soft px-4 py-3">
                <h3 className="text-lg font-bold">{s.name}</h3>
                <p>
                  <Rich>{s.does}</Rich>
                </p>
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <h2 className="display text-2xl">A year at a power company</h2>
          <dl className="mt-2">
            {RHYTHM.map((r) => (
              <div
                key={r.when}
                className="border-t border-edge py-3 first:border-0 sm:grid sm:grid-cols-[150px_1fr] sm:gap-4"
              >
                <dt className="font-bold">{r.when}</dt>
                <dd>
                  <Rich>{r.what}</Rich>
                </dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <h2 className="display text-2xl">What&rsquo;s real</h2>
          <ul className="mt-2">
            {REAL.map((r) => (
              <li key={r} className="border-t border-edge py-3 first:border-0">
                <Rich>{r}</Rich>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="display text-2xl">What&rsquo;s made up</h2>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
            <li>
              Kingsley Power, Greenwatt Morton, their people, their power stations and their rules.
              The rules are built the way these usually are, but each firm&rsquo;s are different.
            </li>
            <li>
              What things cost. Prices to build are cut down so that a year’s enough to grow in.
              Your £9m wind farm is a small share of a much bigger bill, with a lender paying the
              rest.
            </li>
            <li>
              Ruth’s savings. A real owner might lend a company money, but they’d want more than a
              biscuit for it. The lenders’ discount is made up too, though real ones do care how
              much of the winter’s covered.
            </li>
            <li>
              One price a day, and one wind speed for all of Britain. Real power’s traded every half
              hour, and it’s always windy somewhere.
            </li>
            <li>
              The names. If you follow Partick Thistle, a few of them might ring a bell. Nobody here
              is a real person.
            </li>
            <li>
              The other ways to start. “Just the winter” is the same last two months, with the
              company already built.
            </li>
            <li>Know-how. Nobody’s found a way to put it in the bank.</li>
            <li>
              The week in February. Prices like those have happened, though not all of it to one
              company at once.
            </li>
            <li>
              <Rich>
                {
                  "How quick a [[cfd|CfD]] is. A real farm waits months to hear and years to be built, its strike price goes up with inflation, and nearly all of the 20 years come after February. The £92 and the £72 are real, in 2024 money."
                }
              </Rich>
            </li>
            <li>
              The offers when you&rsquo;re running the grid, and the few gales a year that stop your
              wind farms. The real grid has thousands of offers to choose from, and full wires far
              more often.
            </li>
            <li>
              Britain&rsquo;s plants in the market step. The order&rsquo;s right, and the sizes and
              costs are rounded.
            </li>
            <li>
              The prices. They start near where the GB market was in late December 2026, then follow
              the story.
            </li>
            <li>
              <Rich>
                {
                  "The VaR here assumes normal daily moves with fixed [[volatility]] and [[correlation]]. Real desks mostly use past price moves or simulation, over hundreds of points on the curve."
                }
              </Rich>
            </li>
            <li>
              The trading floor deals in one season only, with a simple spread and no margin calls.
              Real wind is hedged period by period, and shaped.
            </li>
            <li>
              Carbon per MWh uses 0.184 tonnes for each MWh of gas and a plant that&rsquo;s 49.13%
              efficient, the usual figure for GB spark spreads.
            </li>
          </ul>
        </Card>
        <Card>
          <h2 className="display text-2xl">What&rsquo;s kept</h2>
          <p className="mt-2 max-w-[66ch]">
            Your game and your scores stay on your own device. Visits are counted, without cookies
            or names. If you send a note with &ldquo;Tell me what you think&rdquo;, your words and
            the page you were on are kept, and nothing else.
          </p>
        </Card>
      </div>
    </main>
  );
}
