import { expect, test, type Page } from "@playwright/test";

import { buy, deal, newKingsley, tick, type Buy, type Kingsley } from "../lib/kingsley/company";
import { DATED, taskFor } from "../lib/kingsley/jobs";
import { nextDay } from "../lib/kingsley/run";
import { FREEZE } from "../lib/kingsley/year";
import { doTask } from "./play";

const KEY = "spark-spread.kelpie";
const saved = (page: Page): Promise<Kingsley> =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY);

/** Opens the game as it would be for someone who's already been playing. */
async function openAt(page: Page, s: Kingsley, kept: Kingsley | null = null) {
  await page.clock.install();
  await page.goto("/about");
  await page.evaluate(
    ([a, b]) => {
      localStorage.setItem("spark-spread.kelpie", a);
      localStorage.setItem("spark-spread.kept", b);
    },
    [JSON.stringify(s), JSON.stringify(kept)],
  );
  await page.goto("/play");
  await expect(page.getByLabel("How Kingsley stands")).toBeVisible();
}

/** A well-built company on some day of the year, with nobody waiting. */
function grown(day: number, cash = 40): Kingsley {
  let s: Kingsley = { ...newKingsley(1), cash: 500 };
  for (const what of [
    "farm",
    "farm",
    "desk",
    "office",
    "risk",
    "board",
    "plant",
    "homes",
    "homes",
  ] as Buy[]) {
    s = buy(s, what);
  }
  s = deal(s, 50);
  while (s.day < day) s = { ...nextDay(s), live: [], trust: 80, cash, notices: [] };
  return s;
}

test("a new company: help someone, build, sell some winter, and come back to it later", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: "Play", exact: true }).last().click();
  await expect(page.getByRole("dialog", { name: "Welcome to Kingsley" })).toContainText(
    "from today you run it",
  );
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
  // Whoever looks after it says hello, and can take you on to the next thing
  const skye = page.getByRole("dialog", { name: "Meet Skye" });
  await expect(skye).toContainText("you’ll need a trading desk");
  await skye.getByRole("button", { name: "Open Build" }).click();
  await page.getByRole("button", { name: /^Trading desk, / }).click();
  await page
    .getByRole("dialog", { name: "Meet Kris" })
    .getByRole("button", { name: "Open Trade" })
    .click();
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
  await page
    .getByRole("dialog", { name: "Meet Kris" })
    .getByRole("button", { name: "Back to work" })
    .click();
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

test("the month ends with the accounts, and the clock waits for them to be read", async ({
  page,
}) => {
  await openAt(page, grown(90));
  await page.clock.runFor(1600);
  await expect(page.getByRole("dialog", { name: "June at Kingsley" })).toContainText(
    "Change in cash",
  );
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
      await page
        .getByRole("dialog")
        .getByRole("button", { name: task.kind === "scene" ? "Right" : "Back to work" })
        .click();
      answered++;
    } else if (["cash", "cover", "var", "warned", "thawed", "low", "rescued"].includes(kind)) {
      await page.getByRole("button", { name: "Back to work" }).click();
    } else if (kind === "month") {
      await page.getByRole("button", { name: /^On to|^See how it ended/ }).click();
    } else await page.clock.runFor(400);
    await expect(async () =>
      expect(
        (await saved(page)).notices.length === 0 || (await page.getByRole("dialog").count()) > 0,
      ).toBe(true),
    ).toPass({ timeout: 5000 });
    expect(errors).toEqual([]);
  }
  expect(answered).toBeGreaterThan(7);
  await expect(
    page.getByRole("dialog", { name: /^Kingsley came through|singing about this one/ }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Kingsley’s worth");
  await expect(page.getByRole("dialog")).toContainText("How you got through the freeze");
  await expect(page.getByRole("dialog")).toContainText("What saved you");
  expect(errors).toEqual([]);
  await expect(page.getByRole("dialog")).toContainText("Your wind farms could power");
  await page.getByRole("button", { name: "Play again" }).click();
  await page.getByRole("button", { name: "A new one" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Welcome to Kingsley" })).toBeVisible();
});

test("getting ready for the freeze, a month at a time", async ({ page }) => {
  await openAt(page, { ...grown(185, 30), notices: ["plan"] });
  const plan = page.getByRole("dialog", { name: "What if it freezes?" });
  await expect(plan).toContainText("On a freezing, still day");
  const before = await saved(page);
  await plan
    .getByRole("button", { name: /, £[\d.]+m$/ })
    .first()
    .click();
  await expect(plan).toBeHidden();
  const after = await saved(page);
  expect(after.ready).toHaveLength(1);
  expect(after.cash).toBeLessThan(before.cash);
  // It's in the rules, whenever they want to know how they'd do
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: /^The rules/ }).click();
  await expect(page.getByRole("dialog", { name: "The rules" })).toContainText(
    "On a freezing day with no wind",
  );
});

