import { tick, type Kelpie } from "@/lib/kelpie/company";
import { reach } from "@/lib/kelpie/goals";
import { work } from "@/lib/kelpie/jobs";

/** One whole day: the money, then the work, then any goals that were met. */
export const nextDay = (s: Kelpie): Kelpie => reach(work(tick(s)));
