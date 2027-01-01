import {
  VAR_LIMIT,
  covered,
  dealsCash,
  has,
  open,
  today,
  value,
  varNow,
  type Kingsley,
} from "@/lib/kingsley/company";
import { NEAR_SHEEP, YOURS, headOf, onFoot, type Spot } from "@/lib/kingsley/map";
import { RIVAL, RIVAL_IN_FULL, rivalWorth } from "@/lib/kingsley/rival";
import { startOf } from "@/lib/kingsley/starts";
import { FREEZE, THAW, WINTER } from "@/lib/kingsley/year";
import { PEOPLE, type Person } from "@/lib/people";
import { hash, random, shuffle } from "@/lib/random";

/* What everyone's thinking, and what comes over the tannoy. None of it changes the game. */

type When = (s: Kingsley) => boolean;
type Line = string | [When, string];
type Talker = Exclude<Person, "fiona"> | "trader" | "you" | "cat" | "sheep" | "home";

const windy: When = (s) => today(s).wind > 0.6;
const still: When = (s) => today(s).wind < 0.18;
const dear: When = (s) => today(s).power > 115;
const cheap: When = (s) => today(s).power < 70;
const skint: When = (s) => s.cash < 4;
const rich: When = (s) => s.cash > 25;
const frozen: When = (s) => s.day >= FREEZE && s.day < THAW;
const wintry: When = (s) => s.day >= WINTER;
const loved: When = (s) => s.trust > 75;
const loathed: When = (s) => s.trust < 30;
const busy: When = (s) => s.live.length > 1;
const losing: When = (s) => rivalWorth(s) > value(s);

