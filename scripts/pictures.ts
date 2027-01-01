import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

/*
 * The picture that shows when someone shares the link, and the icons for a
 * phone's home screen. Both are taken from the site itself, so they match it.
 * It needs a build running: npm run build && npm start, then this.
 */
const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const site = process.env.SITE ?? "http://localhost:3000";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });

const icon = await readFile(at("app/icon.svg"), "utf8");

const CARDS = [
  {
    file: "app/opengraph-image.png",
    title: "Turbine<br>Tycoon",
    size: 112,
    line: "Run a wind company.<br>Get it through the winter.",
  },
  {
    file: "app/why/opengraph-image.png",
    title: "Why’s<br>power so<br>expensive?",
    size: 88,
    line: "Five puzzles about<br>your energy bill.",
  },
];
for (const card of CARDS) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
    colorScheme: "light",
  });
  await page.goto(site);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(
    ({ title, size, line, logo }) => {
      const world = document
        .querySelector("main > section svg[viewBox^='-290']")!
        .cloneNode(true) as SVGElement;
      world.setAttribute("class", "");
      world.setAttribute("viewBox", "-690 -322 1010 530");
      world.setAttribute("preserveAspectRatio", "xMidYMid slice");
      world.style.cssText = "position:absolute;inset:0;width:1200px;height:630px";
      const words = document.createElement("div");
      words.innerHTML = `
      ${logo}
      <p class="display" style="font-size:${size}px;line-height:.94;margin-top:22px">${title}</p>
      <p style="font-size:33px;line-height:1.22;font-weight:700;margin-top:24px">${line}</p>`;
      words.style.cssText =
        "position:absolute;left:0;top:0;bottom:0;width:560px;padding:58px 0 0 58px;color:#0b2f35";
      const whole = document.createElement("div");
      whole.style.cssText = "position:fixed;inset:0;z-index:99;overflow:hidden;background:#83bd7c";
      whole.append(world, words);
      document.body.append(whole);
      // Nothing behind the words
      for (const thing of Array.from(world.children)) {
        if (thing.tagName === "g" && thing.getBoundingClientRect().right < 560) thing.remove();
      }
    },
    { ...card, logo: icon.replace("<svg ", '<svg width="84" height="84" ') },
  );
  await page.waitForTimeout(400);
  await page.screenshot({ path: at(card.file) });
}

// The mask has to be able to lose its edges, so it has a wider border
const icons = [
  { file: "app/apple-icon.png", size: 180, inset: 0, square: true },
  { file: "public/icon-192.png", size: 192, inset: 0, square: false },
  { file: "public/icon-512.png", size: 512, inset: 0, square: false },
  { file: "public/icon-mask.png", size: 512, inset: 0.12, square: true },
];
for (const { file, size, inset, square } of icons) {
  const p = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  const wide = size * (1 - 2 * inset);
  await p.setContent(
    `<body style="margin:0;background:${square ? "#ffcb2e" : "transparent"}"><div style="width:${wide}px;height:${wide}px;margin:${size * inset}px">${icon.replace("<svg ", '<svg width="100%" height="100%" ')}</div>`,
  );
  await writeFile(at(file), await p.screenshot({ omitBackground: true }));
}
await browser.close();
