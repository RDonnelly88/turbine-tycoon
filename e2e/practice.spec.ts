import { expect, test } from "@playwright/test";

import { STEPS } from "../lib/steps";
import { next, openDay, openStep, playStep, step } from "./play";

for (const s of STEPS) {
  test(`a perfect go at ${s.title.toLowerCase()}`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await playStep(page, s.key);
    // A score for each day, and the three skills
    await expect(page.getByText("100%")).toHaveCount(s.days.length + 3);
    expect(errors).toEqual([]);
  });
}

test("what happens in one seat turns up in the boardroom", async ({ page }) => {
  test.setTimeout(180_000);
  await openStep(page, "board");
  await openDay(page, step("board").days[0]);
  await expect(page.getByText("Nothing yet.")).toBeVisible();
  await expect(page.getByLabel("How Kingsley stands")).toContainText("Trust60");
  await playStep(page, "plant");
  await openStep(page, "board");
  await openDay(page, step("board").days[0]);
  await expect(
    page.getByLabel("What you bring with you").getByRole("listitem").first(),
  ).toBeVisible();
  await expect(page.getByLabel("How Kingsley stands")).toContainText("Trust66");
});

test("picks up where it was left, and only opens the next day once this one’s done", async ({
  page,
}) => {
  await openStep(page, "risk");
  await expect(page.getByRole("button", { name: /Where did the money go/ })).toBeDisabled();
  await openDay(page, step("risk").days[0]);
  await next(page);
  await expect(page.getByRole("heading", { name: "The morning screen" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "The morning screen" })).toBeVisible();
});

test("the back button goes up a level at a time", async ({ page }) => {
  await openStep(page, "market");
  await openDay(page, step("market").days[0]);
  await expect(
    page.getByRole("heading", { name: step("market").days[0].title, level: 1 }),
  ).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "The market", level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Practice", level: 1 })).toBeVisible();
});

test("the menu leads back to the map, and it can all be started again", async ({ page }) => {
  await openStep(page, "market");
  await openDay(page, step("market").days[0]);
  await next(page);
  await page.getByRole("navigation").getByRole("link", { name: "Learn" }).click();
  await page.getByRole("link", { name: /^Practice/ }).click();
  await expect(page.getByRole("heading", { name: "Practice", level: 1 })).toBeVisible();
  await expect(page.getByText("0 of 3 days done")).toBeVisible();
  await page.getByRole("button", { name: "Start practice again" }).click();
  await page.getByRole("button", { name: "Start again", exact: true }).click();
  await expect(page.getByText("0 of 3 days done")).toHaveCount(0);
});

test("gives a sum a second go, takes a whole sum, and explains words", async ({ page }) => {
  await openStep(page, "risk");
  await openDay(page, step("risk").days[0]);
  await next(page);
  await page.getByRole("button", { name: "therm", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Therm" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await next(page);
  await page.getByRole("textbox").fill("170");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText("Not that. One more go.")).toBeVisible();
  await page.getByRole("textbox").fill("170 / 100 / 0.0293071");
  await expect(page.getByText("= 58.01")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Right, second go")).toBeVisible();
  await page.getByRole("button", { name: "Crib sheet" }).click();
  await expect(page.getByRole("dialog", { name: "Crib sheet and policy" })).toBeVisible();
});

test("a sum can be tapped together, and the wrong size doesn’t cost a go", async ({
  page,
  isMobile,
}) => {
  await openStep(page, "risk");
  await openDay(page, step("risk").days[0]);
  await next(page);
  await next(page);
  const box = page.getByRole("textbox");
  const handy = page.getByRole("group", { name: "Handy numbers" });
  // In pence, so it's a hundred times too big
  await box.fill("170");
  await handy.getByRole("button", { name: /MWh in a therm/ }).click();
  await expect(box).toHaveValue("170 ÷ 0.0293071 ");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText("100 times too big. Divide by 100. That go’s free.")).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: "Divided by" }).click();
  else {
    await box.press("End");
    await box.pressSequentially("/ ");
  }
  await handy.getByRole("button", { name: /pence into pounds/ }).click();
  await expect(page.getByText("= 58.01")).toBeVisible();
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByText("Right first time")).toBeVisible();
});