export const THOUGHTS: Record<Talker, Line[]> = {
  isla: [
    [windy, "It’s blowing a hoolie. I love it."],
    [windy, "Look at them go! I could watch them all day. I have, in fact."],
    [still, "Not a breath. I’ve licked my finger and everything."],
    [dear, "Power’s dear today. I’ve turned my second screen off."],
    [cheap, "Cheap power! Quick, somebody charge something."],
    [frozen, "I said it’d be cold. I didn’t want to be right."],
    [losing, `${RIVAL} have a bigger sign than us. That’s all it is. A sign.`],
    "I can tell you what the wind’s doing in Shetland. Nobody’s asked yet.",
    "Every time I say “it depends”, Ruth writes something down.",
    "I named my first turbine. I won’t say what. It’s Alan.",
  ],
  kris: [
    [(s) => s.sold === 0, "I’ve got four phones and nothing to sell."],
    [(s) => covered(s) > 1, "We’ve sold more than we’ve got. Should I be sweating?"],
    [dear, "I sold last month. I’m going to go and look at a wall for a bit."],
    [windy, "All that wind, and half of it’s sold already. Lovely."],
    [frozen, "Three phones are ringing. I only like one of them."],
    "Buy low, sell high. People act as if it’s complicated.",
    "I said “mine” in the sandwich shop. Now I own nine rolls.",
    "It’s not shouting. It’s price discovery.",
  ],
  priya: [
    [(s) => s.traded > 8, "They deal in seconds. I type for hours."],
    [(s) => has(s, "matching"), "The computer checks the deals now. I check the computer."],
    [busy, "There’s a queue at your desk. I’ve given everyone a number."],
    "Somebody’s written “lots” in the box for how many.",
    "I’ve found a nought. Now I need to find out who’s missing one.",
    "If it isn’t in the system, it didn’t happen. That includes lunch.",
    "I colour in my calendar. It’s the best part of the week.",
  ],
  morag: [
    [(s) => varNow(s) > VAR_LIMIT, "We’re over the limit. I’ve put on my serious cardigan."],
    [(s) => open(s) < 0, "They’ve promised wind that hasn’t been invented yet."],
    [rich, "There’s money in the bank. It makes me nervous. Everything does."],
    [wintry, "It’s going to be fine. I’ve worked out eleven ways that it isn’t."],
    "I took a brolly to the beach once. I was right to.",
    "People go quiet when I walk in. It’s very efficient.",
    "What if the coffee machine breaks? Has anybody modelled that?",
  ],
  dev: [
    [windy, "The wind’s above average. So am I, today."],
    [still, "No wind and no milk. It’s that sort of morning."],
    [frozen, "One day in twenty, I said. It’s been six in a row."],
    [busy, "I’d help, but I’m in the middle of a very long sum."],
    "I should have bought a sandwich when they were 80p. I had a feeling.",
    "My spreadsheet’s got a spreadsheet.",
    "95% sure I left the oven off.",
  ],
  ruth: [
    [skint, "I’ve started bringing in my own teabags. That’s how it is."],
    [rich, "All that money. You could get a wind farm with that. Just saying."],
    [loved, "Someone in the Co-op shook my hand. I’d only gone in for eggs."],
    [loathed, "I’ve stopped answering the door."],
    [losing, `If I see that smug ${RIVAL} van once more, I won’t be responsible.`],
    [frozen, "I’m wearing two jumpers, and one of them isn’t mine."],
    "I started this place with one turbine and a borrowed van.",
    "They think I can’t hear them from in here. I can hear everything.",
    "I’ve been Employee of the Month since 2009. I pick it.",
  ],
  euan: [
    [(s) => s.loan > 0, "We owe the banks £40m. I’ve been humming a lot."],
    [skint, "I’ve looked down the back of the sofa. £1.20 and a pen."],
    [rich, "I like to look at the balance before bed. It’s soothing."],
    "The bank sent us a hamper. What do they know?",
    "Cash is king. I’ve got it on a mug.",
    "I’ve never met a queue I couldn’t make shorter with a form.",
  ],
  catriona: [
    [
      (s) => dealsCash(s.month) < -2,
      "We’ve made a profit and we’ve got less money. I love this job.",
    ],
    [loathed, "The regulator’s letter has pictures. It’s never good when there are pictures."],
    [(s) => s.profit > 20, "That’s a good number. I’ve checked it twice, for the pleasure of it."],
    "Bad news early, good news never. That’s all I ask.",
    "I can hear somebody rounding up.",
    "Who put a jacuzzi through as “cooling equipment”?",
  ],
  alasdair: [
    [frozen, "In 1963 we burned the piano."],
    [windy, "Bracing!"],
    [losing, `I play golf with ${RIVAL}’s chairman. Do win. He’s unbearable.`],
    "I’ve asked one very good question today. I’ll have a biscuit.",
    "I thought this was the bowls club. I’ve been coming for nine years now.",
    "Nobody’s told me what a megawatt is, and it’s too late to ask.",
  ],
  mark: [
    [(s) => s.plantOn, "She’s running sweet today. Listen to that."],
    [windy, "The wind’s doing all the work. I’ve put the kettle on."],
    [(s) => !s.plantOn, "All quiet. I’ve polished the big spanner."],
    [still, "No wind? Right. Stand back."],
    "It isn’t a hat. It’s a hard hat. There’s a difference, and it’s £14.",
    "Forty years I’ve been told to turn it down. I’ve got used to it.",
    "I’m next to a boiler all day and my feet are still cold.",
  ],
  skye: [
    [windy, "Look at them go! I never get tired of this."],
    [still, "Come on, wind. Just a wee puff."],
    [frozen, "It’s so cold my flask’s got a flask."],
    [wintry, "Winter’s when they earn the most. I’ve bought better gloves."],
    [losing, `I’ve seen ${RIVAL}’s turbines. Ours are taller. I’ve checked.`],
    "People ask what happens when it’s not windy. I have a sandwich.",
    "I said good morning to all of them. It takes until lunch.",
    "One of them needs oiling. I’ll know which when it squeaks again.",
    "The sheep like the shade. We’ve an understanding.",
  ],
  trader: [
    [dear, "It’s going up! Is that good? Which way round are we?"],
    [cheap, "It’s going down! Everyone look busy."],
    [windy, "Windy. Buy umbrellas. Wait, no. Sell umbrellas."],
    [wintry, "I’ve not seen daylight since October."],
    "If I lean back and nod, people think I know something.",
    "I’ve got two screens, so I can be wrong twice as fast.",
    "Long, short, long, short. It’s like doing up a cardigan.",
    "Who keeps putting the cat on my chair?",
  ],
  you: [
    [busy, "Everybody wants me. I might hide behind the plant."],
    [skint, "Don’t look at the bank balance. I looked at the bank balance."],
    [rich, "I could buy so many sheep."],
    [windy, "That’s my wind. Well, it’s everybody’s. But I’m selling it."],
    [frozen, "Just keep smiling. Nobody can see the spreadsheet."],
    "I’m the boss. I think I’m the boss. I should check.",
    "I came in for a stapler, and now I run a power company.",
    "Nobody’s asked if I know what I’m doing. I’m going to leave it that way.",
  ],
  cat: [
    [frozen, "The server’s warm. The server’s mine."],
    [still, "At last. Someone’s turned the big fans off."],
    [windy, "Too much weather."],
    "Prrrrrrr.",
    "I sat on the winter forecast. It’s better now.",
    "I’ve been here longer than any of them. I’ve seen things.",
    "That pen was on the desk. It isn’t any more. You’re welcome.",
    "Feed me and I’ll tell you where the price is going.",
  ],
  sheep: [
    [windy, "Baa! My hair!"],
    [still, "Baa. The big white trees have stopped."],
    [frozen, "Baa. Who’s laughing at the jumper now?"],
    [losing, `Baa. I wouldn’t graze at ${RIVAL}’s.`],
    "Baa.",
    "Baa? Baa.",
    "Baa. Good shade, these turbines. You’ve got to keep moving, mind.",
    "Baa. I counted people last night. I dropped right off.",
    "Baa. The other one’s in charge.",
  ],
  home: [
    [frozen, "Is it just me, or has the budgie got a scarf on?"],
    [loved, "I switched to Kingsley and my kettle’s never been happier."],
    [loathed, "I’m only staying because I can’t find the password."],
    [windy, "Good drying day! And that’s our power it’s making. Two for one."],
    "Who’s left the landing light on? I’m not made of money.",
    "I know where the smart meter is. I’m just not ready to look at it.",
    "I can see a turbine from the bath. It’s very relaxing.",
  ],
};

