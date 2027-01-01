<p align="center">
  <img src="app/icon.svg" width="112" alt="Turbine Tycoon's icon: a dark wind turbine with a red hub, on sunny yellow" />
</p>

<h1 align="center">Turbine Tycoon</h1>

<p align="center"><strong>Run a wind company, and get it through the winter.</strong></p>

<p align="center">
  <a href="https://playturbinetycoon.vercel.app"><img alt="Play at playturbinetycoon.vercel.app" src="https://img.shields.io/badge/play-playturbinetycoon.vercel.app-d63a1a?style=for-the-badge&logo=vercel&logoColor=white" /></a>
</p>

<p align="center">
  <a href="https://github.com/RDonnelly88/turbine-tycoon/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/RDonnelly88/turbine-tycoon/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0b2f35?logo=nextdotjs&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0b2f35?logo=react&logoColor=61dafb" />
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-0b2f35?logo=typescript&logoColor=3178c6" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-0b2f35?logo=tailwindcss&logoColor=38bdf8" />
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-0b2f35?logo=nodedotjs&logoColor=5fa04e" />
  <img alt="Tested with Vitest and Playwright" src="https://img.shields.io/badge/tested_with-Vitest_%26_Playwright-ffcb2e?logo=vitest&logoColor=0b2f35" />
  <a href="https://playturbinetycoon.vercel.app/why"><img alt="Figures: Ofgem, NESO and UCL" src="https://img.shields.io/badge/figures-Ofgem%2C_NESO_%26_UCL-0c4b53" /></a>
</p>

<p align="center">
  <a href="https://playturbinetycoon.vercel.app"><img src="app/opengraph-image.png" width="720" alt="The company seen from above, with its office and wind farms" /></a>
</p>

---

It's April. You've been handed a small, made-up power company with one wind farm, one analyst and a ginger and
white cat called Ron. Build it up, sell the winter before it arrives, and get everyone through the February freeze
ahead of Greenwatt Morton down the road.

- **Play.** The clock runs, prices move, and work turns up on people's desks. Spend the money on wind farms, a gas
  plant, homes to supply and people to run it all. There are five ways to start, and "Just the winter" takes about
  five minutes.
- **Challenges.** Everyone who starts in the same week gets the same weather and prices. A link carries the year, the
  start and the score to beat.
- **Why's power so expensive?** Short answers, with who published each figure and when.
- **Practice.** Five puzzles about the grid and your bill, then the jobs at a power company one at a time.
- **The trading floor.** Sell a wind farm's power ahead, lock in a gas plant's margin, or run a trading book. A new
  market every time.
- **Drills.** Ten questions at a time, words and sums. The words you know least come first.
- **Glossary.** What each word means, and why it matters.

Tap anybody on the map to see what they're thinking, the sheep included.

There's no account and nothing to sign up for. Progress stays in the player's browser. The menu only has Play, Learn
and About: the rest is found through `/learn`, and `/about` says which parts are real.

## Running it

```bash
npm install
npm run dev
```

```bash
npm run check       # types, lint, formatting, dead code, unit tests
npm run e2e         # browser tests, on a desktop and a phone
npm run e2e:shots   # screenshots of every screen, into e2e/screenshots/
npm run artifact    # the whole game as one file, dist/index.html
npm run pictures    # the link preview and the phone icons, from a running build
```

## Layout

|                                                      |                                                                                                                                         |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/kingsley/`                                      | The company: the year's prices and weather, money, jobs, goals and the freeze                                                           |
| `lib/kingsley/starts.ts`, `rival.ts`, `challenge.ts` | The five starts, the other company, and links to a year                                                                                 |
| `lib/sound.ts`, `hooks/use-noises.ts`                | The noises, made in the browser. Off until they're turned on                                                                            |
| `components/play/`                                   | The play screen and its sheets                                                                                                          |
| `components/world.tsx`, `lib/kingsley/map.ts`        | The company seen from above, and where things are in it                                                                                 |
| `lib/queries.ts`, `lib/api.ts`                       | Everything the site asks for or sends, through React Query                                                                              |
| `lib/motion.ts`, `components/moving.tsx`             | How things move, with Motion                                                                                                            |
| `lib/steps/`                                         | The practice steps: every task, answer and reply                                                                                        |
| `lib/today.ts`                                       | The real figures and their sources. **The price cap changes every three months**, so this needs a look each quarter                     |
| `lib/balance.ts`                                     | Balancing the grid: offers, what they cost, and the cheapest way through                                                                |
| `lib/site.ts`                                        | The address, and what each page says about itself when it's shared or searched for                                                      |
| `lib/moved.ts`                                       | The handover from the old address, for when it was called Spark Spread. What's saved still goes by the old name, so nobody loses a game |
| `lib/company.ts`                                     | The practice steps' cash, profit and trust, and what follows the player to the boardroom                                                |
| `lib/market.ts`, `lib/book.ts`                       | The two weeks of prices, and what Kingsley owns and has sold                                                                            |
| `lib/units.ts`, `lib/risk.ts`                        | Conversions, spark spreads, VaR                                                                                                         |
| `lib/marking.ts`, `lib/practice.ts`                  | Marks, worked out from the answers each time                                                                                            |
| `lib/floor.ts`                                       | The trading floor: prices, dealing, Profit at Risk, how it ends                                                                         |
| `lib/drills.ts`, `lib/terms.ts`                      | The drills and the glossary                                                                                                             |
| `artifact/`                                          | What stands in for Next.js in the one-file build                                                                                        |

The tutorial (`lib/kingsley/lesson.ts`) runs on the real game with its clock stopped. Sums come with the constants and
conversions they need, ready to tap in (`lib/handy.ts`).

## How it's kept fair

Answers that can be worked out are worked out, from the same functions the game uses, so changing a price changes every
sum and sentence that rests on it. The tests check that every choice has one best answer, that it isn't given away by
being the longest, and that no sum is missing a number it needs.

Robot players run whole years of the game, to check that playing well pays, that ignoring everyone doesn't, and that
the money adds up. You can't win by doing nothing. They've tried.

## Deploying

Vercel deploys `main`. Visits are counted with Web Analytics, which uses no cookies. "Tell me what you think" posts to
`app/api/feedback`, which keeps each note as a text file in a private Blob store. It needs `BLOB_READ_WRITE_TOKEN`, and
answers 503 without it. The notes are in the project's Storage tab.

## Credit

The figures in "Why's power so expensive?" are from Ofgem, NESO, UCL, the Scottish Parliament's research service, the
UK Government and the Energy & Climate Intelligence Unit. Each is linked where it's used. Everyone in the game is made
up, and so are the companies. Inspired by Theme Hospital and RollerCoaster Tycoon.
