import { announce } from "@/lib/kingsley/chatter";
import { tick, type Kingsley } from "@/lib/kingsley/company";
import { reach } from "@/lib/kingsley/goals";
import { work } from "@/lib/kingsley/jobs";

/** One whole day: the money, then the work, then any goals that were met, and last of all the tannoy. */
export const nextDay = (s: Kingsley): Kingsley => announce(reach(work(tick(s))));
