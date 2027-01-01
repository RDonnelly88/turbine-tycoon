import { useEffect, useRef } from "react";

import { today, type Kingsley } from "@/lib/kingsley/company";
import { FREEZE } from "@/lib/kingsley/year";
import { NOISES, blow, type Noise } from "@/lib/sound";

/** What's changed that's worth a noise. The most important comes first, and only one's made. */
function heard(was: Kingsley, now: Kingsley): Noise | null {
  if (was.seed !== now.seed || was.start !== now.start || now.day < was.day) return null;
  if (now.over && !was.over) return now.over === "done" ? "won" : "lost";
  if (now.day === FREEZE && was.day < FREEZE) return "cold";
  const things = (s: Kingsley) =>
    s.farms +
    s.homes +
    s.seats.length +
    s.ideas.length +
    Number(s.plant) +
    Number(s.battery) +
    Number(!!s.sea) +
    Number(!!s.park) +
    (s.ready?.length ?? 0);
  if (things(now) > things(was)) return "built";
  if (now.sold !== was.sold) return "deal";
  if (now.goal > was.goal || now.months.length > was.months.length) return "chime";
  if (now.live.some((l) => !was.live.some((w) => w.id === l.id))) return "job";
  return now.said && now.said.day !== was.said?.day ? "tannoy" : null;
}

/** Makes the noises that go with the game, if they're wanted. `clock` is whether the days are going by. */
export function useNoises(s: Kingsley | null, on: boolean, clock: boolean) {
  const last = useRef(s);
  useEffect(() => {
    const noise = on && s && last.current ? heard(last.current, s) : null;
    last.current = s;
    if (noise) NOISES[noise]();
  }, [s, on]);

  const wind = on && clock && s && !s.over ? today(s).wind : null;
  useEffect(() => blow(wind), [wind]);
  useEffect(() => {
    const hush = () => document.hidden && blow(null);
    document.addEventListener("visibilitychange", hush);
    return () => {
      document.removeEventListener("visibilitychange", hush);
      blow(null);
    };
  }, []);
}
