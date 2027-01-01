import { expect, test } from "@playwright/test";

import { ROUTES, SITE } from "../lib/site";
import { TERMS } from "../lib/terms";
import { next, openDay, openStep, step } from "./play";

test("a round of words is ten questions, and remembers what’s known", async ({ page }) => {
  await page.goto("/drills");
  await page.getByRole("button", { name: "Words" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 10; i++) {
    const asked = await page.getByRole("main").locator("p.text-lg").innerText();
    await page
      .getByRole("button", { name: TERMS.find((t) => t.is === asked)!.name, exact: true })
      .click();
    await expect(page.getByText("Yes", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^(Next|Finish)$/ }).click();
  }
  await expect(page.getByText("10 out of 10")).toBeVisible();
  const known = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("spark-spread.known") ?? "{}"),
  );
  expect(Object.values(known)).toEqual(new Array(10).fill(1));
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
  // With nothing to find, it starts with the basics and the wind, and ends with the accounts
  await page.getByRole("searchbox").fill("");
  await expect(page.getByRole("main").getByRole("heading", { level: 2 }).first()).toHaveText(
    "The basics",
  );
  await page.getByRole("button", { name: "Wind and renewables" }).click();
  await expect(page.locator("dt").filter({ hasText: /^Wind farm$/ })).toBeVisible();
  await expect(page.locator("dt").filter({ hasText: /^Value at Risk$/ })).toHaveCount(0);
});

test("everything to learn from is one tap from Learn, with a way back", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Pages" });
  await expect(menu.getByRole("link")).toHaveText(["Play", "Learn", "About"]);
  await page
    .getByRole("main")
    .getByRole("link", { name: /^Learn the ropes/ })
    .click();
  for (const name of [
    "Why’s power so expensive?",
    "Practice",
    "Drills",
    "The trading floor",
    "Glossary",
  ]) {
    await expect(page.getByRole("heading", { name: "Learn the ropes", level: 1 })).toBeVisible();
    await page
      .getByRole("main")
      .getByRole("link", { name: new RegExp(`^${name.replace("?", "\\?")}`) })
      .click();
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Learn" })).toHaveAttribute("aria-current", "true");
    await page.getByRole("link", { name: "Learn the ropes" }).click();
  }
});

test("the menu’s on one line on a small phone, and the colours can be changed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  expect((await page.getByRole("banner").boundingBox())!.height).toBeLessThanOrEqual(60);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
});

test("About says why it was made, and has the other apps", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 2 }).first()).toHaveText("Why I made this");
  for (const [name, host] of [
    ["Stramash", "playstramash"],
    ["Partick Quizzle", "partickquizzle"],
    ["Golf Weather Watcher", "golf-weather-watcher"],
    ["The Dugout", "the-dugout-fives"],
    ["Enigma", "enigma-cyan-omega"],
  ]) {
    await expect(page.getByRole("link", { name: new RegExp(`^${name}`) })).toHaveAttribute(
      "href",
      `https://${host}.vercel.app`,
    );
  }
});

for (const path of [
  "/",
  "/play",
  "/learn",
  "/why",
  "/practice",
  "/floor",
  "/drills",
  "/terms",
  "/about",
  "/nowhere",
]) {
  test(`${path} never scrolls sideways`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
  });
}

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

test("every page can be found, and has a picture for when it’s shared", async ({ request }) => {
  const map = await (await request.get("/sitemap.xml")).text();
  expect(await (await request.get("/robots.txt")).text()).toContain("Allow: /");
  for (const path of ROUTES) {
    const answer = await request.get(path);
    expect(answer.headers()["x-robots-tag"], path).toBeUndefined();
    const html = await answer.text();
    expect(html, path).not.toContain("noindex");
    expect(map).toContain(`<loc>${SITE}${path === "/" ? "" : path}</loc>`);
    for (const tag of ["og:title", "og:description"]) {
      expect(html, `${path} ${tag}`).toContain(`property="${tag}"`);
    }
    const picture = /property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? "";
    expect(picture, path).toContain(SITE);
    const got = await request.get(picture.replace(SITE, ""));
    expect(got.headers()["content-type"], path).toBe("image/png");
  }
});

test("the short answers lead to their puzzles", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Why’s power so expensive/ }).click();
  await expect(
    page.getByRole("heading", { name: "Why’s power so expensive?", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /^Ofgem/ })).toHaveAttribute(
    "href",
    /ofgem\.gov\.uk/,
  );
  await page.getByRole("link", { name: "Clear the wires" }).click();
  await expect(
    page.getByRole("heading", { name: "Why’s good wind going to waste?", level: 1 }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Why’s good wind going to waste?", level: 1 }),
  ).toBeVisible();
});

test("the grid can’t be left out of balance, or use the same water twice", async ({ page }) => {
  await openStep(page, "why");
  await openDay(page, step("why").days[3]);
  await next(page);
  const send = page.getByRole("button", { name: "Send the orders" });
  await expect(send).toBeDisabled();
  await page.getByRole("button", { name: /^Peakers/ }).click();
  await expect(page.getByText("300 MW short")).toBeVisible();
  await expect(send).toBeDisabled();
  await page.getByRole("button", { name: /^Peakers/ }).click();
  await page.getByRole("button", { name: /^Pumped hydro/ }).click();
  await send.click();
  await expect(page.getByRole("heading", { name: "18:00" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Pumped hydro/ })).toBeDisabled();
});

test("the old address sends people on, with their game, and only once", async ({
  page,
  baseURL,
}) => {
  const old = "https://playsparkspread.vercel.app";
  // Both addresses are really the build that's being tested
  for (const site of [old, SITE]) {
    await page.route(`${site}/**`, async (route) => {
      const { pathname, search } = new URL(route.request().url());
      await route.fulfill({
        response: await route.fetch({ url: `${baseURL}${pathname}${search}` }),
      });
    });
  }
  const keep = (to: string, day: number) =>
    page.evaluate(
      ([k, d]) => localStorage.setItem(k, JSON.stringify({ day: Number(d) })),
      [to, String(day)],
    );
  const has = () => page.evaluate(() => ({ ...localStorage }));
  // Something on the old site to begin with: a page that isn't one of ours has no script to send us on
  const visitOld = async (day: number) => {
    await page.goto(`${old}/icon.svg`);
    await keep("spark-spread.kelpie", day);
    await keep("spark-spread.kept", day - 1);
    await page.evaluate(() => localStorage.setItem("spark-spread.theme", "dark"));
    await page.goto(`${old}/terms?a=1`);
    await page.waitForURL(`${SITE}/terms?a=1`);
  };
  // They've had a quick go at the new one already, and didn't get as far
  await page.goto(`${SITE}/icon.svg`);
  await keep("spark-spread.kelpie", 5);
  await visitOld(200);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await has()).toMatchObject({
    "spark-spread.kelpie": '{"day":200}',
    "spark-spread.kept": '{"day":199}',
    "spark-spread.moved": "1",
  });
  // An old game never comes back over a new one
  await keep("spark-spread.kelpie", 20);
  await visitOld(210);
  expect((await has())["spark-spread.kelpie"]).toBe('{"day":20}');
  // Pages are still fetching ahead when it ends, which would fail it
  await page.unrouteAll({ behavior: "ignoreErrors" });
});
