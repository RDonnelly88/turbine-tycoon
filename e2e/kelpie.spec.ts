import { expect, test, type Page } from "@playwright/test";
import { buy, deal, newKelpie, type Buy, type Kelpie } from "../lib/kelpie/company";
import { taskFor } from "../lib/kelpie/jobs";
import { nextDay } from "../lib/kelpie/run";
import { FREEZE } from "../lib/kelpie/year";
import { doTask } from "./play";

const KEY = "spark-spread.kelpie";
const saved = (page: Page): Promise<Kelpie> => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);

/** Opens the game as it would be for someone who's already been playing. */
async function openAt(page: Page, s: Kelpie, kept: Kelpie | null = null) {
  await page.clock.install();
  await page.goto("/about");
  await page.evaluate(([a, b]) => {
    localStorage.setItem("spark-spread.kelpie", a);
    localStorage.setItem("spark-spread.kept", b);
  }, [JSON.stringify(s), JSON.stringify(kept)]);
  await page.goto("/play");
  await expect(page.getByLabel("How Kelpie stands")).toBeVisible();
}

/** A well-built company on some day of the year, with nobody waiting. */
function grown(day: number, cash = 40): Kelpie {
  let s: Kelpie = { ...newKelpie(1), cash: 500 };
  for (const what of ["farm", "farm", "desk", "office", "risk", "board", "plant", "homes", "homes"] as Buy[]) s = buy(s, what);
  s = deal(s, 50);
  while (s.day < day) s = { ...nextDay(s), live: [], trust: 80, cash, notices: [] };
  return s;
}

test("a new company: help someone, build, sell some winter, and come back to it later", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: "Play", exact: true }).last().click();
  await expect(page.getByRole("dialog", { name: "Welcome to Kelpie" })).toBeVisible();
  // Nothing moves until they're ready
  await page.clock.runFor(5000);
  expect((await saved(page)).day).toBe(0);
  await page.getByRole("button", { name: "Start work" }).click();
  await expect(async () => {
    await page.clock.runFor(1500);
    expect((await saved(page)).live.length).toBeGreaterThan(0);
  }).toPass();
  await page.getByRole("button", { name: "Pause" }).click();
  const before = await saved(page);
  await page.clock.runFor(5000);
  expect((await saved(page)).day).toBe(before.day);

  await page.getByRole("button", { name: "What did we earn?" }).click();
  await doTask(page, taskFor(before, "own-day")!);
  await expect(page.getByText("+3 know-how")).toBeVisible();
  await page.getByRole("button", { name: "Back to work" }).click();
  await expect(page.getByRole("button", { name: /Build a second wind farm/ })).toBeVisible();

  await page.getByRole("button", { name: "Build a wind farm" }).click();
  await page.getByRole("button", { name: "Wind farm, £9m" }).click();
  await page.getByRole("button", { name: /^Trading desk, / }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  await page.getByRole("button", { name: "Sell 20 MW", exact: true }).click();
  await expect(page.getByText(/^Sold 20 MW at £/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Put an idea to work/ })).toBeVisible();

  const after = await saved(page);
  expect(after).toMatchObject({ farms: 2, seats: ["desk"], sold: 20, goal: 4 });
  await page.goto("/");
  await page.getByRole("link", { name: /^Carry on from/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await saved(page)).toMatchObject({ day: after.day, seed: after.seed });
});

