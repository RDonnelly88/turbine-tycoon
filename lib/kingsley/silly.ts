import { has, type Kingsley } from "@/lib/kingsley/company";
import type { Moment } from "@/lib/kingsley/crisis";
import { RIVAL, RIVAL_IN_FULL } from "@/lib/kingsley/rival";
import { hash, random, shuffle } from "@/lib/random";
import type { Option } from "@/lib/tasks";

/*
 * The days that nobody plans for. They're small, and there's still a right
 * thing to do. Each company gets the first one and a few of the rest.
 */
const EACH = 7;
/** Days between them, at the least, so that they’re spread through the year */
const APART = 12;

type Silly = Pick<Moment, "id" | "day" | "who" | "label" | "needs"> & {
  also?: Moment["also"];
  title: string;
  body: string[];
  options: Option[];
};
const WRITTEN: Silly[] = [
  {
    id: "s-sheep",
    day: 24,
    who: "isla",
    label: "Sheep in the road",
    title: "Sheep in the road",
    body: [
      "The van can’t get up to the wind farm. There are **forty sheep** in the road, and the one at the front looks as if she’s made up her mind.",
      "One of the turbines is due its service. What should I tell them?",
    ],
    options: [
      {
        text: "“Toot the horn and keep going. They’ll soon shift.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -1 },
        reply:
          "They didn’t shift. One of them sat down. The farmer heard the horn from two fields away, and had some words of their own.",
      },
      {
        text: "“Ring the farmer, and put the kettle on.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 2 },
        reply:
          "One quad bike, one whistle, and the road was clear in four minutes. The farmer gets rent for those turbines, and stayed for a biscuit.",
      },
      {
        text: "“Hire a sheepdog. We’ll want one again.”",
        marks: { judgement: 1, people: 1 },
        effect: { profit: -0.1 },
        reply: "Good idea, wrong dog. Biscuit’s afraid of sheep, and lives in reception now.",
      },
    ],
  },
  {
    id: "s-kettles",
    day: 45,
    who: "isla",
    label: "Everyone’s kettle",
    title: "Everyone’s kettle",
    body: [
      "It’s the cup final tonight. At half-time a few million people will get up and put the kettle on, **all at once**. It’s a real thing, and the grid plans for it.",
      "Power for that half hour will be dearer. Do we do anything?",
    ],
    options: [
      {
        text: "“Buy a little more for that half hour now, before everyone else thinks of it.”",
        marks: { judgement: 2 },
        effect: { profit: 0.1 },
        reply:
          "Half-time came, and so did the kettles. We had the power already, and sold the bit that was left over. It went to penalties, so we got to do it twice.",
      },
      {
        text: "“Ask everybody to have a cold drink.”",
        marks: { judgement: 0 },
        effect: { trust: -1 },
        reply:
          "It was a nice email. Eleven people had squash. The rest had tea, and some of them wrote back.",
      },
      {
        text: "“Leave it. It’s only a few kettles, so how bad can it be?”",
        marks: { judgement: 1 },
        effect: { profit: -0.1 },
        reply:
          "A kettle’s about 3 kW. A million of them is 3 GW, which is several big power stations, for as long as it takes to make a brew.",
      },
    ],
  },
  {
    id: "s-van",
    day: 75,
    who: "ruth",
    label: "There’s a van outside",
    title: "There’s a van outside",
    body: [
      `“**${RIVAL_IN_FULL}** have parked a van across the road. It’s got **SWITCH TO GREENWATT MORTON** on the side in letters a yard high, and it’s facing my window.`,
      "I’d like it dealt with. I’d also like not to be in the paper.”",
    ],
    options: [
      {
        text: "“Let its tyres down. I’ll keep a lookout.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -5 },
        reply: "It had a camera on it. You’re in the paper. You’re quite recognisable.",
      },
      {
        text: "“Park two of ours in front of it.”",
        marks: { judgement: 1, people: 1 },
        effect: { profit: -0.1 },
        reply: `${RIVAL} brought a third. By Friday there were nine vans, and nobody in the street could get out.`,
      },
      {
        text: "“Take the driver a bacon roll and ask how it’s going.”",
        marks: { judgement: 1, people: 2 },
        effect: { trust: 3 },
        reply:
          "It was going badly. They’d been there since six with no heater. They’ve switched to us.",
      },
    ],
  },
  {
    id: "s-gull",
    day: 110,
    who: "isla",
    label: "A gull on the sensor",
    title: "A gull on the sensor",
    body: [
      "Our wind sensor says it’s **dead calm** on the hill. The turbines are going round like the clappers. I’ve looked at the camera, and there’s a **seagull** sitting on it.",
      "I need to say how much we’ll make this afternoon. What do I go by?",
    ],
    options: [
      {
        text: "“The sensor. It cost more than the seagull did.”",
        marks: { judgement: 0 },
        effect: { profit: -0.2 },
        reply:
          "So we sold next to nothing, made plenty, and got a poor price for the difference. That’s [[imbalance]], and it’s the first we’ve had with feathers on.",
      },
      {
        text: "“Send someone up the hill with a bag of chips.”",
        marks: { judgement: 1 },
        effect: { profit: -0.1 },
        reply: "It left at once. Then it came back, with everybody it knew.",
      },
      {
        text: "“What the turbines are making. They can’t be sat on.”",
        marks: { judgement: 2 },
        effect: { trust: 1 },
        reply:
          "Right. If one number says something odd, look for another that ought to agree with it. The gull got bored at about three.",
      },
    ],
  },
  {
    id: "s-cat",
    day: 150,
    who: "kris",
    label: "The cat’s done a deal",
    needs: "desk",
    title: "The cat’s done a deal",
    body: [
      "“Right. Don’t shout. I went for a coffee, and **Ron** walked across my keyboard. We seem to have offered to buy **4,444 MW**.",
      "Somebody’s said yes.”",
    ],
    options: [
      {
        text: "“Ring them now. Tell them the truth, and ask to cancel it.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 2 },
        reply:
          "There was a long silence, and then they asked what sort of cat. It’s cancelled. The desk has a rule about locking screens now, and Ron has a rule about nothing.",
      },
      {
        text: "“Keep it. That cat might be on to something.”",
        marks: { judgement: 0, people: 1 },
        effect: { profit: -0.6 },
        reply:
          "It wasn’t. That’s more power than the city we’re sitting in uses. It took Kris all day to sell it back, a bit at a time, to people who could tell.",
      },
      {
        text: "“Delete it at our end, and we’ll never speak of it.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -4 },
        reply:
          "They had it at their end. That’s what the other side’s for. It took a week and two lawyers, and one of them was allergic.",
      },
    ],
  },
  {
    id: "s-name",
    day: 222,
    who: "isla",
    label: "Naming a turbine",
    title: "Naming a turbine",
    also: (s) => s.farms > 0,
    body: [
      "The primary school down the road can see our wind farm from the playground. They’d like to **give one of the turbines a name**.",
      "There’s been a vote. The front runner is **Blowy McBlowface**. What do I tell them?",
    ],
    options: [
      {
        text: "“It’s got a name. It’s Turbine Three.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -2 },
        reply:
          "They took it well, considering. There’s a drawing on the way, and you’re in it. You’ve got horns.",
      },
      {
        text: "“Sold! Paint it on, and get them all up for a look inside.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 4 },
        reply:
          "Twenty-six children in hard hats, and four of them want to be engineers. It’s the best day out this company’s ever had. Blowy’s a good turbine, too.",
      },
      {
        text: "“Love it. Let’s see if a crisp company will pay to be the name.”",
        marks: { judgement: 0, people: 0 },
        effect: { profit: 0.2, trust: -4 },
        reply:
          "They would, and they did. It’s cheese and onion. The children have moved on to a petition.",
      },
    ],
  },
  {
    id: "s-santa",
    day: 250,
    who: "mark",
    label: "Santa’s on the chimney",
    needs: "plant",
    title: "Santa’s on the chimney",
    body: [
      "“I’ll be quick. Somebody’s tied a **ten-foot inflatable Santa** to my number two chimney. It looks grand. The village loves it.",
      "It’s also right above where the hot air comes out, and I’m due to start up at four. What do you want done?”",
    ],
    options: [
      {
        text: "“Start up as planned. He’s Santa. He’s used to chimneys.”",
        marks: { judgement: 0, people: 0 },
        effect: { profit: -0.2, trust: -3 },
        reply:
          "He went up at ten past four, and he’s still going. Air traffic control rang twice. Some of the children saw.",
      },
      {
        text: "“Move him to the gatehouse roof first, and start a bit late.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 3 },
        reply:
          "He’s waving at the road now, with lights on. You lost twenty minutes, and there’s a queue of cars taking his picture. The wind farm’s asked if it can have a reindeer.",
      },
      {
        text: "“Leave him up, and keep the plant off till January.”",
        marks: { judgement: 0, people: 2 },
        effect: { profit: -0.4 },
        reply:
          "The village was delighted. It was the dearest inflatable in Scotland, and he’d started to sag by the 20th.",
      },
    ],
  },
  {
    id: "s-wedding",
    day: 62,
    who: "skye",
    label: "Here comes the bride",
    title: "Here comes the bride",
    also: (s) => s.farms > 0,
    body: [
      "“There’s a couple who want to get **married under Turbine One**. They met up there, walking their dogs. It’s the loveliest thing I’ve ever been asked.",
      "Only, she’s got a very long veil, and he’s not a big lad. They’d like it **switched off for ten minutes** while they say the words.”",
    ],
    options: [
      {
        text: "“Switch the whole farm off for the day. It’s a wedding!”",
        marks: { judgement: 0, people: 2 },
        effect: { profit: -0.1, trust: 1 },
        reply:
          "It was beautiful, and it cost more than the reception. The other turbines were two miles away. Nobody would’ve noticed.",
      },
      {
        text: "“Just the one, for ten minutes. We’ll call it a present.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 3 },
        reply:
          "It cost us about £80 of power, which is less than a toaster and a card. They started it up again for the confetti. Some of that’s in Fife now.",
      },
      {
        text: "“We can’t stop for everyone. Tell her to hold on to it.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -3 },
        reply:
          "She held on to it. It held on to the best man. There’s a video, and four million people have seen it.",
      },
    ],
  },
  {
    id: "s-marrow",
    day: 136,
    who: "skye",
    label: "The marrow",
    title: "The marrow",
    body: [
      "“It’s the village show on Saturday. I was reversing the van, and I’ve gone over **the farmer’s marrow**. He’s been growing it since April. He’d **named** it.",
      "He doesn’t know yet. He’s in his kitchen, ironing the ribbon he’s going to win.”",
    ],
    options: [
      {
        text: "“Buy a big one from the supermarket and swap it. He’ll never know.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -4 },
        reply: "It had a sticker on it. It said “Produce of Spain”. He knew.",
      },
      {
        text: "“Knock on his door, now, and say sorry. Take a cake.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 3 },
        reply:
          "He went very quiet, and then he laughed until he had to sit down. He’s entered it as soup. It came second.",
      },
      {
        text: "“Say it was the wind.”",
        marks: { judgement: 0, people: 1 },
        effect: { trust: -2 },
        reply:
          "It’s the one excuse this company can never use. There’s a tyre mark on it, and it says Kingsley on the van.",
      },
    ],
  },
  {
    id: "s-mute",
    day: 167,
    who: "fiona",
    label: "Ruth’s on mute",
    title: "Ruth’s on mute",
    body: [
      "“Ruth’s giving her big speech to the whole company, by video. She’s been going for **eleven minutes**. She’s **on mute**.",
      "Nobody likes to say. Some of them are nodding. Somebody’s just done a thumbs up. What do we do?”",
    ],
    options: [
      {
        text: "“Nothing. It’s the best one she’s ever done.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -2 },
        reply:
          "She got to the end and asked for questions. There were none. She was really pleased, until she watched it back.",
      },
      {
        text: "“Unmute and tell her. Someone’s got to, and it’ll be you.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 2 },
        reply:
          "“How long?” said Ruth. Then she started again from the top, and it was better. She’s put you down as the person who tells her things.",
      },
      {
        text: "“Hold up a sign. Everyone hold up a sign.”",
        marks: { judgement: 1, people: 1 },
        effect: { trust: 1 },
        reply:
          "Forty people held up forty signs, back to front, as that’s how the cameras do it. She thought it was a protest.",
      },
    ],
  },
  {
    id: "s-bill",
    day: 192,
    who: "fiona",
    label: "A very big bill",
    also: (s) => s.homes > 0,
    title: "A very big bill",
    body: [
      "“We’ve sent someone a bill for **£1.4 million**. She’s got a one-bedroom flat. She’s being very nice about it, and she’s asked if she can **pay monthly**.",
      "The meter reading went in with the dot in the wrong place. She’s on line two.”",
    ],
    options: [
      {
        text: "“Say yes to monthly. That’s our year sorted.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -5 },
        reply:
          "It’d take her 1,900 years. She worked that out herself, and then she read it out on the radio.",
      },
      {
        text: "“Say sorry, put it right, and look for any others like it.”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 4 },
        reply:
          "There were eleven more, and one was a lighthouse. One wrong number’s a mistake. Twelve’s a process, and now somebody checks for it. She owes £61, and she’s framed the other one.",
      },
      {
        text: "“Put hers right, and hope that it’s the only one.”",
        marks: { judgement: 1, people: 1 },
        reply: "It wasn’t. The lighthouse rang on Thursday.",
      },
    ],
  },
  {
    id: "s-ghost",
    day: 212,
    who: "skye",
    label: "It’s haunted",
    title: "It’s haunted",
    also: (s) => s.farms > 0,
    body: [
      "“The village says there’s a **ghost** on the hill. There’s been moaning every night this week, and it’s coming from Turbine Four. It’s Halloween tomorrow, so they’re thrilled.",
      "I went up with a torch. It does moan. It moans **once every time it goes round**.”",
    ],
    options: [
      {
        text: "“Sell tickets. A fiver each, and bring your own sheet.”",
        marks: { judgement: 0, people: 1 },
        effect: { profit: -0.4 },
        reply:
          "We took £340 at the gate. Then the ghost seized up, and it cost £400,000 to lift it out with a crane.",
      },
      {
        text: "“Once a turn? That’s no ghost. Look at the bearing.”",
        marks: { judgement: 2, people: 1 },
        effect: { trust: 1 },
        reply:
          "Dry as a biscuit. It took a tub of grease and twenty minutes. A turbine nearly always tells you before it breaks, if you’re listening. The village would like its ghost back.",
      },
      {
        text: "“Send a priest up, to be on the safe side.”",
        marks: { judgement: 0, people: 1 },
        effect: { profit: -0.1 },
        reply: "He was very good with heights. He said it sounded like a bearing.",
      },
    ],
  },
  {
    id: "s-robot",
    day: 281,
    who: "dev",
    label: "I asked the computer",
    needs: "risk",
    title: "I asked the computer",
    body: [
      "“Don’t tell Morag. I was behind, so I asked a chatbot to do the price forecast. It says power’s going to be **£4,000 on Tuesday**, and it’s **completely certain**.",
      "It also says that Greenock’s the capital of Scotland. Should I send it round?”",
    ],
    options: [
      {
        text: "“Send it. It said it was certain, and it’s got nice bullet points.”",
        marks: { judgement: 0 },
        effect: { trust: -3 },
        reply:
          "It was £104 on Tuesday. The bullet points were lovely. Greenock’s asked for a parliament.",
      },
      {
        text: "“Ask it where that came from, then check it against the market.”",
        marks: { judgement: 2, people: 1 },
        effect: { trust: 2 },
        reply:
          "It said it had made a mistake, and thanked you for your patience. It’s handy for a first go, and it’s never the last word. You’ve found Dev’s other two forecasts as well.",
      },
      {
        text: "“Unplug it, and do the whole thing by hand from now on.”",
        marks: { judgement: 1 },
        reply: "Dev finished on Wednesday. It was right, and it was about Tuesday.",
      },
    ],
  },
  {
    id: "s-heat",
    day: 290,
    who: "isla",
    label: "The thermostat",
    title: "The thermostat",
    body: [
      "There’s a war on. Someone puts the office heating up to **24**, then someone else puts it down to **16**. It’s gone on for three days, and now the boiler’s making a noise like a cow.",
      "One lot are in shorts. The other lot are in sleeping bags. You’re the boss, so what’s it to be?",
    ],
    options: [
      {
        text: "“Nineteen, in a locked box, and a jumper for anyone who wants one.”",
        marks: { judgement: 2, people: 1 },
        effect: { trust: 2 },
        reply:
          "Nobody’s happy, which means it’s fair. Each degree’s worth about a tenth of the heating bill. The jumpers are red and yellow, and people have started wearing them to the shops.",
      },
      {
        text: "“Whatever you like. We’re a power company, we’ve got loads.”",
        marks: { judgement: 0, people: 1 },
        effect: { profit: -0.1 },
        reply: "We sell it. That’s different. By Thursday the plastic plants had melted.",
      },
      {
        text: "“Let them fight. The winner gets to pick.”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -1 },
        reply: "Ron won. It’s 31 degrees in here, and nobody’s allowed near the dial.",
      },
    ],
  },
  {
    id: "s-roses",
    day: 319,
    who: "ruth",
    label: "Somebody’s sent roses",
    title: "Somebody’s sent roses",
    body: [
      `“Two dozen, for Valentine’s Day. They’re from **${RIVAL_IN_FULL}**. There’s a card.`,
      "It says: ‘Roses are red, turbines are white. **Sell us your company**, we’ll treat you all right.’ There’s a number underneath. It isn’t a phone number.”",
    ],
    options: [
      {
        text: "“That’s a big number. Shall we at least ring them?”",
        marks: { judgement: 0, people: 0 },
        effect: { trust: -2 },
        reply:
          "“We shall not,” said Ruth. She’s put the roses in the car park. You may be sitting out there with them for a bit.",
      },
      {
        text: "“Send one back. ‘Violets are blue. Our turbines are too good for the likes of you.’”",
        marks: { judgement: 2, people: 2 },
        effect: { trust: 2 },
        reply:
          "It doesn’t quite scan, and she’s had it printed on a mug. Their chairman’s got it up in his toilet, apparently. He says it’s the nicest letter he’s had all winter.",
      },
      {
        text: "“Send them a bill for the vase.”",
        marks: { judgement: 1, people: 1 },
        reply:
          "They paid it, by return. £14.99. That worries me more than anything else they’ve done.",
      },
    ],
  },
];

/** The ones this company's going to have. */
export const sillyOnes = (s: Kingsley): string[] => {
  const [always, ...rest] = WRITTEN;
  const mine = [always];
  for (const w of shuffle(rest, random(hash(`${s.seed}:silly`)))) {
    if (mine.length <= EACH && mine.every((m) => Math.abs(m.day - w.day) >= APART)) mine.push(w);
  }
  return mine.map((w) => w.id);
};

export const SILLY: Moment[] = WRITTEN.map(
  ({ id, day, who, label, needs, also, title, body, options }) => ({
    id,
    day,
    who,
    label,
    needs,
    quiet: true,
    also: (s) => sillyOnes(s).includes(id) && (!needs || has(s, needs)) && (!also || also(s)),
    task: () => ({ id, kind: "choice", title, from: who, body, options }),
  }),
);