test("each day of the freeze says what was promised, what it was made of and what it cost", async ({
  page,
}) => {
  await openAt(page, { ...grown(FREEZE - 4, 60), sold: 150, live: [] });
  await expect(page.getByRole("heading", { name: "4 days until the freeze" })).toBeVisible();
  let s = { ...grown(FREEZE - 4, 60), sold: 150 };
  while (s.day < FREEZE + 3) s = tick({ ...s, notices: [], live: [] });
  await openAt(page, { ...s, notices: [], live: [] });
  await expect(page.getByRole("heading", { name: /^How day 3 of the freeze went/ })).toBeVisible();
  await expect(page.getByText("Promised", { exact: true })).toBeVisible();
  while (s.day < 320) s = tick({ ...s, notices: [], live: [] });
  await openAt(page, { ...s, live: [], notices: ["thawed"] });
  const talk = page.getByRole("dialog");
  await expect(talk).toContainText("What saved you");
  await expect(talk).toContainText("What would have sunk you");
  await talk.getByText(/^Where the .* came from$/).click();
  await expect(talk).toContainText("Your wind farms");
});

test("the days can be skipped until something turns up", async ({ page }) => {
  await openAt(page, { ...grown(63), live: [], nextJob: 75 });
  const skip = page.getByRole("button", { name: "Skip to the next thing" });
  await skip.click();
  await page.clock.runFor(4000);
  const s = await saved(page);
  expect(s.day).toBeGreaterThan(63);
  expect(s.live.length + s.notices.length).toBeGreaterThan(0);
  await expect(skip).toHaveAttribute("aria-pressed", "false");
});

test("running out of cash can be taken back to the start of the month", async ({ page }) => {
  const kept = grown(153);
  await openAt(page, { ...grown(160), cash: -1, ideas: [], flags: ["rescued"] }, kept);
  await page.clock.runFor(1600);
  await expect(page.getByRole("dialog", { name: "Kingsley has been sold" })).toBeVisible();
  await page.getByRole("button", { name: "Go back to 1 September" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await saved(page)).toMatchObject({ day: 153, over: null });
});

test("everything in the menus opens, and says what’s missing", async ({ page }) => {
  await openAt(page, { ...newKingsley(2), notices: [], cash: 0.5 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: /^Ideas/ }).click();
  await expect(page.getByRole("dialog", { name: "Ideas" })).toContainText("0 know-how");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Accounts" }).click();
  await expect(page.getByRole("dialog", { name: "Accounts" })).toContainText(
    "Nobody’s working it out",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  await page.getByRole("button", { name: "See what it costs" }).click();
  await expect(page.getByRole("dialog", { name: "Build and hire" })).toContainText(
    "Not enough cash",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: "Learn the ropes" }).click();
  await expect(page.getByRole("heading", { name: "Learn the ropes", level: 1 })).toBeVisible();
});

test("a link gives everyone the same year, and asks before taking the place of one", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/play?year=abc&start=breezy&beat=156");
  await expect(page.getByRole("dialog", { name: "Welcome to Kingsley" })).toContainText(
    "They finished on £156m",
  );
  await expect(page).toHaveURL(/\/play$/);
  expect(await saved(page)).toMatchObject({
    seed: Number.parseInt("abc", 36),
    start: "breezy",
    beat: 156,
    farms: 3,
  });

  const mine = { ...grown(100), beat: undefined };
  await openAt(page, mine);
  await page.goto("/play?year=xyz&beat=99");
  const sent = page.getByRole("dialog", { name: "Can you beat £99m?" });
  await expect(sent).toBeVisible();
  await page.clock.runFor(5000);
  expect((await saved(page)).day).toBe(100);
  await sent.getByRole("button", { name: "Carry on with mine" }).click();
  await expect(sent).toBeHidden();
  expect((await saved(page)).seed).toBe(mine.seed);
  await page.goto("/play?year=xyz&beat=99");
  await sent.getByRole("button", { name: "Take it on" }).click();
  await expect(page.getByRole("dialog", { name: "Welcome to Kingsley" })).toBeVisible();
  expect(await saved(page)).toMatchObject({ seed: Number.parseInt("xyz", 36), day: 0, beat: 99 });
});

