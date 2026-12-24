"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CAN_SEND, Feedback } from "@/components/feedback";

const LINK = "inline-flex min-h-11 items-center font-semibold underline underline-offset-2";

export function SiteFooter() {
  const [open, setOpen] = useState(false);
  if (usePathname() === "/play") return null;
  return (
    <footer className="mx-auto w-full max-w-[1080px] px-4 pt-2 pb-8 text-sm">
      <p>Kingsley Power, its people and its prices are made up.</p>
      <p className="flex flex-wrap gap-x-5">
        <Link href="/about" className={LINK}>
          What&rsquo;s real and what isn&rsquo;t
        </Link>
        {CAN_SEND && (
          <button type="button" onClick={() => setOpen(true)} className={LINK}>
            Tell me what you think
          </button>
        )}
      </p>
      {open && <Feedback onClose={() => setOpen(false)} />}
    </footer>
  );
}
