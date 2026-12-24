import type { Metadata } from "next";

/** The address people are given. The others lead to the same pages. */
export const SITE = "https://playsparkspread.vercel.app";
export const ABOUT = "A little tycoon game about the energy business. Start with one wind farm, build a power company, and get it through the winter.";

export const ROUTES = ["/", "/play", "/learn", "/why", "/practice", "/floor", "/drills", "/terms", "/about"] as const;
type Route = (typeof ROUTES)[number];

/* Next forgets the picture on any page that sets a title of its own for sharing, so each one's told which to use. */
const picture = (path: Route) => ({
  url: path === "/why" ? "/why/opengraph-image.png" : "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: path === "/why" ? "Why’s power so expensive? A power company seen from above, with its office and wind farms." : "Spark Spread. Run a power company, and get it through the winter. Its office and wind farms, seen from above.",
});

/** What a page is called, and what shows when someone shares it or finds it in a search. */
export function describe(path: Route, title: string, description: string): Metadata {
  const shown = path === "/" ? title : `${title} · Spark Spread`;
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title: shown, description, url: path, siteName: "Spark Spread", type: "website", locale: "en_GB", images: [picture(path)] },
    twitter: { card: "summary_large_image", title: shown, description, images: [picture(path)] },
  };
}
