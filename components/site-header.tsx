"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { PAGES } from "@/lib/pages";

export function SiteHeader() {
  const path = usePathname();
  // The game has the whole screen, with a menu of its own
  if (path === "/play") return null;
  return (
    <header className="sticky top-0 z-20 bg-bar">
      <div className="mx-auto flex max-w-[1080px] items-center px-4">
        <Link href="/" className="display mr-auto flex min-h-14 items-center gap-2 text-lg whitespace-nowrap sm:gap-2.5 sm:text-xl">
          <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
            <rect width="32" height="32" rx="7" fill="#ffcb2e" />
            <path d="M5 7H27M5 25H27" stroke="#0b2f35" strokeWidth="3.4" />
            <path d="M18 9L11 17H16L14 23L21 15H16Z" fill="#d63a1a" />
          </svg>
          Spark Spread
        </Link>
        <nav aria-label="Pages" className="-mr-2 flex sm:-mr-3 sm:gap-1">
          {PAGES.map(({ href, name, has }) => {
            const inside = (has as readonly string[]).includes(path);
            return (
              <Link key={href} href={href} aria-current={path === href ? "page" : inside ? "true" : undefined} className={cn("flex min-h-14 items-center border-b-4 px-2 pt-1 font-semibold sm:px-3", path === href || inside ? "border-sun" : "border-transparent hover:border-white/40")}>
                {name}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
