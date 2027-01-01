"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { SLIDE } from "@/lib/motion";
import { PAGES } from "@/lib/pages";

export function SiteHeader() {
  const path = usePathname();
  // The game has the whole screen, with a menu of its own
  if (path === "/play") return null;
  return (
    <header className="sticky top-0 z-20 bg-bar">
      <div className="mx-auto flex max-w-[1080px] items-center px-4">
        <Link
          href="/"
          className="display mr-auto flex min-h-14 items-center gap-2 text-lg whitespace-nowrap sm:gap-2.5 sm:text-xl"
        >
          <svg viewBox="0 0 32 32" className="size-7 max-[350px]:hidden" aria-hidden>
            <rect width="32" height="32" rx="7" fill="#ffcb2e" />
            <path d="M15.1 13H16.9L17.8 32H14.2Z" fill="#0b2f35" />
            {[20, 140, 260].map((turn) => (
              <path
                key={turn}
                d="M16 13L14.4 10.4L15.5 2.4H16.5L17.6 10.4Z"
                fill="#0b2f35"
                transform={`rotate(${turn} 16 13)`}
              />
            ))}
            <circle cx="16" cy="13" r="2.6" fill="#d63a1a" />
          </svg>
          Turbine Tycoon
        </Link>
        <nav aria-label="Pages" className="-mr-2 flex sm:-mr-3 sm:gap-1">
          {PAGES.map(({ href, name, has }) => {
            const inside = (has as readonly string[]).includes(path);
            const here = path === href || inside;
            return (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : inside ? "true" : undefined}
                className={cn(
                  "relative flex min-h-14 items-center border-y-4 border-transparent px-2 font-semibold sm:px-3",
                  !here && "hover:border-b-white/40",
                )}
              >
                {name}
                {/* One line for them all, so it slides from page to page */}
                {here && (
                  <motion.span
                    layoutId="here"
                    aria-hidden
                    className="absolute inset-x-0 -bottom-1 h-1 bg-sun"
                    transition={SLIDE}
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
