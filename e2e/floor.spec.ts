import { expect, test } from "@playwright/test";

const GAMES = [
  { title: "Sell the wind", steps: 12, buttons: ["Sell"], end: "Win-27 delivered" },
  { title: "Lock in the spark", steps: 12, buttons: ["Lock in"], end: "Win-27 delivered" },
  { title: "The trading desk", steps: 20, buttons: ["Buy", "Sell"], end: "Twenty days done" },
];

for (const g of GAMES) {
  test(`${g.title} plays through to the end`, async ({ page }) => {
    await page.goto("/floor");
    await page
      .getByRole("region", { name: g.title })
      .getByRole("button", { name: "Start" })
      .click();
    // Bought and sold straight back, the desk can't reach its stop-loss
    for (const b of g.buttons) {
      await page.getByRole("button", { name: new RegExp(`^${b} at`) }).click();
    }
    for (let i = 0; i < g.steps; i++) {
      await page
        .getByRole("button", { name: /^(Next month|Next day|Deliver|Last close)$/ })
        .click();
    }
    await expect(page.getByRole("heading", { name: g.end })).toBeVisible();
    await page.getByRole("button", { name: "Again, in a new market" }).click();
    await expect(page.getByText("You hold: nothing")).toBeVisible();
  });
}

test("a deal shows up in the book, and can be undone", async ({ page }) => {
  await page.goto("/floor");
  await page
    .getByRole("region", { name: "Sell the wind" })
    .getByRole("button", { name: "Start" })
    .click();
  await page.getByRole("button", { name: "Gas + carbon" }).click();
  await page.getByRole("button", { name: /^Sell at/ }).click();
  await expect(page.getByText("0% power, 10% gas and carbon")).toBeVisible();
  await page.reload();
  await expect(page.getByText("You hold: short 25 MW of gas, short 25 MW of carbon")).toBeVisible();
  await page.getByRole("button", { name: "Undo last deal" }).click();
  await expect(page.getByText("You hold: nothing")).toBeVisible();
});
