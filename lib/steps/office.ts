import { PERIODS } from "@/lib/market";
import type { Step } from "@/lib/tasks";
import { money, num, price } from "@/lib/units";

const { hours } = PERIODS.w27;

/* A deal booked £1.30 out */
const SLIP = 1.3;
const SLIP_MW = 30;
const slip = SLIP * SLIP_MW * hours;

/* Airdrie-Owe-Nians’ bill for November, both ways */
const OWED = 7.3;
const OWING = 3.1;

const PARTIES = ["Dunfirmline", "Airdrie-Owe-Nians", "Clydro"];

export const OFFICE: Step = {
  key: "office",
  title: "The middle office",
  tag: "Book the deals, find the mistakes, pay the right people",
  weather: "still",
  boss: "priya",
  days: [
    {
      id: "o1",
      date: "Monday 7 December",
      title: "Say that again?",
      weather: "windy",
      aim: "Turning a shouted conversation into a record.",
      tasks: [
        {
          id: "o1-hello",
          kind: "scene",
          title: "After the phone goes down",
          from: "priya",
          body: [
            "Traders think a deal’s over when they hang up. That’s when ours starts. We **book** it, get the other side to **[[confirmation|confirm]]** it, make sure the power’s **delivered**, and see that the right money goes to the right place.",
            "If we get one digit wrong, everything built on it is wrong as well: the desk’s position, Risk’s report and the cash. Nobody rings to say well done. It’s a lovely job.",
          ],
        },
        {
          id: "o1-first",
          kind: "ticket",
          title: "Your first ticket",
          from: "priya",
          body: [
            "This is off the recorded line. Fill in the [[dealticket|ticket]] from **our** side.",
          ],
          chat: [
            {
              who: "Broker",
              says: "Morning Kris. Win-27 baseload, I’ve got 134 bid, 134.60 offered.",
            },
            { who: "Kris", says: "Who’s the bid?" },
            { who: "Broker", says: "Dunfirmline, for 30 meg." },
            { who: "Kris", says: "OK, hit it. I’ll do the 30." },
            { who: "Broker", says: "Done. Thirty Win-27, thanks both." },
          ],
          fields: [
            {
              name: "We",
              options: ["Buy", "Sell"],
              answer: "Sell",
              why: "To [[hitlift|hit a bid]] is to sell to someone who’s bidding.",
            },
            {
              name: "Size",
              options: ["3 MW", "30 MW", "300 MW"],
              answer: "30 MW",
              why: "“Meg” is a megawatt.",
            },
            {
              name: "Product",
              options: ["Sum-27 baseload", "Win-27 baseload", "Win-27 peak"],
              answer: "Win-27 baseload",
              why: "Said twice, as it should be.",
            },
            {
              name: "Price",
              options: ["£134.00", "£134.30", "£134.60"],
              answer: "£134.00",
              why: "He sold, so he gets the bid.",
            },
            {
              name: "Other side",
              options: PARTIES,
              answer: "Dunfirmline",
              why: "The broker only introduces them. The deal’s with Dunfirmline.",
            },
          ],
          so: "“Hit” means sell and “lift” means buy. Get that one word backwards and you’re not 30 MW out, you’re 60.",
        },
        {
          id: "o1-second",
          kind: "ticket",
          title: "And this one",
          from: "priya",
          body: ["Same again. Listen to the end before you write anything down."],
          chat: [
            {
              who: "Broker",
              says: "Kris, Airdrie-Owe-Nians are offering Feb gas at 171. Fifty thousand a day.",
            },
            { who: "Kris", says: "Too rich. I’d pay 170 for it." },
            {
              who: "Broker",
              says: "Let me ask… He’ll meet you at 170 and a half, but only for twenty-five.",
            },
            { who: "Kris", says: "Go on then. Mine." },
            { who: "Broker", says: "You’re done. Twenty-five at seventy and a half." },
          ],
          fields: [
            {
              name: "We",
              options: ["Buy", "Sell"],
              answer: "Buy",
              why: "“Mine” means I’ll have it. “Yours” would’ve been selling.",
            },
            {
              name: "Size",
              options: ["25,000 therms a day", "50,000 therms a day", "25,000 MWh a day"],
              answer: "25,000 therms a day",
              why: "The size changed halfway through, and gas goes in [[therm|therms]].",
            },
            {
              name: "Product",
              options: ["Feb-27 gas", "Feb-27 power", "Sum-27 gas"],
              answer: "Feb-27 gas",
              why: "“Feb gas”, right at the start.",
            },
            {
              name: "Price",
              options: ["70.50p", "170.00p", "170.50p", "171.00p"],
              answer: "170.50p",
              why: "The broker says “seventy and a half”. Everyone on the call knows the hundred’s there. The system doesn’t.",
            },
            {
              name: "Other side",
              options: PARTIES,
              answer: "Airdrie-Owe-Nians",
              why: "They were the ones offering it.",
            },
          ],
          so: "Both the size and the price moved during the call, and the broker dropped a hundred at the end. Real calls are worse.",
        },
        {
          id: "o1-late",
          kind: "choice",
          title: "A small favour",
          from: "kris",
          body: [
            "“I forgot to book one yesterday. Sold 20 MW at ten past four. Can you put it in with this morning’s time on it? Saves us both the late-booking report.”",
          ],
          options: [
            {
              text: "“I’ll book it now with yesterday’s time, and mark it late. It’s one line on a report, and you’ll have forgotten by lunch.”",
              marks: { judgement: 2, people: 2 },
              reply:
                "He grumbled, and that was that. Yesterday’s position was wrong by 20 MW, and now anyone who looks can see why.",
            },
            {
              text: "“Just this once, since we’ve found it and nobody’s lost anything. But please try to book them on the day.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "You’ve just made a false record. The recorded line says 16:10, and yours says 08:20. Whoever finds it won’t care that it was only 20 MW.",
            },
            {
              text: "“No, and I’m going to have to raise this with Risk. Late booking’s a serious matter.”",
              marks: { judgement: 1, people: 0 },
              reply:
                "You’re right about the time. But the report goes to Risk by itself. Threatening him only means he won’t tell you next time.",
            },
          ],
        },
      ],
      learned: [
        "“Hit” and “yours” are selling. “Lift” and “mine” are buying.",
        "Listen to the end: sizes and prices change during the call.",
        "Book it with the time it happened, even when that’s awkward.",
      ],
    },
    {
      id: "o2",
      date: "Tuesday 8 December",
      title: "Do they agree?",
      weather: "still",
      aim: "Two records of the same deals, and the gaps between them.",
      tasks: [
        {
          id: "o2-recon",
          kind: "recon",
          title: "Monday’s deals",
          from: "priya",
          body: [
            "The left’s our system. The right’s what the other side sent. Tap any that don’t match and say what’s wrong.",
          ],
          deals: [
            {
              id: "K-3871",
              system: {
                side: "Sell",
                size: "30 MW",
                what: "Win-27 power",
                price: "£134.00",
                party: "Dunfirmline",
              },
              paper: {
                side: "Sell",
                size: "30 MW",
                what: "Win-27 power",
                price: "£134.00",
                party: "Dunfirmline",
              },
            },
            {
              id: "K-3872",
              system: {
                side: "Buy",
                size: "25,000 th/d",
                what: "Feb-27 gas",
                price: "70.50p",
                party: "Airdrie-Owe-Nians",
              },
              paper: {
                side: "Buy",
                size: "25,000 th/d",
                what: "Feb-27 gas",
                price: "170.50p",
                party: "Airdrie-Owe-Nians",
              },
              fault: {
                cause: "Wrong price",
                why: "“Seventy and a half.” Someone wrote down what was said and not what was meant. It shows a profit of a pound on every therm.",
              },
            },
            {
              id: "K-3873",
              system: {
                side: "Buy",
                size: "20 MW",
                what: "Sum-27 power",
                price: "£115.20",
                party: "Clydro",
              },
              paper: {
                side: "Sell",
                size: "20 MW",
                what: "Sum-27 power",
                price: "£115.20",
                party: "Clydro",
              },
              fault: {
                cause: "Wrong direction",
                why: "We sold it. The system thinks we’re 20 MW longer when we’re 20 MW shorter, so the position’s out by 40.",
              },
            },
            {
              id: "K-3874",
              system: {
                side: "Buy",
                size: "15 kt",
                what: "Dec-27 UKA",
                price: "£63.40",
                party: "Exchange",
              },
              paper: {
                side: "Buy",
                size: "15 kt",
                what: "Dec-27 UKA",
                price: "£63.40",
                party: "Exchange",
              },
            },
            {
              id: "K-3875",
              system: {
                side: "Sell",
                size: "30 MW",
                what: "Win-27 power",
                price: "£134.00",
                party: "Dunfirmline",
              },
              paper: null,
              fault: {
                cause: "Booked twice",
                why: "It’s K-3871 again. Dunfirmline’s only heard of one. Someone pressed the button twice.",
              },
            },
          ],
          so: "Three out of five, on an ordinary Monday. Most are found by breakfast and fixed by ten, which is why nobody’s ever heard of us.",
        },
        {
          id: "o2-worth",
          kind: "sum",
          title: "Does it matter?",
          from: "priya",
          body: [
            `Another one: **${SLIP_MW} MW** of Win-27, booked **${price(SLIP)}** too high. It’s ${num(hours)} hours. How wrong is the desk’s profit, in £ thousands?`,
          ],
          answer: slip / 1000,
          unit: "£k",
          dp: 0,
          hint: "The slip × MW × hours.",
          help: ["season", "thousand"],
          steps: [
            `${SLIP_MW} × ${num(hours)} = ${num(SLIP_MW * hours)} MWh`,
            `${price(SLIP)} × ${num(SLIP_MW * hours)} = ${money(slip)}`,
          ],
          so: "One mistyped digit, and it’s more than most people’s house deposit. This is what [[materiality]] is about: you chase the big ones first.",
        },
        {
          id: "o2-whose",
          kind: "choice",
          title: "Who’s wrong?",
          from: "priya",
          body: [
            "“Clydro’s confirmation says £118.40. We’ve got £118.60. Kris’s certain it was .60, and their trader’s certain it was .40. What do we do?”",
          ],
          options: [
            {
              text: "“Play back the call and look at the broker’s recap. Then whoever’s wrong changes theirs.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "It was .40. Kris bought the biscuits. That’s why the lines are recorded: nobody has to be called a liar.",
            },
            {
              text: "“Go with ours. Kris did the deal and he’s sure, so ask Clydro to send us a corrected one.”",
              marks: { judgement: 0, people: 0 },
              reply: "Everyone’s sure. That’s what makes it a dispute and not a typo.",
            },
            {
              text: "“Split the difference at £118.50. It’s a small amount, and it isn’t worth falling out over.”",
              marks: { judgement: 0, people: 1 },
              reply: "Now neither record’s right, and you’ve agreed a price that nobody dealt at.",
            },
          ],
        },
        {
          id: "o2-seats",
          kind: "sort",
          title: "Whose job is it?",
          from: "priya",
          body: ["You’ve seen most of the building now. Who should be doing each of these?"],
          buckets: ["Front office", "Middle office", "Back office"],
          items: [
            {
              id: "deal",
              text: "Agreeing a price with Clydro",
              answer: "Front office",
              why: "The [[frontoffice|front office]] deals. Nobody else should.",
            },
            {
              id: "check",
              text: "Checking today’s deals against the confirmations",
              answer: "Middle office",
              why: "It has to be someone who didn’t do the deal.",
            },
            {
              id: "pay",
              text: "Sending Dunfirmline its money on the twentieth",
              answer: "Back office",
              why: "The [[backoffice|back office]] settles. It’s kept well away from the people who trade.",
            },
            {
              id: "hedge",
              text: "Choosing how much of next winter to sell this month",
              answer: "Front office",
              why: "Within limits that somebody else sets.",
            },
            {
              id: "price",
              text: "Checking the desk’s closing prices against the broker’s",
              answer: "Middle office",
              why: "Otherwise traders would be marking their own homework.",
            },
          ],
          so: "If one person could deal, book it and pay for it, they could steal a fortune and nobody would know. People have. It’s called [[segregation|segregation of duties]].",
        },
      ],
      learned: [
        "A record is only as good as the second one it’s checked against.",
        "The wrong direction counts double.",
        "Settle an argument with the recording, and not with who’s surest.",
      ],
    },
    {
      id: "o3",
      date: "Wednesday 9 December",
      title: "Pay day",
      weather: "dusk",
      aim: "Where the money goes, and who’d like it to go somewhere else.",
      tasks: [
        {
          id: "o3-net",
          kind: "sum",
          title: "Both ways at once",
          from: "priya",
          body: [
            `November’s bills. Kingsley owes Airdrie-Owe-Nians **£${OWED}m** for power it bought. They owe us **£${OWING}m** for gas. We’ve a [[netting]] agreement. How much do we actually pay, in £ millions?`,
          ],
          answer: OWED - OWING,
          unit: "£m",
          dp: 1,
          hint: "One payment, for the difference.",
          help: [],
          steps: [`£${OWED}m − £${OWING}m = £${(OWED - OWING).toFixed(1)}m`],
          so: "It saves a bank transfer, but that isn’t why we do it. If Airdrie-Owe-Nians went bust tomorrow, we’d owe their receivers one small sum. Without netting we’d pay all of ours and queue for theirs.",
        },
        {
          id: "o3-bank",
          kind: "choice",
          title: "New bank details",
          from: "priya",
          body: [
            "“It’s due today. This came in at two: **‘Please note Airdrie-Owe-Nians have changed bank. Kindly use the account below for all payments from today. Regards, Accounts.’** It’s on their letterhead. Shall I pay it?”",
          ],
          options: [
            {
              text: "“Ring Airdrie-Owe-Nians first, on the number we already have. Don’t use the one on the letter.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "Airdrie-Owe-Nians had never heard of it. Someone had been reading their email. It’s the oldest trick there is, and one phone call beats it.",
              flag: "checked-bank",
            },
            {
              text: "“It’s due today and it’s on their paper. Pay it, and send a note to Accounts to confirm that we’ve updated it.”",
              marks: { judgement: 0, people: 0 },
              reply:
                "The money was in three countries by four o’clock. Accounts replied straight away to say thank you. It wasn’t Accounts.",
              flag: "paid-fraud",
            },
            {
              text: "“Reply to the email and ask them to confirm the account number in writing before we send it.”",
              marks: { judgement: 0, people: 1 },
              reply: "They did confirm it, very politely. You were writing to the fraudster.",
              flag: "paid-fraud",
            },
          ],
        },
        {
          id: "o3-late",
          kind: "choice",
          title: "Third time this quarter",
          from: "priya",
          body: [
            "“One more thing. Airdrie-Owe-Nians were three days late with their collateral again. They always pay up in the end, and they always apologise. It’s probably just a small team. Do we need to do anything?”",
          ],
          options: [
            {
              text: "“Tell Credit today. Three times is a pattern, and firms that are short of cash are always very sorry.”",
              marks: { judgement: 2, people: 1 },
              reply:
                "Credit already had a question mark by their name. This turned it into a phone call. You may never know if it mattered.",
              flag: "halden-told",
            },
            {
              text: "“They’ve always paid, so there’s no loss to report. Let’s keep a note of it and see how January goes.”",
              marks: { judgement: 0, people: 1 },
              reply:
                "That note’s only any use to the person who reads it, and that’s you. The people who decide how much to lend Airdrie-Owe-Nians don’t know.",
              flag: "halden-quiet",
            },
            {
              text: "“Tell the desk to stop trading with them altogether until they can show that they pay on time.”",
              marks: { judgement: 1, people: 0 },
              reply:
                "Your instinct’s good, and it isn’t yours to decide. If that gets round the market, you might finish them off. Tell Credit.",
              flag: "halden-quiet",
            },
          ],
        },
        {
          id: "o3-order",
          kind: "sort",
          title: "Now, or in the morning?",
          from: "priya",
          body: ["It’s ten to five. What has to be done before you go home?"],
          buckets: ["Tonight", "It can wait"],
          items: [
            {
              id: "big",
              text: "A 100 MW deal that’s in our system and that Dunfirmline says never happened",
              answer: "Tonight",
              why: "One of us has a hole in the position, and the market opens before we do.",
            },
            {
              id: "typo",
              text: "“Dunfermline” for Dunfirmline, on a confirmation where everything else is right",
              answer: "It can wait",
              why: "A spelling mistake never cost anyone a winter.",
            },
            {
              id: "margin",
              text: "The exchange wants £2m by nine tomorrow",
              answer: "Tonight",
              why: "Miss a [[variationmargin|margin]] payment and they can close your positions for you.",
            },
            {
              id: "report",
              text: "Last month’s count of breaks, for a meeting on Friday",
              answer: "It can wait",
              why: "It’ll be just as interesting on Thursday.",
            },
          ],
          so: "Ask what happens if it’s still wrong when the market opens. If the answer’s nothing, go home.",
        },
      ],
      learned: [
        "Netting turns two debts into one small one, which matters most when someone fails.",
        "New bank details mean a phone call, to a number you already had.",
        "If a customer’s always late and always sorry, tell someone.",
      ],
    },
  ],
  verdicts: [
    "“I’d trust you with the payment run. That’s the nicest thing I say to anyone.”",
    "“Good. Slow down a little and you’ll catch the rest.”",
    "“Let’s get you a bigger screen, and another go at the confirmations.”",
  ],
};
