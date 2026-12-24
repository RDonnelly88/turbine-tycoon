import { BOARD } from "@/lib/steps/board";
import { DESK } from "@/lib/steps/desk";
import { MARKET } from "@/lib/steps/market";
import { OFFICE } from "@/lib/steps/office";
import { PLANT } from "@/lib/steps/plant";
import { RISK } from "@/lib/steps/risk";
import { WHY } from "@/lib/steps/why";
import type { Step } from "@/lib/tasks";

/** The questions everyone asks, then the six seats, in the order the power goes through them. */
export const STEPS: Step[] = [WHY, MARKET, PLANT, DESK, OFFICE, RISK, BOARD];