test("the tutorial leads to a first sale, with the clock stopped", async ({ page }) => {
  await page.clock.install();
  await page.goto("/play");
  await page.getByRole("button", { name: "Show me how" }).click();
  const coach = page.getByRole("region", { name: "Tutorial" });
  const go = () => coach.getByRole("button", { name: "Next" }).click();
  await expect(coach).toContainText("You make power, and you sell it");
  await go();
  await expect(coach).toContainText("The winter’s sold ahead");
  await go();
  const demo = page.getByRole("dialog", { name: "Why sell it now?" });
  await expect(demo).toContainText("£19.7m");
  await demo.getByRole("button", { name: "All of it" }).click();
  await expect(demo).not.toContainText("£19.7m");
  await demo.getByRole("button", { name: "Next" }).click();
  await expect(coach).toContainText("Hire some traders");
  // A reload keeps the place
  await page.reload();
  await expect(coach).toContainText("Hire some traders");
  await page.getByRole("button", { name: "Build", exact: true }).click();
  await page.getByRole("button", { name: /^Trading desk, / }).click();
  await expect(page.getByRole("dialog")).toContainText("Close this, then tap Trade");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(coach).toContainText("Make your first sale");
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  const change = page.getByLabel("What a change in the price would do");
  const before = await change.innerText();
  await page.getByRole("button", { name: "Sell 20 MW", exact: true }).click();
  await expect(page.getByText(/^Sold 20 MW at £/)).toBeVisible();
  expect(await change.innerText()).not.toBe(before);
  await page.keyboard.press("Escape");
  await expect(coach).toContainText("What to do next");
  await go();
  await page.clock.runFor(5000);
  expect((await saved(page)).day).toBe(0);
  await coach.getByRole("button", { name: "Start the clock" }).click();
  await expect(coach).toBeHidden();
  await expect(async () => {
    await page.clock.runFor(1500);
    expect((await saved(page)).day).toBeGreaterThan(0);
  }).toPass();
  // And it can be had again, or skipped
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "Show me how to play" }).click();
  await coach.getByRole("button", { name: "Skip the tutorial" }).click();
  await expect(coach).toBeHidden();
});

test("the month ends with the accounts, and the clock waits for them to be read", async ({ page }) => {
  await openAt(page, grown(90));
  await page.clock.runFor(1600);
  await expect(page.getByRole("dialog", { name: "June at Kelpie" })).toContainText("Change in cash");
  await page.clock.runFor(8000);
  expect((await saved(page)).day).toBe(91);
  await page.getByRole("button", { name: "On to July" }).click();
  await page.clock.runFor(1600);
  expect((await saved(page)).day).toBe(92);
});

test("the freeze, played well, all the way to the end", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openAt(page, grown(FREEZE - 10, 60));
  await page.getByRole("button", { name: "Fast" }).click();
  let answered = 0;
  for (let i = 0; i < 80; i++) {
    const s = await saved(page);
    const [kind, which] = (s.notices[0] ?? "").split(":");
    if (kind === "end") break;
    if (kind === "job") {
      const task = taskFor(s, which)!;
      await doTask(page, task);
      await page.getByRole("dialog").getByRole("button", { name: task.kind === "scene" ? "Right" : "Back to work" }).click();
      answered++;
    } else if (kind === "month") await page.getByRole("button", { name: /^On to|^See how it ended/ }).click();
    else await page.clock.runFor(400);
    await expect(async () => expect((await saved(page)).notices.length === 0 || (await page.getByRole("dialog").count()) > 0).toBe(true)).toPass();
  }
  expect(answered).toBeGreaterThan(7);
  await expect(page.getByRole("dialog", { name: /^Kelpie came through/ })).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Kelpie’s worth");
  expect(errors).toEqual([]);
  await page.getByRole("button", { name: "Another year, with different weather" }).click();
  await expect(page.getByRole("dialog", { name: "Welcome to Kelpie" })).toBeVisible();
});

test("running out of cash can be taken back to the start of the month", async ({ page }) => {
  const kept = grown(153);
  await openAt(page, { ...grown(160), cash: -1, ideas: [] }, kept);
  await page.clock.runFor(1600);
  await expect(page.getByRole("dialog", { name: "Kelpie has been sold" })).toBeVisible();
  await page.getByRole("button", { name: "Go back to 1 September" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await saved(page)).toMatchObject({ day: 153, over: null });
});

test("everything in the menus opens, and says what’s missing", async ({ page }) => {
  await openAt(page, { ...newKelpie(2), notices: [], cash: 0.5 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: /^Ideas/ }).click();
  await expect(page.getByRole("dialog", { name: "Ideas" })).toContainText("0 know-how");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Accounts" }).click();
  await expect(page.getByRole("dialog", { name: "Accounts" })).toContainText("Nobody’s working it out");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  await page.getByRole("button", { name: "See what it costs" }).click();
  await expect(page.getByRole("dialog", { name: "Build and hire" })).toContainText("Not enough cash");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: /^Practise/ }).click();
  await expect(page.getByRole("heading", { name: "Practice", level: 1 })).toBeVisible();
});
