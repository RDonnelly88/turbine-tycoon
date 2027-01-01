import { useSyncExternalStore } from "react";

import { ATTRIBUTE, type Theme } from "@/lib/preferences";

const DARK = "(prefers-color-scheme: dark)";

function watch(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [ATTRIBUTE] });
  const query = window.matchMedia(DARK);
  query.addEventListener("change", onChange);
  return () => {
    observer.disconnect();
    query.removeEventListener("change", onChange);
  };
}

/** The theme in force: the player's choice if they made one, else their system's. */
export function useTheme(): Theme {
  return useSyncExternalStore(
    watch,
    () => {
      const chosen = document.documentElement.getAttribute(ATTRIBUTE);
      if (chosen === "light" || chosen === "dark") return chosen;
      return window.matchMedia(DARK).matches ? "dark" : "light";
    },
    () => "light",
  );
}
