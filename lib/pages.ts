import type { Route } from "next";

/** The top menu. `has` is every page that's found through that one. */
export const PAGES = [
  { href: "/play", name: "Play", has: [] },
  { href: "/learn", name: "Learn", has: ["/why", "/practice", "/drills", "/floor", "/terms"] },
  { href: "/about", name: "About", has: [] },
] as const satisfies { href: Route; name: string; has: string[] }[];
