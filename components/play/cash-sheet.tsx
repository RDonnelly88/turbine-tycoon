import { MarginTry } from "@/components/cash-or-value";
import { Speaker } from "@/components/parts";
import { Rich, Sheet } from "@/components/rich";
import { Go } from "@/components/ui";
import { cushion, dealsCash, type Kingsley } from "@/lib/kingsley/company";
import { inMillions } from "@/lib/units";

/** The first time the exchange takes a noticeable amount, the clock stops and somebody says why. */
export function CashSheet({ s, onClose }: { s: Kingsley; onClose: () => void }) {
  const month = dealsCash(s.month) < 0 ? s.month : (s.months.at(-1) ?? s.month);
  const [moved, did] = s.sold < 0 ? ["down", "bought"] : ["up", "sold"];
  return (
    <Sheet title="Where’s your cash going?" onClose={onClose}>
      <Speaker who="isla" />
      <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
        <p>
          <Rich>{`“Winter power’s gone ${moved}, so the exchange has taken **${inMillions(-dealsCash(month))}** out of the bank this month. It settles up every night on the winter you’ve ${did}, even when you haven’t touched anything. That way it’s never left short if somebody goes bust.”`}</Rich>
        </p>
        <p>
          {s.sold < 0
            ? "“It isn’t gone for nothing. The power your homes need has got cheaper by about as much, and you’ll see that in winter. But it’s cash you haven’t got today.”"
            : "“You haven’t lost it. Your winter wind’s worth more by about as much, and you’ll see that when it blows. But it’s cash you haven’t got today.”"}
        </p>
      </div>
      <MarginTry />
      <h3 className="display mt-5 text-xl">What you can do about it</h3>
      <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-5">
        <li>
          <Rich>{`Keep about **${inMillions(cushion(s))}** back. That’s two weeks’ costs, and a £10 move in the price.`}</Rich>
        </li>
        <li>
          {s.sold < 0
            ? "Sell some back in Trade. The less you’ve bought ahead, the less it moves."
            : "Buy some back in Trade. The less you’ve sold, the less it moves."}
        </li>
        <li>
          <Rich>
            {"Set up a [[facility|bank facility]] in Ideas, for when you’re caught short."}
          </Rich>
        </li>
      </ul>
      <Go className="mt-5 w-full" onClick={onClose}>
        Back to work
      </Go>
    </Sheet>
  );
}