/** Someone or something on the map that can be tapped, and what to call it. */
export type Folk = {
  key: string;
  who: Talker;
  name: string;
  at: Spot;
  /** Only in the drawing on a wide screen */ far?: boolean;
};

const SITTING = Object.keys(THOUGHTS).filter(
  (k): k is Person & Talker => k in PEOPLE && k !== "mark" && k !== "skye",
);
const first = (who: Person) => PEOPLE[who].name.split(" ")[0];

/** Everyone who's there today. */
export function folk(s: Kingsley): Folk[] {
  const out: Folk[] = [];
  const add = (key: string, who: Talker, name: string, at: Spot, far?: boolean) =>
    out.push({ key, who, name, at, far });
  for (const who of SITTING) {
    if (who === "isla" || headOf(who, s.seats) !== headOf(who, [])) {
      add(who, who, first(who), onFoot(headOf(who, s.seats)));
    }
  }
  if (s.farms) add("skye", "skye", first("skye"), onFoot(headOf("skye", s.seats)));
  if (s.plant) add("mark", "mark", first("mark"), onFoot(headOf("mark", s.seats)));
  add("you", "you", "You", onFoot.at(YOURS.x, YOURS.y));
  if (has(s, "desk")) {
    for (const [i, [x, y]] of [
      [10.05, 5.15],
      [11.8, 5.15],
      [8.4, 8.05],
      [11.9, 8.05],
    ].entries()) {
      add(`trader${i}`, "trader", "A trader", onFoot.at(x, y));
    }
  }
  if (s.homes) add("home", "home", "Someone at home", [-212, 402]);
  add("cat", "cat", "Ron the cat", onFoot.at(11.75, 13.25));
  for (const [i, { left, top, far }] of NEAR_SHEEP.entries()) {
    add(`sheep${i}`, "sheep", "A sheep", [left, top - 6], far);
  }
  return out;
}

/** What one of them's thinking, on the nth time of asking today. What's going on comes before anything else on their mind. */
export function thoughtOf(s: Kingsley, { key, who }: Folk, nth: number): string {
  const mixed = shuffle(THOUGHTS[who], random(hash(`${s.seed}:${s.day}:${key}`)));
  const now = mixed.flatMap((l) => (typeof l !== "string" && l[0](s) ? [l[1]] : []));
  const any = mixed.filter((l): l is string => typeof l === "string");
  const lines = [...now.slice(0, 1), ...any.slice(0, 1), ...now.slice(1), ...any.slice(1)];
  return lines[nth % lines.length];
}

