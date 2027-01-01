import { expect } from "vitest";

import { handy, type Help } from "@/lib/handy";

const NEEDS: [RegExp, string][] = [
  [/0\.0293071/, "÷ 0.0293071"],
  [/0\.4913/, "÷ 0.4913"],
  [/0\.37\d\d/, "× 0.3745"],
  [/\+ (£)?18\b/, "+ 18"],
  [/4,392/, "× 4,392"],
  [/× 24\b/, "× 24"],
  [/1\.645/, "× 1.645"],
  [/√/, "× √"],
  [/\dp? ÷ 100\b/, "÷ 100"],
  [/÷ 1,000\b/, "÷ 1,000"],
];
/** Everything the working uses that the question doesn't spell out has to be there to tap. */
export function expectHelp(t: { unit: string; help: Help[]; steps: string[] }, name: string) {
  const taps = t.help.map((h) => handy(h).tap);
  const working = t.steps.join(" ");
  for (const [used, tap] of NEEDS) {
    if (used.test(working)) expect(taps, `${name} needs ${tap}`).toContain(tap);
  }
  // Working that goes through MWh, therms or whole pounds has to be brought down to thousands or millions
  if (/\d,\d{3}/.test(working) && /^(£|)(k|m)\b/.test(t.unit)) {
    expect(taps, `${name} is in ${t.unit}`).toContain(
      t.unit.replace("£", "").startsWith("k") ? "÷ 1,000" : "÷ 1,000,000",
    );
  }
}
