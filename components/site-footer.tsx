"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { CAN_SEND, Feedback } from "@/components/feedback";
import { useTheme } from "@/hooks/use-theme";
import { chooseTheme } from "@/lib/preferences";

const LINK = "inline-flex min-h-11 items-center font-semibold underline underline-offset-2";

export function SiteFooter() {
  const [open, setOpen] = useState(false);
  const other = useTheme() === "dark" ? "light" : "dark";
  if (usePathname() === "/play") return null;
  return (
    <footer className="mx-auto w-full max-w-[1080px] px-4 pt-2 pb-8 text-sm">
      <p>Kingsley Power, its people and its prices are made up.</p>
      <p className="flex flex-wrap gap-x-5">
        {CAN_SEND && (
          <button type="button" onClick={() => setOpen(true)} className={LINK}>
            Tell me what you think
          </button>
        )}
        <button type="button" onClick={() => chooseTheme(other)} className={LINK}>
          Switch to {other} mode
        </button>
      </p>
      {open && <Feedback onClose={() => setOpen(false)} />}
    </footer>
  );
}