/** The office tannoy. The first is always the first, and the rest come in any order. */
export const TANNOY: Line[] = [
  "Welcome to Kingsley Power. Tap on anybody to see what they’re thinking. Tap on the cat at your own risk.",
  [(s) => s.battery, "Would whoever’s charging a car off the battery please stop."],
  "The lift’s out of order. We’re in a one-storey building, so please report whoever put in a lift.",
  "Staff are reminded that “it was windy” isn’t a reason to be late. We of all people.",
  "There’s cake in the kitchen. There was cake in the kitchen.",
  "Would the owner of a small red tractor please move it. It’s in Ruth’s space.",
  [
    (s) => has(s, "desk"),
    "Traders are reminded that the stationery cupboard isn’t for sale. Again.",
  ],
  [(s) => has(s, "desk"), "A phone’s been found on the trading floor. It says it’s up 4%."],
  [
    (s) => has(s, "office"),
    "Would whoever booked a deal for “a wheen of megawatts” please see Priya.",
  ],
  [(s) => has(s, "risk"), "The risk team’s sweepstake has been cancelled, owing to the risk."],
  [
    (s) => has(s, "board"),
    "The board would like it known that nobody was asleep. They were thinking.",
  ],
  "St Mirrenergy have challenged us to five-a-sides. Anyone who can run, or who’s seen it done, please tell Ruth.",
  [
    (s) => s.plant,
    "Mark at Firehill says it isn’t a sauna, and would people please stop bringing towels.",
  ],
  [
    (s) => s.homes > 0,
    "A customer’s rung to say thank you. We’ve asked them to put it in writing, as nobody believes us.",
  ],
  [
    (s) => s.farms > 2,
    "Visitors are reminded that the turbines aren’t fans, and can’t be turned round.",
  ],
  [skint, "Biscuits are now one each. We’ll get through this."],
  [rich, "The good biscuits are back. Please don’t all rush."],
  [loathed, "If anybody asks, you work next door."],
  [
    loved,
    "A child’s sent us a drawing of a turbine with a smile on it. It’s going up in reception.",
  ],
  [windy, "It’s windy out. Hats at your own risk, and well done, everybody."],
  [still, "There’s no wind today. Would everyone please open a door and close it again."],
  [losing, `Whoever’s wearing the ${RIVAL_IN_FULL} lanyard, we can see you.`],
  [wintry, "Would people please stop putting jumpers on the plants. They’re plastic."],
  "Today’s fire drill has been put off, as it’s raining.",
  "Ron’s had breakfast. Please don’t believe anything you’re told.",
  "A sheep’s been seen in the car park. Act normally.",
  "The meeting about having fewer meetings is now two meetings.",
  "Somebody’s left a pie and Bovril in reception. It’ll be there until half-time.",
  "Lost property has a glove, a kazoo and a set of teeth. Teeth will be asked for at the desk.",
  "It’s Bring Your Dog to Work day. It’s also Ron’s day off, for reasons that will be clear.",
];

const QUIET_FOR = 3;
const NEXT_IN = 9;
/** Says something over the tannoy, if nothing much has happened for a few days. It keeps out of the way of the freeze. */
export function announce(s: Kingsley): Kingsley {
  const grim = s.day >= FREEZE - 9 && s.day <= THAW + 3;
  const due = s.said ? s.day - s.said.day >= NEXT_IN : s.day - startOf(s).day >= QUIET_FOR + 1;
  if (s.over || grim || !due || s.day - (s.news[0]?.day ?? 0) < QUIET_FOR) return s;
  const had = s.said?.had ?? [];
  const rest = shuffle(TANNOY.map((_, i) => i).slice(1), random(hash(`${s.seed}:tannoy`)));
  const i = [0, ...rest].find((n) => {
    const line = TANNOY[n];
    return !had.includes(n) && (typeof line === "string" || line[0](s));
  });
  if (i === undefined) return s;
  const line = TANNOY[i];
  return {
    ...s,
    said: { day: s.day, text: typeof line === "string" ? line : line[1], had: [...had, i] },
  };
}
