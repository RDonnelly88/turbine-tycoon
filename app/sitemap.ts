import type { MetadataRoute } from "next";

import { ROUTES, SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((r) => ({ url: `${SITE}${r === "/" ? "" : r}` }));
}
