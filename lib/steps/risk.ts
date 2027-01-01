import { WEEK_ONE } from "@/lib/steps/risk-week-one";
import { WEEK_TWO } from "@/lib/steps/risk-week-two";
import type { Step } from "@/lib/tasks";

export const RISK: Step = {
  key: "risk",
  title: "The risk team",
  tag: "Ten days of checking everybody else’s numbers",
  weather: "snow",
  boss: "morag",
  days: [...WEEK_ONE, ...WEEK_TWO].map((d, i) => ({ id: `r${i + 1}`, ...d })),
  verdicts: [
    "“I’d put you in front of the board tomorrow.”",
    "“Good. Sound more often than not. Look back at your lowest days.”",
    "“Shall we start again on Monday? Nobody’s born knowing what a therm is.”",
  ],
};