test("the five-minute game starts at New Year, straight from the front page", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: /five minutes/ }).click();
  await expect(page.getByRole("dialog", { name: "Welcome to Kingsley" })).toContainText(
    "Happy New Year",
  );
  expect(await saved(page)).toMatchObject({ day: 275, start: "winter", farms: 2 });
  await page.getByRole("button", { name: "Skip that and start work" }).click();
  await expect(page.getByRole("button", { name: /help Isla/ })).toBeVisible();
});

test("a company with no power stations can buy the winter, and isn’t taught to sell it", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/play?start=homes");
  const hello = page.getByRole("dialog", { name: "Welcome to Kingsley" });
  await expect(hello).toContainText("You’re short");
  await expect(hello.getByRole("button", { name: "Show me how" })).toHaveCount(0);
  await hello.getByRole("button", { name: "Start work" }).click();
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("so you’re a buyer");
  await expect(page.getByRole("dialog")).toContainText("Far too much");
  await page.getByRole("button", { name: "Buy 50 MW", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Bought 50 MW");
  await expect(page.getByRole("dialog")).not.toContainText(/NaN|Infinity/);
});

test("the sound’s off until it’s asked for, and stays how it’s left", async ({ page }) => {
  await openAt(page, grown(100));
  await page.getByRole("button", { name: "Menu" }).click();
  const sound = page.getByRole("switch", { name: "Sound" });
  await expect(sound).not.toBeChecked();
  await sound.click();
  await expect(sound).toBeChecked();
  await page.reload();
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(sound).toBeChecked();
});

test("a note can be sent, and isn’t lost if it doesn’t get there", async ({ page }) => {
  let answer = 503;
  const notes: unknown[] = [];
  await page.route("**/api/feedback", (route) => {
    notes.push(route.request().postDataJSON());
    return route.fulfill({ status: answer });
  });
  await page.goto("/about");
  await page.getByRole("button", { name: "Tell me what you think" }).click();
  const send = page.getByRole("button", { name: "Send" });
  await expect(send).toBeDisabled();
  await page.getByRole("textbox").fill("More sheep, please");
  await send.click();
  await expect(page.getByText("That didn’t send")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveValue("More sheep, please");
  answer = 204;
  await send.click();
  await expect(page.getByText("Sent. Thank you!")).toBeVisible();
  expect(notes).toEqual([
    { text: "More sheep, please", page: "/about" },
    { text: "More sheep, please", page: "/about" },
  ]);
});

test("everyone can be tapped, the cat keeps count, and a sheep can be in the way", async ({
  page,
}) => {
  const s = grown(23);
  await openAt(page, { ...s, live: [{ id: "s-sheep", due: null }] });
  await page.getByRole("button", { name: "Pause" }).click();
  const thought = page.getByRole("status");
  await page.getByRole("button", { name: "Isla", exact: true }).click();
  await expect(thought).toContainText("Isla");
  const said = await thought.innerText();
  await page.getByRole("button", { name: "Isla", exact: true }).click();
  await expect(thought).not.toHaveText(said);
  // On the screen, all of it
  for (const name of ["Mark", "Ron the cat"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(thought).toContainText(name);
    const box = (await thought.locator("p").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
  expect((await saved(page)).pats).toBe(1);
  await page.clock.runFor(5000);
  await expect(thought).toBeEmpty();
  await page.getByRole("button", { name: "Sheep in the road" }).click();
  await doTask(page, taskFor(s, "s-sheep")!);
});

test("the tannoy has its say, and the year ends with awards", async ({ page }) => {
  await openAt(page, {
    ...grown(40),
    news: [{ day: 30, text: "Old news" }],
    said: { day: 38, text: "There’s cake in the kitchen.", had: [4] },
  });
  await expect(page.getByText("There’s cake in the kitchen.")).toBeVisible();
  await expect(page.getByText("Old news")).toBeHidden();
  await openAt(page, { ...grown(320), over: "done", notices: ["end"], pats: 12 });
  await expect(page.getByRole("heading", { name: "The office awards" })).toBeVisible();
  await expect(page.getByText("Friend to All Animals")).toBeVisible();
});

test("it says where the cash is going: on the screen, in the accounts and when dealing", async ({
  page,
}) => {
  const s: Kingsley = {
    ...grown(60),
    sold: 60,
    soldAt: 120,
    cash: 2.6,
    flags: [],
    notices: ["cash"],
  };
  s.month = {
    ...s.month,
    wind: 3,
    costs: -2,
    plant: 0,
    homes: 0,
    battery: 0,
    other: 0,
    hedge: 0.5,
    margin: -1.5,
    spent: -4,
    loans: 0,
  };
  await openAt(page, s);
  const why = page.getByRole("dialog", { name: "Where’s your cash going?" });
  await expect(why).toContainText("the exchange has taken £1m");
  await why.getByRole("slider").fill("100");
  await expect(why).toContainText("You’ve paid the exchange £10");
  await expect(why).toContainText("It always comes to £90");
  await why.getByRole("button", { name: "Back to work" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page
    .getByRole("button", { name: /running \+£1\.0m exchange −£1\.0m built −£4\.0m/ })
    .click();
  const accounts = page.getByRole("dialog", { name: "Accounts" });
  await expect(accounts).toContainText(
    "Your cash went down £4m: the business brought in £1m, the exchange took £1m on your winter deals and you spent £4m on building and hiring.",
  );
  await expect(accounts).toContainText("Profit was £1.5m.");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Build", exact: true }).click();
  await expect(page.getByText(/cutting it fine/).first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  await page.getByRole("button", { name: "Buy 20 MW" }).click();
  await expect(
    page.getByText(/You (made|lost) £.* on that part, and .* already paid/),
  ).toBeVisible();
  await expect(page.getByText(/^you pay £/)).toBeVisible();
});

test("it says how homes make money, and what makes it safer", async ({ page }) => {
  await openAt(page, { ...grown(100), homes: 2, notices: [] });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await expect(page.getByText(/Your 100,000 homes are using \d+ MW today/)).toBeVisible();
  await page.getByRole("button", { name: "How do homes make money?" }).click();
  const how = page.getByRole("dialog", { name: "Supplier" });
  await expect(how).toContainText("You make today£12k");
  await how.getByRole("slider").fill("250");
  await expect(how).toContainText("You lose today£45k");
  await how.getByText("Bought in summer").click();
  await expect(how).toContainText("You make today£12k");
  await how.getByText("Your own wind").click();
  await expect(how).toContainText("You make today£57k");
  await how.getByRole("slider").fill("60");
  await expect(how).toContainText("You make today£57k");
});

test("the rules are explained when they start to matter, and are always in the menu", async ({
  page,
}) => {
  await openAt(page, {
    ...grown(110),
    sold: 0,
    homes: 0,
    plant: false,
    flags: [],
    ideas: [],
    notices: ["cover", "var"],
  });
  const cover = page.getByRole("dialog", { name: "How much of the winter’s covered?" });
  await expect(cover).toContainText(
    "Ruth checks on Sat 1 Aug, and wants 40% to 100%. Sell 70 MW in Trade by then, or it’ll cost you 3 trust.",
  );
  await cover.getByRole("button", { name: "Open Trade" }).click();
  const risk = page.getByRole("dialog", { name: "How much could you lose?" });
  await expect(page.getByRole("dialog", { name: "Trade", exact: true })).toContainText(
    "Sell 70 MW in Trade by then",
  );
  await page.getByRole("button", { name: "Sell 50 MW" }).click();
  await page.getByRole("button", { name: "Sell 20 MW" }).click();
  await expect(page.getByRole("dialog", { name: "Trade", exact: true })).toContainText(
    "You’re there.",
  );
  await page.keyboard.press("Escape");
  await expect(risk).toContainText("You’d lose£1.");
  await expect(risk).toContainText("You’re inside the limit. Morag next checks on Wed 22 Jul.");
  await risk.getByRole("button", { name: "Back to work" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("button", { name: "The rules, and how you’re doing" }).click();
  const rules = page.getByRole("dialog", { name: "The rules" });
  for (const rule of [
    "Don’t run out of cash",
    "Keep people’s trust",
    "Cover enough of the winter, but not too much",
    "Don’t bet too much on the price",
    "Get to the end of February",
  ]) {
    await expect(rules.getByRole("heading", { name: rule })).toBeVisible();
  }
  await rules.getByRole("button", { name: "Back to work" }).click();
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await expect(page.getByText(/You’re inside the limit\. Morag next checks/)).toBeVisible();
});

test("everyone says hello once, and you’ve a desk of your own", async ({ page }) => {
  await openAt(page, { ...newKingsley(1), cash: 80, notices: [] });
  await page.getByRole("button", { name: "Pause" }).click();
  for (const [what, title] of [
    ["Middle office", "Meet Priya"],
    ["Boardroom", "Meet the board"],
    ["Firehill gas plant", "Meet Mark"],
    ["Battery", "The battery’s in"],
    ["Risk team", "How much could you lose?"],
  ]) {
    await page.getByRole("button", { name: "Build", exact: true }).click();
    await page.getByRole("button", { name: new RegExp(`^${what}, £`) }).click();
    await page
      .getByRole("dialog", { name: title })
      .getByRole("button", { name: "Back to work" })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  for (const who of ["Skye", "Mark"]) {
    await page.getByRole("button", { name: who, exact: true }).click();
    await expect(page.getByRole("status")).toContainText(new RegExp(`^${who}`));
  }
  await page.getByRole("button", { name: "You", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(/^You/);
});

/** A company on the morning that something dated turns up. */
function onTheDay(id: string, more: Partial<Kingsley> = {}): Kingsley {
  const j = DATED.find((d) => d.id === id)!;
  const day = j.when ? j.when(1) : j.day;
  const s: Kingsley = { ...grown(day), farms: 2, plantOn: true, ...more };
  return { ...s, facts: { ...s.facts, [id]: j.facts!(s) }, live: [{ id, due: day + 8 }] };
}

test("a CfD’s won with a low enough bid, and then it’s covered and paid the same every day", async ({
  page,
}) => {
  const s = onTheDay("c-round", { flags: ["met:farm", "told:cover", "told:var", "told:cash"] });
  const strike = s.facts["c-round"][1];
  await openAt(page, s);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: /^What do we ask for/ }).click({ force: true });
  await expect(page.getByRole("dialog")).toContainText("Everyone who wins gets the same price");
  await page.getByText(/It’s the least we’d be happy with/).click();
  await expect(page.getByRole("dialog")).toContainText(`came out at £${strike}`);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await saved(page)).cfd).toBe(strike);
  expect((await saved(page)).farms).toBe(3);
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Accounts" })).toContainText(
    `One of your wind farms gets £${strike} a MWh`,
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  const trade = page.getByRole("dialog", { name: "Trade", exact: true });
  await expect(trade).toContainText("CfD 52 MW");
  await expect(trade).toContainText("it’s covered already");
});

test("the grid rings, and pays a fair price", async ({ page }) => {
  await openAt(page, onTheDay("g-windy"));
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: /^The grid’s rung/ }).click({ force: true });
  await page.getByText(/it only has to cover the bother/).click();
  await expect(page.getByRole("dialog")).toContainText("+£9k");
  await expect(page.getByRole("dialog")).toContainText(
    "That’s £9k for an afternoon’s sheep-watching",
  );
});

test("running out of cash once gets a loan from Ruth, and says what to do about it", async ({
  page,
}) => {
  const s = nextDay({
    ...grown(100),
    cash: -9,
    sold: 120,
    seats: ["desk", "office"],
    ideas: [],
    flags: ["told:cash", "told:cover", "told:var", "met:farm"],
    notices: [],
    live: [],
  });
  await openAt(page, s);
  const loan = page.getByRole("dialog", { name: "Ruth’s lent you some money" });
  await expect(loan).toContainText("I can only do it once");
  await loan.getByRole("button", { name: "Back to work" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Build", exact: true }).click();
  await expect(page.getByText("Pay Ruth back first").first()).toBeVisible();
});

test("Kris says why it’s only the winter, and Trade does too until it comes", async ({ page }) => {
  await openAt(page, {
    ...newKingsley(1),
    day: 20,
    notices: [],
    live: [],
    lesson: null,
    flags: ["met:farm"],
  });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Build", exact: true }).click();
  await page.getByRole("button", { name: "Trading desk, £1m" }).click();
  const kris = page.getByRole("dialog", { name: "Meet Kris" });
  await expect(kris).toContainText("Why only the winter?");
  await kris.getByRole("button", { name: "Open Trade" }).click();
  const trade = page.getByRole("dialog", { name: "Trade", exact: true });
  await trade.getByText("Why only the winter?").click();
  await expect(trade.getByText("Real companies sell summers ahead too")).toBeVisible();
  await openAt(page, grown(290));
  await page.getByRole("button", { name: "Trade", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Trade", exact: true })).toBeVisible();
  await expect(page.getByText("Why only the winter?")).toHaveCount(0);
});

test("Trade says whether to buy or sell, going by what you’ve got", async ({ page }) => {
  for (const [sold, row] of [
    [0, /You’ve power to spare/],
    [300, /You’ve promised too much/],
  ] as const) {
    await openAt(page, { ...grown(100), sold });
    await page.getByRole("button", { name: "Trade", exact: true }).click();
    const trade = page.getByRole("dialog", { name: "Trade", exact: true });
    await trade.getByText("Should I buy or sell?").click();
    await expect(trade.getByRole("row", { name: row })).toContainText("That’s you now");
    await expect(trade.getByText("That’s you now")).toHaveCount(1);
  }
});
