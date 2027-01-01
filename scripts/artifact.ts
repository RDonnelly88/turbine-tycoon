import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import tailwind from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";

/*
 * The whole game as one HTML file, for publishing as a Claude artifact or
 * opening straight from disk. The same components as the site, with next/link
 * and next/navigation swapped for ones that use the #name in the address.
 */
const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const { outputFiles } = await build({
  entryPoints: [at("artifact/main.tsx")],
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_ONE_FILE": '"yes"' },
  alias: {
    "next/link": at("artifact/next-link.tsx"),
    "next/navigation": at("artifact/next-navigation.tsx"),
    "@": at("."),
  },
});
const css = await postcss([tailwind({ optimize: true })]).process(
  await readFile(at("app/globals.css")),
  { from: at("app/globals.css") },
);
// A closing tag inside the script would end it early
const js = outputFiles[0].text.replaceAll("</script", "<\\/script");

const html = `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<title>Turbine Tycoon</title>
<meta name="claude:search" content="A tycoon game set in the energy markets. The player starts with one wind farm at a made-up power company, seen from above with its office, turbines, gas plant and homes, then builds, hires, trades the winter ahead and tries to survive a freeze. Practice steps, a trading simulator, drills and a glossary teach the words and sums. Also: energy trading simulator, isometric management game, spark spread.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600;700&family=Jost:wght@700&display=swap">
<style>:root{--font-display-face:"Jost";--font-sans-face:"IBM Plex Sans"}${css.css}</style>
</head>
<body class="font-sans antialiased">
<div id="app" class="flex min-h-dvh flex-col"><p style="padding:24px">Turbine Tycoon is loading…</p></div>
<script>${js}</script>
</body>
</html>
`;
await mkdir(at("dist"), { recursive: true });
await writeFile(at("dist/index.html"), html);
console.log(`dist/index.html, ${Math.round(html.length / 1024)} KB`);
