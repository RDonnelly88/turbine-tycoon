import { Speaker } from "@/components/parts";
import { Rich, Sheet, ShowMe } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import type { Kingsley } from "@/lib/kingsley/company";
import { INTROS, type Met } from "@/lib/kingsley/intros";

type Where = "trade" | "build" | "ideas";
const NAMES: Record<Where, string> = { trade: "Trade", build: "Build", ideas: "Ideas" };

/** Whoever looks after something says hello, the first time it's bought. */
export function MeetSheet({
  s,
  what,
  onClose,
  onOpen,
}: {
  s: Kingsley;
  what: Met;
  onClose: () => void;
  onOpen: (where: Where) => void;
}) {
  const { who, title, says, next } = INTROS[what];
  const { text, open } = next(s);
  return (
    <Sheet title={title} onClose={onClose}>
      <Speaker who={who} />
      <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
        {says(s).map((line) => (
          <p key={line}>
            <Rich>{line}</Rich>
          </p>
        ))}
      </div>
      {what === "homes" && <ShowMe id="supplier">How do homes make money?</ShowMe>}
      <p className="mt-4 max-w-[66ch] rounded-xl bg-soft px-4 py-3">
        <Rich>{text}</Rich>
      </p>
      <div className="mt-5 flex flex-col gap-2">
        {open && <Go onClick={() => onOpen(open)}>Open {NAMES[open]}</Go>}
        {open ? (
          <Quiet onClick={onClose}>Back to work</Quiet>
        ) : (
          <Go onClick={onClose}>Back to work</Go>
        )}
      </div>
    </Sheet>
  );
}
