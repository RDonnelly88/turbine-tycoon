import { cn } from "@/lib/cn";
import { screen } from "@/lib/market";
import { num, signed } from "@/lib/units";

const COLUMNS = [
  { key: "power", name: "Power", unit: "£/MWh", dp: 2 },
  { key: "gas", name: "Gas", unit: "p/therm", dp: 1 },
  { key: "carbon", name: "Carbon", unit: "£/t", dp: 2 },
  { key: "spark", name: "Clean spark", unit: "£/MWh", dp: 1 },
] as const;

/** Last night's closes, and how far each moved. */
export function MarketScreen({ day }: { day: number }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-[#082f35] text-white">
      <table className="w-full text-right text-[15px] tabular-nums">
        <thead>
          <tr className="align-bottom">
            <th scope="col" className="px-2 py-2 text-left font-semibold sm:px-4">
              Close
            </th>
            {COLUMNS.map((c) => (
              <th key={c.key} scope="col" className="px-1.5 py-2 font-semibold sm:px-4">
                {c.name}
                <span className="block text-[13px] font-normal text-[#a9cfd0]">{c.unit}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {screen(day).map((r) => (
            <tr key={r.key} className="border-t border-white/15">
              <th
                scope="row"
                className="px-2 py-2 text-left font-semibold whitespace-nowrap sm:px-4"
              >
                {r.name}
              </th>
              {COLUMNS.map((c) => {
                const { now, move } = r[c.key];
                const shown = signed(move, c.dp);
                return (
                  <td key={c.key} className="px-1.5 py-2 sm:px-4">
                    <span className="block font-semibold">{num(now, c.dp)}</span>
                    <span
                      className={cn(
                        "block text-[13px]",
                        shown.startsWith("+")
                          ? "text-[#ffd766]"
                          : shown.startsWith("−")
                            ? "text-[#8fe0f0]"
                            : "text-[#a9cfd0]",
                      )}
                    >
                      {shown}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
