"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

import { Quiet } from "@/components/ui";

/** Hands a line and a link to whatever the phone shares with, or copies them where it can't. */
export function Share({ text, url }: { text: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Turbine Tycoon", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
      }
    } catch {
      // Closing the share sheet isn't a mistake
    }
  };
  return (
    <Quiet onClick={share}>
      {copied ? (
        <Check className="size-5" aria-hidden />
      ) : (
        <Share2 className="size-5" aria-hidden />
      )}
      {copied ? "Copied, ready to paste" : "Challenge someone"}
    </Quiet>
  );
}
