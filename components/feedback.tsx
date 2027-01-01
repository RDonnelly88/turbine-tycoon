"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { Sheet } from "@/components/rich";
import { Go, Verdict } from "@/components/ui";
import { MOST } from "@/lib/feedback";

/** The one-file copy of the game has nowhere to send a note. */
export const CAN_SEND = process.env.NEXT_PUBLIC_ONE_FILE !== "yes";

/** A note to whoever made this. */
export function Feedback({ onClose }: { onClose: () => void }) {
  const page = usePathname();
  const [text, setText] = useState("");
  const [state, setState] = useState<"writing" | "sending" | "sent" | "failed">("writing");
  const send = async () => {
    setState("sending");
    try {
      const answer = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, page }),
      });
      setState(answer.ok ? "sent" : "failed");
    } catch {
      setState("failed");
    }
  };
  return (
    <Sheet title="Tell me what you think" onClose={onClose}>
      {state === "sent" ? (
        <>
          <Verdict tone="good" title="Sent. Thank you!">
            <p>It goes straight to the person who made this.</p>
          </Verdict>
          <Go className="mt-5 w-full" onClick={onClose}>
            Back to it
          </Go>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label htmlFor="note" className="block text-[17px]">
            What did you like, what didn’t make sense, and what have I got wrong?
          </label>
          <textarea
            id="note"
            rows={5}
            maxLength={MOST}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-3 w-full rounded-xl border-2 border-edge bg-card px-4 py-3 text-[17px]"
          />
          <p className="mt-1 text-[15px] text-muted">
            It’s anonymous. If you’d like an answer, say how to reach you.
          </p>
          {state === "failed" && (
            <div className="mt-3">
              <Verdict tone="bad" title="That didn’t send">
                <p>Your words are still here. Try again in a minute.</p>
              </Verdict>
            </div>
          )}
          <Go type="submit" className="mt-4 w-full" disabled={!text.trim() || state === "sending"}>
            {state === "sending" ? "Sending" : "Send"}
          </Go>
        </form>
      )}
    </Sheet>
  );
}
