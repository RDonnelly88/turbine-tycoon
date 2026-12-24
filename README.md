# Turbine Tycoon

A wee tycoon game about running a wind company. You're given a small, made-up power company
in April, with one wind farm and one analyst, and you try to get it through February,
ahead of Greenwatt Morton down the road.

- **Play.** The clock runs, prices move, and work turns up on people's desks. Spend the
  money on wind farms, a gas plant, homes to supply and people to run it all. Sell the
  winter before it comes. Then the freeze arrives. There are five ways to start, and "Just the winter"
  takes about five minutes.
- **Challenges.** Everyone who starts in the same week gets the same weather and prices. A link carries
  the year, the start and the score to beat, so there's nothing to keep on a server.
- **Learn the ropes.** The rest of these are found through `/learn`. The top menu's only Play, Learn and About.
- **Why's power so expensive?** Short answers with sources at `/why`, and five puzzles in
  Practice: share out a bill, take the wind away, clear a full wire, run the grid for an evening, weigh up the fixes.
- **Practice.** The jobs at a power company one at a time, in six more steps: the market, the gas plant, the
  trading desk, the middle office, the risk team and the boardroom. Any can be done first.
- **The trading floor.** Sell a wind farm's power ahead, lock in a gas plant's margin, or run
  a trading book. A new market every time.
- **Drills.** Ten questions at a time, words and sums. The words you know least come first.
- **Glossary.** What each word means, and why it matters.

Tap anybody on the map to see what they’re thinking. `/about` says why it was made and which parts are real. There's no account: progress stays in the player's browser.

On Vercel, visits are counted with Web Analytics, which uses no cookies. "Tell me what you think"
posts to `app/api/feedback`, which keeps each note as a text file in a private Blob store. It needs
`BLOB_READ_WRITE_TOKEN`, and answers 503 without it. Read the notes in the project's Storage tab.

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
| `lib/kingsley/` | The company: the year's prices and weather, money, jobs, goals and the freeze |
| `lib/kingsley/starts.ts`, `rival.ts`, `challenge.ts` | The five starts, the other company, and links to a year |
| `lib/sound.ts`, `hooks/use-noises.ts` | The noises, made in the browser. Off until they're turned on |
| `components/play/` | The play screen and its sheets |
| `components/world.tsx`, `lib/kingsley/map.ts` | The company seen from above, and where things are in it |
| `lib/steps/` | The practice steps: every task, answer and reply |
| `lib/today.ts` | The real figures and their sources. **The price cap changes every three months**, so this needs a look each quarter |
| `lib/balance.ts` | Balancing the grid: offers, what they cost, and the cheapest way through |
| `lib/site.ts` | The address, and what each page says about itself when it's shared or searched for |
| `lib/moved.ts` | The handover from the old address, for when it was called Spark Spread. What's saved still goes by the old name, so nobody loses a game |
| `lib/company.ts` | The practice steps' cash, profit and trust, and what follows the player to the boardroom |
| `lib/market.ts`, `lib/book.ts` | The two weeks of prices, and what Kingsley owns and has sold |
| `lib/units.ts`, `lib/risk.ts` | Conversions, spark spreads, VaR |
| `lib/marking.ts`, `lib/practice.ts` | Marks, worked out from the answers each time |
| `lib/floor.ts` | The trading floor: prices, dealing, Profit at Risk, how it ends |
| `lib/drills.ts`, `lib/terms.ts` | The drills and the glossary |
| `artifact/` | What stands in for Next.js in the one-file build |

The tutorial (`lib/kingsley/lesson.ts`) runs on the real game with its clock stopped. Sums come with the constants and conversions they need, ready to tap in (`lib/handy.ts`), and
the tests check none are missing. Answers that can be worked out are worked out, from the same functions the game uses, so
changing a price changes every sum and sentence that rests on it. The tests check that
every choice has one best answer, that it isn't given away by being the longest, and that
the limits page agrees with the policy. Robot players run whole years of the game, to
check that playing well pays, that ignoring everyone doesn't, and that the money adds up.
