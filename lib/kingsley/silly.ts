import { has, type Kingsley } from "@/lib/kingsley/company";
import type { Moment } from "@/lib/kingsley/crisis";
import { RIVAL, RIVAL_IN_FULL } from "@/lib/kingsley/rival";
import { hash, random, shuffle } from "@/lib/random";
import type { Option } from "@/lib/tasks";

/*
 * The days that nobody plans for. They're small, and there's still a right
 * thing to do. Each company gets the first one and a few of the rest.
 */
const EACH = 3;

type Silly = Pick<Moment, "id" | "day" | "who" | "label" | "needs"> & { also?: Moment["also"]; title: string; body: string[]; options: Option[] };
const WRITTEN: Silly[] = [
  {
    id: "s-sheep",
    day: 24,
    who: "isla",
    label: "Sheep in the road",
    title: "Sheep in the road",
    body: ["The van can’t get up to the wind farm. There are **forty sheep** in the road, and the one at the front looks as if she’s made up her mind.", "One of the turbines is due its service. What should I tell them?"],
    options: [
      { text: "“Toot the horn and keep going. They’ll soon shift.”", marks: { judgement: 0, people: 0 }, effect: { trust: -1 }, reply: "They didn’t shift. One of them sat down. The farmer heard the horn from two fields away, and had some words of their own." },
      { text: "“Ring the farmer, and put the kettle on.”", marks: { judgement: 2, people: 2 }, effect: { trust: 2 }, reply: "One quad bike, one whistle, and the road was clear in four minutes. The farmer gets rent for those turbines, and stayed for a biscuit." },
      { text: "“Hire a sheepdog. We’ll want one again.”", marks: { judgement: 1, people: 1 }, effect: { profit: -0.1 }, reply: "Good idea, wrong dog. Biscuit’s afraid of sheep, and lives in reception now." },
    ],
  },
  {
    id: "s-kettles",
    day: 45,
    who: "isla",
    label: "Everyone’s kettle",
    title: "Everyone’s kettle",
    body: ["It’s the cup final tonight. At half-time a few million people will get up and put the kettle on, **all at once**. It’s a real thing, and the grid plans for it.", "Power for that half hour will be dearer. Do we do anything?"],
    options: [
      { text: "“Buy a little more for that half hour now, before everyone else thinks of it.”", marks: { judgement: 2 }, effect: { profit: 0.1 }, reply: "Half-time came, and so did the kettles. We had the power already, and sold the bit that was left over. It went to penalties, so we got to do it twice." },
      { text: "“Ask everybody to have a cold drink.”", marks: { judgement: 0 }, effect: { trust: -1 }, reply: "It was a nice email. Eleven people had squash. The rest had tea, and some of them wrote back." },
      { text: "“Leave it. It’s only a few kettles, so how bad can it be?”", marks: { judgement: 1 }, effect: { profit: -0.1 }, reply: "A kettle’s about 3 kW. A million of them is 3 GW, which is several big power stations, for as long as it takes to make a brew." },
    ],
  },
  {
    id: "s-van",
    day: 75,
    who: "ruth",
    label: "There’s a van outside",
    title: "There’s a van outside",
    body: [`“**${RIVAL_IN_FULL}** have parked a van across the road. It’s got **SWITCH TO GREEN-POWER MORTON** on the side in letters a yard high, and it’s facing my window.`, "I’d like it dealt with. I’d also like not to be in the paper.”"],
    options: [
      { text: "“Let its tyres down. I’ll keep a lookout.”", marks: { judgement: 0, people: 0 }, effect: { trust: -5 }, reply: "It had a camera on it. You’re in the paper. You’re quite recognisable." },
      { text: "“Park two of ours in front of it.”", marks: { judgement: 1, people: 1 }, effect: { profit: -0.1 }, reply: `${RIVAL} brought a third. By Friday there were nine vans, and nobody in the street could get out.` },
      { text: "“Take the driver a bacon roll and ask how it’s going.”", marks: { judgement: 1, people: 2 }, effect: { trust: 3 }, reply: "It was going badly. They’d been there since six with no heater. They’ve switched to us." },
    ],
  },
  {
    id: "s-gull",
    day: 110,
    who: "isla",
    label: "A gull on the sensor",
    title: "A gull on the sensor",
    body: ["Our wind sensor says it’s **dead calm** on the hill. The turbines are going round like the clappers. I’ve looked at the camera, and there’s a **seagull** sitting on it.", "I need to say how much we’ll make this afternoon. What do I go by?"],
    options: [
      { text: "“The sensor. It cost more than the seagull did.”", marks: { judgement: 0 }, effect: { profit: -0.2 }, reply: "So we sold next to nothing, made plenty, and got a poor price for the difference. That’s [[imbalance]], and it’s the first we’ve had with feathers on." },
      { text: "“Send someone up the hill with a bag of chips.”", marks: { judgement: 1 }, effect: { profit: -0.1 }, reply: "It left at once. Then it came back, with everybody it knew." },
      { text: "“What the turbines are making. They can’t be sat on.”", marks: { judgement: 2 }, effect: { trust: 1 }, reply: "Right. If one number says something odd, look for another that ought to agree with it. The gull got bored at about three." },
    ],
  },
  {
    id: "s-cat",
    day: 150,
    who: "kris",
    label: "The cat’s done a deal",
    needs: "desk",
    title: "The cat’s done a deal",
    body: ["“Right. Don’t shout. I went for a coffee, and **Ron** walked across my keyboard. We seem to have offered to buy **4,444 MW**.", "Somebody’s said yes.”"],
    options: [
      { text: "“Ring them now. Tell them the truth, and ask to cancel it.”", marks: { judgement: 2, people: 2 }, effect: { trust: 2 }, reply: "There was a long silence, and then they asked what sort of cat. It’s cancelled. The desk has a rule about locking screens now, and Ron has a rule about nothing." },
      { text: "“Keep it. That cat might be on to something.”", marks: { judgement: 0, people: 1 }, effect: { profit: -0.6 }, reply: "It wasn’t. That’s more power than the city we’re sitting in uses. It took Kris all day to sell it back, a bit at a time, to people who could tell." },
      { text: "“Delete it at our end, and we’ll never speak of it.”", marks: { judgement: 0, people: 0 }, effect: { trust: -4 }, reply: "They had it at their end. That’s what the other side’s for. It took a week and two lawyers, and one of them was allergic." },
    ],
  },
  {
    id: "s-name",
    day: 222,
    who: "isla",
    label: "Naming a turbine",
    title: "Naming a turbine",
    also: (s) => s.farms > 0,
    body: ["The primary school down the road can see our wind farm from the playground. They’d like to **give one of the turbines a name**.", "There’s been a vote. The front runner is **Blowy McBlowface**. What do I tell them?"],
    options: [
      { text: "“It’s got a name. It’s Turbine Three.”", marks: { judgement: 0, people: 0 }, effect: { trust: -2 }, reply: "They took it well, considering. There’s a drawing on the way, and you’re in it. You’ve got horns." },
      { text: "“Sold! Paint it on, and get them all up for a look inside.”", marks: { judgement: 2, people: 2 }, effect: { trust: 4 }, reply: "Twenty-six children in hard hats, and four of them want to be engineers. It’s the best day out this company’s ever had. Blowy’s a good turbine, too." },
      { text: "“Love it. Let’s see if a crisp company will pay to be the name.”", marks: { judgement: 0, people: 0 }, effect: { profit: 0.2, trust: -4 }, reply: "They would, and they did. It’s cheese and onion. The children have moved on to a petition." },
    ],
  },
  {
    id: "s-santa",
    day: 250,
    who: "mark",
    label: "Santa’s on the chimney",
    needs: "plant",
    title: "Santa’s on the chimney",
    body: ["“I’ll be quick. Somebody’s tied a **ten-foot inflatable Santa** to my number two chimney. It looks grand. The village loves it.", "It’s also right above where the hot air comes out, and I’m due to start up at four. What do you want done?”"],
    options: [
      { text: "“Start up as planned. He’s Santa. He’s used to chimneys.”", marks: { judgement: 0, people: 0 }, effect: { profit: -0.2, trust: -3 }, reply: "He went up at ten past four, and he’s still going. Air traffic control rang twice. Some of the children saw." },
      { text: "“Move him to the gatehouse roof first, and start a bit late.”", marks: { judgement: 2, people: 2 }, effect: { trust: 3 }, reply: "He’s waving at the road now, with lights on. You lost twenty minutes, and there’s a queue of cars taking his picture. The wind farm’s asked if it can have a reindeer." },
      { text: "“Leave him up, and keep the plant off till January.”", marks: { judgement: 0, people: 2 }, effect: { profit: -0.4 }, reply: "The village was delighted. It was the dearest inflatable in Scotland, and he’d started to sag by the 20th." },
    ],
  },
];

/** The ones this company's going to have. */
export const sillyOnes = (s: Kingsley): string[] => {
  const [always, ...rest] = WRITTEN.map((w) => w.id);
  return [always, ...shuffle(rest, random(hash(`${s.seed}:silly`))).slice(0, EACH)];
};

export const SILLY: Moment[] = WRITTEN.map(({ id, day, who, label, needs, also, title, body, options }) => ({
  id,
  day,
  who,
  label,
  needs,
  quiet: true,
  also: (s) => sillyOnes(s).includes(id) && (!needs || has(s, needs)) && (!also || also(s)),
  task: () => ({ id, kind: "choice", title, from: who, body, options }),
}));
