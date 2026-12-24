"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { Quiet } from "@/components/ui";
import { SITE } from "@/lib/site";

/** Hands a line and the link to whatever the phone shares with, or copies them where it can't. */
export function Share({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Spark Spread", text, url: SITE });
      else {
        await navigator.clipboard.writeText(`${text} ${SITE}`);
        setCopied(true);
      }
    } catch {
      // Closing the share sheet isn't a mistake
    }
  };
  return (
    <Quiet onClick={share}>
      {copied ? <Check className="size-5" aria-hidden /> : <Share2 className="size-5" aria-hidden />}
      {copied ? "Copied, ready to paste" : "Share how it went"}
    </Quiet>
  );
}
