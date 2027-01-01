import { test, type Page } from "@playwright/test";

import { doTask, next, openDay, openStep, perfectTasks, step } from "./play";

// The visual record, in both themes. Look at these after any visual change.
for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test.use({ colorScheme: theme });

    async function snap(page: Page, title: string, project: string) {
      await page.waitForLoadState("networkidle");
      await page.screenshot({
        path: `e2e/screenshots/${project}-${title}-${theme}.png`,
        fullPage: true,
      });
    }

    test("pages", async ({ page }, { project }) => {
      for (const path of [
        "",
        "play",
        "learn",
        "why",
        "practice",
        "floor",
        "drills",
        "terms",
        "about",
      ]) {
        await page.goto(`/${path}`);
        await snap(page, path || "home", project.name);
      }
    });

    for (const key of ["market", "plant", "desk", "office", "risk", "board"]) {
      test(`a day in ${key}`, async ({ page }, { project }) => {
        test.setTimeout(120_000);
        const { days } = step(key);
        // The one with the tasks that look different
        const day = days[key === "market" || key === "plant" || key === "desk" ? 1 : 0];
        await page.goto("/");
        await page.evaluate(
          (done) =>
            localStorage.setItem(
              "spark-spread.practice",
              JSON.stringify({ done, answers: {}, read: [] }),
            ),
          days.slice(0, days.indexOf(day)).map((d) => d.id),
        );
        await openStep(page, key);
        await snap(page, `${key}-days`, project.name);
        await openDay(page, day);
        for (const t of perfectTasks(day, [])) {
          await snap(page, `${t.id}-a`, project.name);
          await doTask(page, t);
          if (t.kind !== "scene") await snap(page, `${t.id}-b`, project.name);
          await next(page);
        }
        await snap(page, `${day.id}-done`, project.name);
      });
    }

    test("the floor", async ({ page }, { project }) => {
      await page.goto("/");
      await page.evaluate(() =>
        localStorage.setItem(
          "spark-spread.floor",
          JSON.stringify({ scenario: "wind", seed: 12, step: 0, trades: [], ended: false }),
        ),
      );
      await page.goto("/floor");
      for (let i = 0; i < 5; i++) {
        await page.getByRole("button", { name: /^Sell at/ }).click();
        await page.getByRole("button", { name: "Next month" }).click();
      }
      await snap(page, "floor-play", project.name);
      for (let i = 0; i < 7; i++) {
        await page.getByRole("button", { name: /^(Next month|Deliver)$/ }).click();
      }
      await snap(page, "floor-over", project.name);
    });
  });
}
