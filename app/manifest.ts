import type { MetadataRoute } from "next";

import { ABOUT } from "@/lib/site";

/** What a phone needs to put the site on its home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Turbine Tycoon",
    short_name: "Turbine Tycoon",
    description: ABOUT,
    start_url: "/",
    display: "standalone",
    background_color: "#0c4b53",
    theme_color: "#093c43",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
