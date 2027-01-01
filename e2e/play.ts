import { expect, type Page } from "@playwright/test";

import { range, takes } from "../lib/balance";
import { BLOCKS, best as bestPlan } from "../lib/dispatch";
import { SCENARIOS, cover, readGame, type Game } from "../lib/floor";
import { marginal } from "../lib/marking";
import { NEW_RUN, tasksOn, type Run } from "../lib/practice";
import { STEPS } from "../lib/steps";
import type { Day, Option, Task, TaskOf } from "../lib/tasks";

const worth = (o: Option) => Object.values(o.marks).reduce((a, b) => a + b, 0);
const best = (options: Option[]) => options.reduce((b, o) => (worth(o) > worth(b) ? o : b));
export const step = (key: string) => STEPS.find((s) => s.key === key)!;

/** Opens a step from the map, and one of its days. */
export async function openStep(page: Page, key: string) {
  // From another page, as loading the steps again keeps your place in it
  await page.goto("/learn");
  await page.getByRole("link", { name: /^Practice/ }).click();
  await page.getByRole("button", { name: new RegExp(step(key).title.replace("?", "\\?")) }).click();
  await expect(page.getByRole("heading", { name: step(key).title, level: 1 })).toBeVisible();
}
export const openDay = (page: Page, d: Day) =>
  page.getByRole("button", { name: new RegExp(d.title.replaceAll(/[?]/g, "\\?")) }).click();

/** The nearest guess the sliders can make that comes to £100. */
function guessed(task: TaskOf<"split">) {
  const guess = task.parts.map((p) => 5 * Math.round(p.share / 5));
  guess[0] += 100 - guess.reduce((a, b) => a + b, 0);
  return guess;
}

/** Plays a trading game to its end, a bit at a time and inside its limits. */
async function playGame(page: Page, task: TaskOf<"game">) {
  await page.getByRole("button", { name: "Start trading" }).click();
  const deal = (name: string) =>
    page.getByRole("button", { name: new RegExp(`^${name} at`) }).click();
  const live = async (): Promise<Game> =>
    readGame(
      await page.evaluate(() => JSON.parse(localStorage.getItem("spark-spread.live") ?? "null")),
    )!;
  for (let i = 0; i < SCENARIOS[task.scenario].steps; i++) {
    if (task.scenario === "desk" && i === 0) {
      await deal("Buy");
      await deal("Sell");
    }
    if (task.scenario === "plant" && i < 6) await deal("Lock in");
    if (task.scenario === "wind" && cover(await live()).total < 0.065 * i + 0.05) {
      await deal("Sell");
    }
    await page.getByRole("button", { name: /^(Next month|Next day|Deliver|Last close)$/ }).click();
  }
  await expect(page.getByRole("heading", { name: /delivered$|^Twenty days done$/ })).toBeVisible();
}

