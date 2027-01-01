/*
 * Where the player is in the practice steps: "" for the map, "plant" for a step,
 * "plant/2" for a day. It's kept with the browser's history, so a phone's back
 * button goes up a level and a reload stays put.
 */
const listeners = new Set<() => void>();
const saved = () => (window.history.state as { place?: string } | null)?.place ?? "";
let here: string | null = null;
let wanted: string | null = null;
/** For a link on another page: where Practice should open. */
export const openAt = (next: string) => {
  wanted = next;
};

const back = () => {
  here = saved();
  for (const l of listeners) l();
};

export function watchPlace(onChange: () => void) {
  if (!listeners.size) window.addEventListener("popstate", back);
  // Someone who came by a link is still there after a reload
  if (wanted !== null) {
    try {
      window.history.replaceState({ ...window.history.state, place: wanted }, "");
    } catch {}
    wanted = null;
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size) return;
    window.removeEventListener("popstate", back);
    // Coming back to the page starts from what its own history says
    here = null;
  };
}

export const place = () => (here ??= wanted ?? saved());

export function goTo(next: string) {
  if (place() !== next) {
    try {
      window.history.pushState({ place: next }, "");
    } catch {}
  }
  here = next;
  for (const l of listeners) l();
  window.scrollTo(0, 0);
}
