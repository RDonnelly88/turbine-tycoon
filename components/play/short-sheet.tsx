import { Speaker } from "@/components/parts";
import { Rich, Sheet } from "@/components/rich";
import { Go, Quiet } from "@/components/ui";
import { cushion, has, putRight, swing, type Kingsley } from "@/lib/kingsley/company";
import { inMillions } from "@/lib/units";

/** What would make the money go further, for the company as it stands. */
function advice(s: Kingsley): { tips: string[]; trade: boolean } {
  const keep = cushion(s);
  const mw = s.sold && has(s, "desk") ? putRight(s, (x) => x.cash >= cushion(x)) : null;
  const tips = [
    s.cash < keep &&
      `**Don’t build or hire** until you’ve about **${inMillions(keep)}** again. Your power’s sold every day, so it does come back.`,
    mw &&
      `**${mw < 0 ? "Buy" : "Sell"} ${Math.abs(mw)} MW** of the winter back in Trade, so that the exchange can’t ask you for as much.`,
    !has(s, "facility") &&
      !s.loan &&
      "**Get a bank facility** when you can. It needs the boardroom, and then it’s in Ideas.",
  ].filter((t) => typeof t === "string");
  return { tips, trade: !!mw };
}

type Props = {
  s: Kingsley;
  /** Whether it's already run out, and Ruth's had to step in */ lent?: boolean;
  onClose: () => void;
  onTrade: () => void;
};

/** Stops the clock when there's not much money left, or when there wasn't any. */
export function ShortSheet({ s, lent, onClose, onTrade }: Props) {
  const { tips, trade } = advice(s);
  const ten = swing(s, 10);
  return (
    <Sheet title={lent ? "Ruth’s lent you some money" : "Cash is getting low"} onClose={onClose}>
      <Speaker who={lent ? "ruth" : "isla"} />
      <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
        {(lent
          ? [
              `“We couldn’t pay a bill this morning. So I’ve put in **£${s.ruth ?? 0}m** of my own. That was going to be a boat.”`,
              "“I’m not cross. We’re a good company that ran out of cash, and that’s how good companies go under. But it’s my savings, so **I can only do it once**. No new buildings until I’ve had it back.”",
            ]
          : [
              `“You’ve **${inMillions(s.cash)}** left. ${s.sold ? `If winter power went £10 the wrong way, the exchange would take **${inMillions(ten)}**, and prices have moved that much before.` : "That’s not much more than the wages, if we had a quiet week."}”`,
              "“That doesn’t mean we’re losing money. It just means there isn’t much of it in the bank. Ruth’s started counting the biscuits.”",
            ]
        ).map((line) => (
          <p key={line}>
            <Rich>{line}</Rich>
          </p>
        ))}
      </div>
      <h3 className="display mt-5 text-xl">What to do</h3>
      <ul className="mt-2 flex max-w-[66ch] list-disc flex-col gap-2 pl-5">
        {tips.map((t) => (
          <li key={t}>
            <Rich>{t}</Rich>
          </li>
        ))}
        {lent && <li>You’ll pay Ruth back by yourself, as soon as there’s enough in the bank.</li>}
      </ul>
      <div className="mt-5 flex flex-col gap-2">
        {trade && <Go onClick={onTrade}>Open Trade</Go>}
        {trade ? (
          <Quiet onClick={onClose}>Back to work</Quiet>
        ) : (
          <Go onClick={onClose}>Back to work</Go>
        )}
      </div>
    </Sheet>
  );
}
