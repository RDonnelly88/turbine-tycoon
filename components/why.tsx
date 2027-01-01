"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Rich } from "@/components/rich";
import { Sources } from "@/components/sources";
import { Card, GO, MAIN, PageHead } from "@/components/ui";
import { cn } from "@/lib/cn";
import { openAt } from "@/lib/place";
import { WHY } from "@/lib/steps/why";
import {
  AHEAD,
  CAP,
  ECIU,
  GAS,
  GRID,
  NESO,
  OFGEM,
  PLAN,
  REVIEW,
  SAVED,
  SPICE,
  UCL,
  WIND,
  WORTH,
  type Source,
} from "@/lib/today";
import { num } from "@/lib/units";

/** The short answer to each question, for people who'd sooner read than play. */
const SHORT: { figure: string; of: string; answer: string[]; sources: Source[]; go: string }[] = [
  {
    figure: `£${CAP.split[0].share} of every £100`,
    of: "in a typical home’s bill buys the gas and power itself",
    answer: [
      `Pipes and wires are £${CAP.split[1].share}, running the supplier £${CAP.split[2].share}, green and social schemes £${CAP.split[3].share}, and the supplier’s profit about £2.50. So when energy gets dearer, there’s nowhere for the bill to hide.`,
      `And gas moves the price of power too, because the [[marginal|last plant needed]] sets the price for all of them. In 2025 gas made ${GAS.made}% of Britain’s power. Depending on who’s counting, it set the price somewhere between half the time and ${GAS.most}% of it.`,
    ],
    sources: [OFGEM, UCL, SPICE],
    go: "Guess the bill",
  },
  {
    figure: "About a third",
    of: "off the price of power in 2025, thanks to wind",
    answer: [
      `Wind farms have no fuel to buy, so they go first and the dearest gas plants stay off. That brings the price down for everyone. The ECIU, a think tank, estimates that power would have cost £${WIND.without} a MWh in 2025 without wind. It cost £${WIND.with}.`,
      `Wind made about ${WIND.made}% of Britain’s power that year, more than anything else did. Support for it is paid for on bills. UCL researchers put that at £${SAVED.support} billion from 2010 to 2023, and think Britain ended up about £${SAVED.net} billion better off even so. Both are estimates, and people argue about the size of them, but they point the same way.`,
    ],
    sources: [ECIU, WORTH],
    go: "Take the wind away",
  },
  {
    figure: `£${GRID.wires} billion`,
    of: "is what full wires cost Britain in the year to March 2026",
    answer: [
      "The wind’s there. The wires aren’t. A lot of the wind’s in Scotland, a lot of the people are in England, and on a windy day the cables between them fill up. That’s a [[constraint]]. Someone has to be paid to stop on one side, and someone else to start on the other.",
      `So wind farms do get paid to stop, when they’d sooner be running. But about ${GRID.replacing * 100}% of the cost of turning wind down is the replacement power, and that’s nearly always gas.`,
    ],
    sources: [NESO],
    go: "Clear the wires",
  },
  {
    figure: `£${GRID.all} billion`,
    of: "kept supply and demand matched that year, full wires and all",
    answer: [
      "Power has to be used the moment it’s made. When the wind drops early or a plant trips, the grid buys more, or less, at a few minutes’ notice in the [[balancingmechanism|Balancing Mechanism]]. Gas plants, batteries, hydro and big factories all name their price. Everyone who uses power pays for it, on their bill.",
    ],
    sources: [NESO],
    go: "Run the grid for an evening",
  },
  {
    figure: `£${AHEAD.peak} billion`,
    of: "a year is what full wires could cost around 2030, at their worst",
    answer: [
      `More cables will bring it down. Finishing three of them a year early might save £${AHEAD.saved} billion in 2030. More storage helps, and so does using more power near the wind.`,
      "Another idea was [[zonalpricing|zonal pricing]], with a different price in each part of the country. The UK Government turned it down in July 2025. It said it’d take about seven years, and make building new power riskier. Every fix has a catch, and that’s the interesting part.",
    ],
    sources: [PLAN, REVIEW],
    go: "Weigh up the fixes",
  },
];

export function Why() {
  return (
    <main className={MAIN}>
      <PageHead
        inLearn
        title={WHY.title}
        help="Five short answers, and where the figures come from. Or work them out for yourself: there’s a puzzle behind each one."
      />
      <div className="flex flex-col gap-4">
        {SHORT.map((s, i) => (
          <Card key={s.figure}>
            <h2 className="display text-2xl text-balance">{WHY.days[i].title}</h2>
            <p className="mt-3 rounded-xl bg-soft px-4 py-3">
              <strong className="display block text-3xl">{s.figure}</strong>
              {s.of}
            </p>
            <div className="mt-3 flex max-w-[66ch] flex-col gap-3 text-[17px]">
              {s.answer.map((a) => (
                <p key={a}>
                  <Rich>{a}</Rich>
                </p>
              ))}
            </div>
            <Link
              href="/practice"
              onClick={() => openAt(`${WHY.key}/${i + 1}`)}
              className={cn(GO, "mt-4")}
            >
              {s.go} <ArrowRight className="size-5" aria-hidden />
            </Link>
            <Sources list={s.sources} />
          </Card>
        ))}
        <p className="text-[15px]">
          The bill is for a typical home with gas and electricity, paying by Direct Debit, on the
          price cap for January to March 2027: £{num(CAP.now)} a year.
        </p>
      </div>
    </main>
  );
}
