import type { MetadataRoute } from "next";

/** What a phone needs to put the site on its home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spark Spread",
    short_name: "Spark Spread",
    description: "A trading game set in the energy markets. Start with one wind farm, build a power company, and see if it gets through the winter.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c4b53",
    theme_color: "#093c43",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
