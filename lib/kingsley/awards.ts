import { IDEA_KEYS, MAX_FARMS, MAX_HOMES, has, value, type Kingsley } from "@/lib/kingsley/company";
import { reckon } from "@/lib/kingsley/freeze";
import { record } from "@/lib/kingsley/jobs";
import { RIVAL, rivalWorth } from "@/lib/kingsley/rival";
import { overall } from "@/lib/marking";

type Award = { name: string; why: (s: Kingsley) => string; won: (s: Kingsley) => boolean };
const done = (s: Kingsley) => s.over === "done";
const ahead = (s: Kingsley) => Math.round(value(s)) - Math.round(rivalWorth(s));

/** The hardest to come by are first, as only the first few are handed out. */
export const AWARDS: Award[] = [
  {
    name: "Boldest Approach to Money",
    why: () => "For showing everyone what happens when it runs out.",
    won: (s) => s.over === "sold",
  },
  {
    name: "Least Likely to Get a Card",
    why: () => "The whole office signed the letter. Some of them signed it twice.",
    won: (s) => s.over === "sacked",
  },
  {
    name: "Friend to All Animals",
    why: (s) =>
      `You patted the cat and the sheep ${s.pats} times. They’ve asked if you’ll be in tomorrow.`,
    won: (s) => (s.pats ?? 0) >= 10,
  },
  {
    name: "Top of the Class",
    why: () => "You got nearly everything right. Nobody likes it, but they do respect it.",
    won: (s) => record(s).count >= 10 && overall(record(s).tally) >= 0.9,
  },
  {
    name: "It’s Snow Bother",
    why: () =>
      "You made money in the worst freeze in years. People have started asking what you know.",
    won: (s) => done(s) && reckon(s)?.verdict.key === "ahead",
  },
  {
    name: "Dressed for a Different Party",
    why: () => "You got nothing ready for the freeze, and then there was a freeze.",
    won: (s) => done(s) && !!s.cold?.length && !s.ready?.length && reckon(s)!.total < -4,
  },
  {
    name: "Winged It",
    why: () => "You never sold a single bit of the winter ahead, and got away with it.",
    won: (s) => done(s) && s.traded === 0,
  },
  {
    name: "Look, No Gas",
    why: () => "You got through a whole winter without owning a gas plant. Mark sends his regards.",
    won: (s) => done(s) && !s.plant,
  },
  {
    name: "Named in Several Letters",
    why: () => "The lights stayed on. The customers would still like a word.",
    won: (s) => done(s) && s.trust < 40,
  },
  {
    name: "All at Sea",
    why: () => "You bought into Thistle Bank. The seals have sent a card.",
    won: (s) => !!s.sea,
  },
  {
    name: "Biggest Fan",
    why: () => "You put a wind farm on every site there was.",
    won: (s) => s.farms >= MAX_FARMS,
  },
  {
    name: "Everybody’s Favourite",
    why: () => "People have started waving at the van.",
    won: (s) => done(s) && s.trust >= 90,
  },
  {
    name: "Would You Get That?",
    why: (s) => `${s.missed.length} people are still waiting for an answer.`,
    won: (s) => s.missed.length >= 4,
  },
  {
    name: "Quarter of a Million Kettles",
    why: () => "You’re supplying as many homes as you’re allowed, and they all want tea at once.",
    won: (s) => s.homes >= MAX_HOMES,
  },
  {
    name: "Ideas Above Your Station",
    why: () => "You put every idea to work. The suggestion box has asked for a rest.",
    won: (s) => IDEA_KEYS.every((i) => has(s, i)),
  },
  {
    name: "Fastest Finger on the Desk",
    why: (s) => `${s.traded} trades in a year. Kris has had to buy you your own phone.`,
    won: (s) => s.traded >= 20,
  },
  {
    name: `Beat ${RIVAL}, Which Is What Matters`,
    why: (s) => `By £${ahead(s)}m. Ruth’s had it framed.`,
    won: (s) => done(s) && ahead(s) > 0,
  },
  {
    name: "Second Place in a Two-Horse Race",
    why: () => `${RIVAL} have sent flowers. They’re nice flowers, which makes it worse.`,
    won: (s) => done(s) && ahead(s) < 0,
  },
  {
    name: "Six Thousand Left Backs",
    why: () => "For the battery park. Isla’s still naming them.",
    won: (s) => !!s.park,
  },
  {
    name: "Fully Charged",
    why: () => "For the battery. It’d like to thank you, but it’s flat.",
    won: (s) => s.battery,
  },
  {
    name: "Still Here",
    why: () => "You turned up every day until it was over. It’s more than some did.",
    won: () => true,
  },
];

const HANDED_OUT = 3;
export const awardsOf = (s: Kingsley) =>
  AWARDS.filter((a) => a.won(s))
    .slice(0, HANDED_OUT)
    .map((a) => ({ name: a.name, why: a.why(s) }));
