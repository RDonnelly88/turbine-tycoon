# Spark Spread

A little tycoon game about the energy business. You're given a small, made-up power company
in April, with one wind farm and one analyst, and you try to get it through February.

- **Play.** The clock runs, prices move, and work turns up on people's desks. Spend the
  money on wind farms, a gas plant, homes to supply and people to run it all. Sell the
  winter before it comes. Then the freeze arrives.
- **Why's power so expensive?** Short answers with sources at `/why`, and four puzzles in
  Practice: share out a bill, clear a full wire, run the grid for an evening, weigh up the fixes.
- **Practice.** The jobs at a power company one at a time, in six more steps: the market, the gas plant, the
  trading desk, the middle office, the risk team and the boardroom. Any can be done first.
- **The trading floor.** Sell a wind farm's power ahead, lock in a gas plant's margin, or run
  a trading book. A new market every time.
- **Drills.** Ten questions at a time, words and sums. The words you know least come first.
- **Glossary.** What each word means, and why it matters.

`/about` says which parts are real. There's no server and no
account: progress stays in the player's browser.

## Running it

```bash
npm install
npm run dev
```

```bash
npm run check       # typecheck, lint, knip, unit tests
npm run e2e         # browser tests, on a desktop and a phone
npm run e2e:shots   # screenshots of every screen, into e2e/screenshots/
npm run artifact    # the whole game as one file, dist/index.html
npm run pictures    # the link preview and the phone icons, from a running build
```

## Layout

| | |
|---|---|
| `lib/kelpie/` | The company: the year's prices and weather, money, jobs, goals and the freeze |
| `components/play/` | The play screen and its sheets |
| `components/world.tsx`, `lib/kelpie/map.ts` | The company seen from above, and where things are in it |
| `lib/steps/` | The practice steps: every task, answer and reply |
| `lib/today.ts` | The real figures and their sources. **The price cap changes every three months**, so this needs a look each quarter |
| `lib/balance.ts` | Balancing the grid: offers, what they cost, and the cheapest way through |
| `lib/site.ts` | The address, and what each page says about itself when it's shared or searched for |
| `lib/company.ts` | The practice steps' cash, profit and trust, and what follows the player to the boardroom |
| `lib/market.ts`, `lib/book.ts` | The two weeks of prices, and what Kelpie owns and has sold |
| `lib/units.ts`, `lib/risk.ts` | Conversions, spark spreads, VaR |
| `lib/marking.ts`, `lib/practice.ts` | Marks, worked out from the answers each time |
| `lib/floor.ts` | The trading floor: prices, dealing, Profit at Risk, how it ends |
| `lib/drills.ts`, `lib/terms.ts` | The drills and the glossary |
| `artifact/` | What stands in for Next.js in the one-file build |

The tutorial (`lib/kelpie/lesson.ts`) runs on the real game with its clock stopped. Sums come with the constants and conversions they need, ready to tap in (`lib/handy.ts`), and
the tests check none are missing. Answers that can be worked out are worked out, from the same functions the game uses, so
changing a price changes every sum and sentence that rests on it. The tests check that
every choice has one best answer, that it isn't given away by being the longest, and that
the limits page agrees with the policy. Robot players run whole years of the game, to
check that playing well pays, that ignoring everyone doesn't, and that the money adds up.
