"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";
import { PAGES } from "@/lib/pages";
import { goTo } from "@/lib/place";
import { chooseTheme } from "@/lib/preferences";

function ThemeToggle() {
  const next = useTheme() === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;
  return (
    <button type="button" onClick={() => chooseTheme(next)} aria-label={label} title={label} className="grid size-11 place-items-center rounded-lg hover:bg-white/15">
      {next === "light" ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </button>
  );
}

export function SiteHeader() {
  const path = usePathname();
  // The game has the whole screen, with a menu of its own
  if (path === "/play") return null;
  return (
    <header className="sticky top-0 z-20 bg-bar">
      <div className="mx-auto flex max-w-[1080px] flex-wrap items-center px-4 sm:flex-nowrap">
        <Link href="/" className="display mr-auto flex min-h-13 items-center gap-2.5 text-xl">
          <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
            <rect width="32" height="32" rx="7" fill="#ffcb2e" />
            <path d="M5 7H27M5 25H27" stroke="#0b2f35" strokeWidth="3.4" />
            <path d="M18 9L11 17H16L14 23L21 15H16Z" fill="#d63a1a" />
          </svg>
          Spark Spread
        </Link>
        <nav aria-label="Pages" className="order-last -mx-1.5 flex w-full justify-between sm:order-none sm:mx-3 sm:w-auto sm:gap-1">
          {PAGES.map(({ href, short }) => {
            const here = path === href;
            return (
              <Link key={href} href={href} onClick={() => here && href === "/practice" && goTo("")} aria-current={here ? "page" : undefined} className={cn("flex min-h-11 items-center border-b-4 px-2 pt-1 font-semibold sm:px-3", here ? "border-sun" : "border-transparent hover:border-white/40")}>
                {short}
              </Link>
            );
          })}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
