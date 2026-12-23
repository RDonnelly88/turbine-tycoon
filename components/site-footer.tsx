"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteFooter() {
  if (usePathname() === "/play") return null;
  return (
    <footer className="mx-auto w-full max-w-[1080px] px-4 pt-2 pb-8 text-sm">
      <p>
        Kelpie Energy, its people and its prices are made up.{" "}
        <Link href="/about" className="font-semibold underline underline-offset-2">
          What&rsquo;s real and what isn&rsquo;t
        </Link>
      </p>
    </footer>
  );
}
