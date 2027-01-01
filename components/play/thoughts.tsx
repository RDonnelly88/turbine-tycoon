"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { cn } from "@/lib/cn";
import { folk, thoughtOf, type Folk } from "@/lib/kingsley/chatter";
import type { Kingsley } from "@/lib/kingsley/company";
import { pin } from "@/lib/kingsley/map";
import { POP } from "@/lib/motion";

/** How long a thought stays up, in milliseconds */
const LINGERS = 4500;
/** Half the width of the bubble, and how near the side of the screen it can go */
const HALF = "110px";
const TOP_OF_MAP = -40;

/** Everyone on the map who can be tapped, and what the last one was thinking. */
export function Thoughts({ s, onPat }: { s: Kingsley; onPat: (which: "cat" | "sheep") => void }) {
  const [now, setNow] = useState<{ f: Folk; text: string; n: number } | null>(null);
  const asked = useRef(new Map<string, number>());
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!now) return;
    const timer = setTimeout(() => setNow(null), LINGERS);
    return () => clearTimeout(timer);
  }, [now]);

  const all = folk(s);
  // They're small and close together on a phone, so it's whoever's nearest to the finger
  const nearest = (e: MouseEvent, f: Folk) => {
    if (e.detail === 0 || !group.current) return f;
    let best = { f, far: Number.POSITIVE_INFINITY };
    for (const b of group.current.querySelectorAll("button")) {
      const r = b.getBoundingClientRect();
      const hit = all.find((x) => x.key === b.dataset.key);
      const far = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2);
      if (hit && r.width && far < best.far) best = { f: hit, far };
    }
    return best.f;
  };
  const ask = (f: Folk) => {
    const n = asked.current.get(f.key) ?? 0;
    asked.current.set(f.key, n + 1);
    setNow({ f, text: thoughtOf(s, f, n), n });
    if (f.who === "cat" || f.who === "sheep") onPat(f.who);
  };

  const at = now && pin(now.f.at);
  const below = !!now && now.f.at[1] < TOP_OF_MAP;
  return (
    <>
      <div ref={group} role="group" aria-label="What’s everyone thinking?">
        {all.map((f) => (
          <button
            key={f.key}
            data-key={f.key}
            type="button"
            aria-label={f.name}
            onClick={(e) => ask(nearest(e, f))}
            style={pin(f.at)}
            className={cn(
              "absolute size-11 -translate-1/2 rounded-full",
              f.far && "hidden [@container_(min-aspect-ratio:8/5)]:block",
            )}
          />
        ))}
      </div>
      <div role="status" className="pointer-events-none">
        {now && at && (
          <>
            <p
              key={`${now.f.key}${now.n}`}
              style={{
                top: at.top,
                left: `clamp(${HALF} + 8px, ${at.left}, 100% - ${HALF} - 8px)`,
                width: `calc(2 * ${HALF})`,
              }}
              className={cn(
                "absolute z-2 -translate-x-1/2",
                below ? "pt-6" : "-translate-y-full pb-7",
              )}
            >
              <motion.span
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={POP}
                className={cn(
                  "block rounded-2xl border-2 border-ink bg-white px-3 py-2 text-[15px] leading-snug font-semibold text-ink",
                  below ? "origin-top" : "origin-bottom",
                )}
              >
                <span className="block text-[13px] font-bold text-[#46636a]">{now.f.name}</span>
                {now.text}
              </motion.span>
            </p>
            {[14, 21].map((off, i) => (
              <span
                key={off}
                style={{ left: at.left, top: `calc(${at.top} ${below ? "+" : "-"} ${off}px)` }}
                className={cn(
                  "absolute z-2 -translate-1/2 rounded-full border-2 border-ink bg-white",
                  i ? "size-3" : "size-2",
                )}
              />
            ))}
          </>
        )}
      </div>
    </>
  );
}
