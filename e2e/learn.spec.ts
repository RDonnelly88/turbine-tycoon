import { expect, test } from "@playwright/test";
import { TERMS } from "../lib/terms";

test("a round of words is ten questions, and remembers what’s known", async ({ page }) => {
  await page.goto("/drills");
  await page.getByRole("button", { name: "Words" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 10; i++) {
    const asked = await page.getByRole("main").locator("p.text-lg").innerText();
    await page.getByRole("button", { name: TERMS.find((t) => t.is === asked)!.name, exact: true }).click();
    await expect(page.getByText("Yes", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
  }
  await expect(page.getByText("10 out of 10")).toBeVisible();
  const known = await page.evaluate(() => JSON.parse(localStorage.getItem("spark-spread.known") ?? "{}"));
  expect(Object.values(known)).toEqual(Array(10).fill(1));
});

test("a round of sums can be got through by being shown", async ({ page }) => {
  await page.goto("/drills");
  await page.getByRole("button", { name: "Sums" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole("button", { name: "Show me" }).click();
    await page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
  }
  await expect(page.getByText("0 out of 10")).toBeVisible();
});

test("a round of long or short says why, and links to how it works", async ({ page }) => {
  await page.goto("/drills");
  await page.getByRole("button", { name: "Long or short?" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole("button", { name: "Long", exact: true }).click();
    await expect(page.getByText(/^If the price goes up, /)).toBeVisible();
    await page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
  }
  await expect(page.getByText(/^\d+ out of 10$/)).toBeVisible();
});

test("the glossary finds a word by name first", async ({ page }) => {
  await page.goto("/terms");
  await page.getByRole("searchbox").fill("var");
  await expect(page.locator("dt").first()).toHaveText(/Variation margin|Value at Risk/);
  await page.getByRole("searchbox").fill("zzz");
  await expect(page.getByText("Nothing by that name.")).toBeVisible();
});

for (const path of ["/", "/play", "/practice", "/floor", "/drills", "/terms", "/about", "/nowhere"])
  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });

test("long and short are explained, with something to try", async ({ page }) => {
  await page.goto("/terms");
  await page.getByRole("searchbox").fill("short");
  await expect(page.locator("dt").first()).toHaveText("Short");
  await page.getByRole("button", { name: "Long, short and flat, explained" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Short" });
  await expect(sheet.getByText("You’re short 100 MWh")).toBeVisible();
  await expect(sheet.getByText("£2k worse off")).toBeVisible();
  const have = sheet.getByRole("group", { name: "You own, make or have bought" });
  await have.getByRole("button", { name: "100" }).click();
  await expect(sheet.getByText("You’re flat", { exact: true })).toBeVisible();
  await have.getByRole("button", { name: "150" }).click();
  await expect(sheet.getByText("You’re long 50 MWh")).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
});