/** Does one task as well as it can be done. */
export async function doTask(page: Page, task: Task) {
  await expect(page.getByRole("heading", { name: task.title, exact: true }).first()).toBeVisible();
  const main = page.getByRole("main");
  if (task.kind === "sum") {
    await page.getByRole("textbox").fill(String(task.answer));
    await page.getByRole("button", { name: "Check" }).click();
    await expect(page.getByText("Right first time")).toBeVisible();
  }
  if (task.kind === "recon") {
    for (const d of task.deals.filter((x) => x.fault)) {
      await main.getByRole("button", { name: d.id }).click();
      await page
        .getByRole("group", { name: `What’s wrong with ${d.id}` })
        .getByRole("button", { name: d.fault!.cause })
        .click();
    }
    await page.getByRole("button", { name: /^Report \d/ }).click();
    await expect(page.getByText(/^(\d+) of \1 marks$/)).toBeVisible();
  }
  if (task.kind === "limits") {
    for (const l of task.lines) {
      await page
        .getByRole("group", { name: l.name })
        .getByRole("button", { name: l.status })
        .click();
    }
    await page.getByRole("button", { name: "Sign it off" }).click();
    await expect(page.getByText(/^(\d+) of \1 right$/)).toBeVisible();
  }
  if (task.kind === "sort") {
    for (const i of task.items) {
      await page
        .getByRole("group", { name: i.text, exact: true })
        .getByRole("button", { name: i.answer, exact: true })
        .click();
    }
    await page.getByRole("button", { name: "That’s my answer" }).click();
    await expect(page.getByText(/^(\d+) of \1 right$/)).toBeVisible();
  }
  if (task.kind === "ticket") {
    for (const f of task.fields) {
      await page
        .getByRole("group", { name: f.name, exact: true })
        .getByRole("button", { name: f.answer, exact: true })
        .click();
    }
    await page.getByRole("button", { name: "Book it" }).click();
    await expect(page.getByText(/^(\d+) of \1 right$/)).toBeVisible();
  }
  if (task.kind === "stack") {
    await main.getByRole("button", { name: task.plants[marginal(task)].name }).click();
    await expect(page.getByText("That’s the one")).toBeVisible();
  }
  if (task.kind === "dispatch") {
    for (const [i, on] of bestPlan(task).entries()) {
      if (on) await main.getByRole("button", { name: BLOCKS[i] }).click();
    }
    await page.getByRole("button", { name: /^(Run it like this|Leave it off all day)$/ }).click();
    await expect(page.getByText("The best there was")).toBeVisible();
  }
  if (task.kind === "split") {
    for (const p of task.parts) {
      await page
        .getByRole("slider", { name: p.name })
        .fill(String(guessed(task)[task.parts.indexOf(p)]));
    }
    await page.getByRole("button", { name: "Show me the bill" }).click();
    await expect(page.getByText("Very close")).toBeVisible();
  }
  if (task.kind === "balance") {
    for (const [at, picked] of range(task.moments).best.entries()) {
      const m = task.moments[at];
      if (task.moments.length > 1) {
        await expect(main.getByRole("heading", { name: m.when })).toBeVisible();
      }
      for (const [i, o] of m.offers.entries()) {
        if (takes(picked, i)) {
          await main
            .getByRole("group", { name: `Offers in ${o.where}`, exact: true })
            .getByRole("button", { name: new RegExp(`^${o.name}`) })
            .click();
        }
      }
      await page.getByRole("button", { name: "Send the orders" }).click();
    }
    await expect(page.getByText("The cheapest there was")).toBeVisible();
  }
  if (task.kind === "game") await playGame(page, task);
  if (task.kind === "choice") {
    await main.getByRole("button", { name: best(task.options).text, exact: true }).click();
    await expect(page.getByText("The right call")).toBeVisible();
  }
  if (task.kind === "note") {
    for (const s of task.slots) {
      await main.getByRole("button", { name: best(s.options).text, exact: true }).click();
    }
    await page.getByRole("button", { name: "Send it" }).click();
    await expect(page.getByText("The right call")).toHaveCount(task.slots.length);
  }
}

export const next = (page: Page) =>
  page.getByRole("button", { name: /^(Next|Finish the (day|question))$/ }).click();

/** The tasks a player who gets everything right is given, having played these steps and no others. */
export function perfectTasks(day: Day, played = STEPS) {
  const run: Run = { ...NEW_RUN, answers: {} };
  for (const s of played) {
    for (const t of s.days.flatMap((d) => d.tasks)) {
      if (t.kind === "choice") run.answers[t.id] = { picks: [t.options.indexOf(best(t.options))] };
    }
  }
  return tasksOn(run, day);
}

/** A whole step, done perfectly. */
export async function playStep(page: Page, key: string) {
  const s = step(key);
  await openStep(page, key);
  await openDay(page, s.days[0]);
  for (const d of s.days) {
    await expect(page.getByRole("heading", { name: d.title, exact: true, level: 1 })).toBeVisible();
    for (const t of perfectTasks(d, [s])) {
      await doTask(page, t);
      await next(page);
    }
    await expect(
      page.getByRole("heading", { name: /^(Day done|Question answered)$/ }),
    ).toBeVisible();
    await page.getByRole("button", { name: /^(On to|See how it went)/ }).click();
  }
  await expect(page.getByRole("heading", { name: s.verdicts[0] })).toBeVisible();
}
