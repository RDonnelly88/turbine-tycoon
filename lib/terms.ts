/** The glossary. Text anywhere in the game links here with [[id]] or [[id|the words to show]]. */
export const CATEGORIES = {
  market: "Markets and products",
  trading: "Trading",
  hedging: "Hedging",
  risk: "Measuring risk",
  control: "Control and governance",
  finance: "Accounts and cash",
  plant: "Plant and the grid",
} as const;
export type Category = keyof typeof CATEGORIES;

export type Term = {
  id: string;
  name: string;
  cat: Category;
  /** What it means */
  is: string;
  /** Why it matters */
  why: string;
};

const t = (id: string, name: string, cat: Category, is: string, why: string): Term => ({ id, name, cat, is, why });

export const TERMS: Term[] = [
  // Markets and products
  t("meritorder", "Merit order", "market", "All the plants lined up from cheapest to dearest. The grid uses them in that order until there’s enough.", "It’s why wind pushes prices down and a cold, still evening sends them up."),
  t("marginal", "Marginal plant", "market", "The last one needed to meet demand. What it costs to run sets the price for all the others.", "In Britain it’s usually burning gas, so power follows gas."),
  t("negativeprice", "Negative price", "market", "When there’s so much power about that producers pay someone to take it.", "It happens on windy nights. Anything that can stop, should."),
  t("lng", "LNG", "market", "Gas chilled until it’s liquid and moved by ship, so it can go to whoever pays most.", "Cold weather in Asia can put up a British power price."),
  t("interconnector", "Interconnector", "market", "A cable under the sea that lets two countries trade power.", "Trouble with France’s reactors turns up in Britain’s prices within the hour."),
  t("nbp", "NBP", "market", "The National Balancing Point: the virtual hub where British gas is traded, in pence a therm.", "Gas plants usually set the GB power price, so most of a power utility’s price risk starts here."),
  t("ttf", "TTF", "market", "The Dutch gas hub, priced in €/MWh. Europe’s main gas benchmark, and far more heavily traded than NBP.", "Desks hedge British gas with TTF when NBP is too thin. That leaves the gap between the two, plus the euro."),
  t("therm", "Therm", "market", "The unit British gas trades in. There are about 34.12 to a MWh, or 0.0293071 MWh in each.", "Mixing up therms and MWh puts a number out by 34 times. It’s a classic reconciliation break."),
  t("baseload", "Baseload", "market", "The same volume in every hour of the delivery period, day and night.", "The standard power product. Wind isn’t flat, so a baseload hedge never fits it exactly."),
  t("peakload", "Peakload", "market", "Power for 07:00 to 19:00 on weekdays only.", "Dearer than baseload, and thinly traded far ahead. Desks often hedge peaks with baseload and carry the difference."),
  t("dayahead", "Day-ahead", "market", "Power or gas for delivery tomorrow. For power, mostly sold in hourly auctions.", "Most hedges are measured against it, so it decides what each hedge turned out to be worth."),
  t("intraday", "Intraday", "market", "Trading for delivery later the same day, up to an hour before each half hour for power.", "Where wind forecast errors are put right, often at poor prices, because everyone’s forecast changed at once."),
  t("season", "Season", "market", "A six-month contract. Summer runs April to September, winter October to March.", "How power and gas trade more than a few months out. Win-27 starts in October 2027."),
  t("curve", "Forward curve", "market", "Today’s prices for delivery at each date in the future.", "Every valuation depends on it. The second line checks it against independent prices."),
  t("spot", "Spot price", "market", "The price for delivery now or tomorrow, as opposed to a forward price.", "The unhedged part of the book earns it."),
  t("uka", "UKA", "market", "A UK Allowance: the right to emit one tonne of CO2 under the UK Emissions Trading Scheme.", "A gas plant needs roughly one for every 2.7 MWh it generates."),
  t("cps", "Carbon Price Support", "market", "A UK tax on fossil fuel used for power, set at £18 a tonne of CO2 on top of the allowance. The government has said it ends in April 2028.", "It’s in the power price but can’t be traded, so its removal changes the value of long-dated hedges."),
  t("spark", "Spark spread", "market", "The power price less the cost of the gas to make it.", "The gross margin of a gas plant, before carbon."),
  t("cleanspark", "Clean spark spread", "market", "The power price less the cost of both the gas and the carbon needed to make it.", "A gas plant runs when it’s positive. The usual GB quote assumes a plant that’s 49.13% efficient."),
  t("contango", "Contango", "market", "When later delivery costs more than near delivery. The opposite is backwardation.", "It’s what makes gas storage pay: buy cheap now, sell dear later."),
  t("backwardation", "Backwardation", "market", "When near delivery costs more than later delivery.", "Common when supply is tight now but expected to ease."),
  t("cfd", "Contract for Difference", "market", "A government-backed contract that tops a generator up to a fixed strike price, or takes back what’s over it.", "Output under a CfD has little price risk. Hedge it as if it were exposed and you create risk."),
  t("capacitymarket", "Capacity Market", "market", "Pays plants for being available when the system is short, whether or not they run.", "Steady income for gas plants, with penalties for failing to turn up."),
  t("pricecap", "Price cap", "market", "The most a supplier can charge a home for each unit of energy, and for each day’s supply, on a standard tariff. Ofgem resets it every three months.", "It limits the rate and not the bill, so using more still costs more. It follows wholesale prices up and down, a few months behind."),
  t("standingcharge", "Standing charge", "market", "What a home pays each day to be connected, before it’s used anything.", "It pays for wires and pipes whether you use them or not, so it falls hardest on people who use the least."),
  t("policycosts", "Policy costs", "market", "Money for green and social schemes that’s collected through energy bills.", "They were cut by more than half in April 2026, partly by having the Treasury pay some of them instead."),
  t("zonalpricing", "Zonal pricing", "market", "Splitting a country into areas, each with a wholesale price of its own.", "Power would be cheap where there’s too much of it. The UK Government looked at it for three years, and in July 2025 it kept one price for all of Britain."),

  // Trading
  t("long", "Long", "trading", "You gain when the price goes up. You own it, make it or have bought it, and you haven’t sold it yet.", "It’s how a wind farm starts out, without doing a thing. Every MWh it hasn’t sold is worth more if the price climbs."),
  t("short", "Short", "trading", "You gain when the price goes down. You’ve sold or promised something you don’t have yet, so you still have to buy it.", "A supplier that’s promised homes a fixed price is in this position until it buys their power. If the price jumps first, it pays."),
  t("flat", "Flat", "trading", "The price can do what it likes and you neither gain nor lose. What you have and what you’ve promised cancel out.", "Traders with no strong view go home like this. It’s the one position that lets you sleep."),
  t("position", "Position", "trading", "The net of everything bought and sold for one product and period.", "It’s [[long]], [[short]] or [[flat]]. The first number in any risk report, and the first to reconcile."),
  t("broker", "Broker", "trading", "Someone who finds a buyer for a seller, and is paid a small fee by each. They never own what’s traded.", "Their recap of the deal is a good second source when two traders disagree."),
  t("hitlift", "Hit and lift", "trading", "What a trader does to deal at someone else’s price: the first sells to a buyer, the second buys from a seller.", "Mix them up on a ticket and the position is wrong by twice the size of the deal."),
  t("dealticket", "Deal ticket", "trading", "The record of one trade: which way, how much, what, when for, the price and who with.", "Everything after it is built on it, from the profit to the payment."),
  t("bidoffer", "Bid and offer", "trading", "The bid is what buyers will pay, the offer is what sellers want. You sell at the bid and buy at the offer.", "The gap is the cost of trading. It widens when the market is nervous, just when you most want to trade."),
  t("liquidity", "Liquidity", "trading", "How much can be traded without moving the price.", "It limits how fast you can hedge. GB power is thin more than two years out."),
  t("otc", "OTC", "trading", "Over the counter: a deal made directly between two firms, usually through a broker, rather than on an exchange.", "It carries the risk that the other firm fails, and has to be confirmed in writing."),
  t("exchange", "Exchange-traded", "trading", "A standard contract traded on a venue such as ICE or EEX, with a clearing house between buyer and seller.", "Very little counterparty risk, but margin has to be paid in cash every day."),
  t("prop", "Proprietary trading", "trading", "Trading to profit from price moves, not to hedge something the firm owns.", "Kept inside tight VaR limits, and kept apart from hedging so losses can’t be relabelled."),
  t("etrm", "ETRM", "trading", "The Energy Trading and Risk Management system: where every deal is recorded, valued and settled.", "The main source for your reports. You check it against confirmations and don’t take it on trust."),
  t("confirmation", "Confirmation", "trading", "The document both sides exchange to agree a deal’s terms after it’s done.", "Independent evidence of a trade. Where it disagrees with the system, something is wrong."),
  t("stoploss", "Stop-loss", "trading", "A set loss at which a position must be cut or reviewed.", "VaR limits what might be lost tomorrow. A stop-loss limits what already has been."),
  t("shape", "Shape", "trading", "How a volume varies by hour, compared with a flat baseload.", "Hedging a shaped output with flat contracts leaves risk hour by hour."),
  t("swing", "Optionality", "trading", "The value of having a choice, such as whether to run a plant or withdraw gas.", "A gas plant is a string of options on the spark spread. It’s worth something even when the spread is negative today."),

  // Hedging
  t("hedge", "Hedge", "hedging", "A trade that reduces a risk you already have.", "Judge it together with what it hedges. A hedge that loses money while the asset gains has worked."),
  t("hedgeratio", "Hedge ratio", "hedging", "How much of the expected volume has been hedged.", "The headline number in most utility hedging reports. It moves when the forecast moves, even with no trades."),
  t("glidepath", "Glide path", "hedging", "The plan for how the hedge ratio builds up as delivery gets closer.", "It spreads sales across time so that no one day’s price matters much."),
  t("winnerscurse", "Winner’s curse", "trading", "Coming first in an auction because you guessed the highest, and so paying more than the thing’s worth.", "It happens with hills, oil fields and houses. Work out what it’s worth to you before you look at who else wants it."),
  t("overhedged", "Over-hedged", "hedging", "Having sold more than you’ll produce. The excess is a short position.", "Likeliest when the wind drops, which is also when prices jump. That’s why wind is hedged below 100%."),
  t("proxy", "Proxy hedge", "hedging", "Hedging one thing with another that usually moves with it, such as selling gas and carbon to stand in for power.", "Used where power is too thin. It leaves the spark spread unhedged."),
  t("basis", "Basis risk", "hedging", "The risk that a hedge and the thing it hedges stop moving together.", "What’s left after a proxy hedge. Small most days, large on the days that matter."),
  t("volumerisk", "Volume risk", "hedging", "The risk of producing or using more or less than expected.", "The defining risk for wind. You can fix the price ahead, but not the weather."),
  t("cannibal", "Price cannibalisation", "hedging", "When it’s windy everywhere, power is cheap, so wind farms earn less than the average price.", "Any model that multiplies average price by average volume overstates wind revenue."),
  t("capture", "Capture price", "hedging", "The average price a generator really earns, weighted by when it generates.", "For wind it sits below baseload. The gap is the capture discount."),
  t("naturalhedge", "Natural hedge", "hedging", "Two parts of a business whose risks offset, such as generation and supply.", "It only counts at group level, which is one reason group risk looks across the divisions."),
  t("ppa", "PPA", "hedging", "A Power Purchase Agreement: a long contract to buy a generator’s output.", "It fixes price for years, often for whatever volume is produced, and is hard to value because no market goes out that far."),

  // Measuring risk
  t("mtm", "Mark-to-market", "risk", "Valuing a position at today’s market price rather than the price it was struck at.", "Volume times the difference between the two. It moves daily and turns into cash only at delivery, or through margin."),
  t("var", "Value at Risk", "risk", "The loss a position shouldn’t exceed over a set time, at a set confidence. A one-day 95% VaR is beaten on about one day in twenty.", "The usual limit on trading. It says how often to expect a bad day, not how bad that day will be."),
  t("par", "Profit at Risk", "risk", "How far profit could fall short of plan if a position is held to delivery, at a set confidence.", "Suits plants and long hedges that can’t be sold in a day. It can include volume as well as price."),
  t("es", "Expected shortfall", "risk", "The average loss on the days that are worse than VaR.", "It answers what VaR leaves out: how bad is bad?"),
  t("volatility", "Volatility", "risk", "How much a price moves about, usually as a percentage per day or per year.", "Double it and VaR doubles, with no new trades."),
  t("correlation", "Correlation", "risk", "How closely two prices move together, from −1 to 1.", "Offsets between power and gas in VaR depend on it, and it can break down in a crisis."),
  t("sqrtt", "Square root of time", "risk", "Scaling one-day risk to n days by multiplying by √n.", "A ten-day VaR is about 3.2 times the one-day figure, not ten times. It assumes days are independent."),
  t("delta", "Delta", "risk", "How much a position’s value changes for a £1 move in price. For a simple forward it’s the volume.", "Delta times the price move should explain most of a day’s P&L."),
  t("pnlexplain", "P&L explain", "risk", "Splitting the day’s profit or loss into its causes: price moves, new deals, and whatever’s left over.", "A large unexplained figure means the position, the prices or the model is wrong."),
  t("stress", "Stress test", "risk", "What the book would lose in a named severe event, such as a repeat of 2022.", "Covers what VaR can’t: moves that aren’t in the recent data."),
  t("backtest", "Backtesting", "risk", "Counting how often real losses beat VaR and comparing that with how often they should.", "Over 250 days a 95% VaR should be beaten about 12 times. Far more means the model understates risk."),
  t("montecarlo", "Monte Carlo", "risk", "Simulating thousands of possible futures to see the spread of outcomes.", "How PaR is usually worked out when price and volume both vary."),
  t("lookback", "Lookback window", "risk", "How much price history a VaR model learns from.", "Shorten it to drop a crisis and VaR falls overnight. The risk hasn’t changed."),

  // Control and governance
  t("threelines", "Three lines", "control", "First line takes and manages risk, second line sets the framework and checks independently, third line (internal audit) checks them both.", "In this game you’re the second line. You don’t trade and don’t report to anyone who does."),
  t("frontoffice", "Front office", "control", "The traders and the people who work directly with them.", "First line. They own their positions, and their risk."),
  t("middleoffice", "Middle office", "control", "The team that checks deals, prices and P&L close to the trading desk.", "Your closest working relationship, and the source of much of your data."),
  t("backoffice", "Back office", "control", "The team that confirms, invoices and settles deals.", "The confirmations you reconcile against come from here."),
  t("reconciliation", "Reconciliation", "control", "Comparing two independent sources that ought to agree, and explaining each difference.", "Most checks rest on it. A copy of the same source proves nothing."),
  t("break", "Break", "control", "A difference found by a reconciliation.", "Log it, size it, find the cause, get the owner to fix it, and check it’s gone."),
  t("materiality", "Materiality", "control", "How big an error has to be before it changes a decision.", "It decides what goes to the CFO today and what goes on the log."),
  t("limit", "Limit", "control", "The most risk someone is allowed to take, approved by a committee or the board.", "Only the body that set it can raise it."),
  t("warning", "Early warning", "control", "A trigger set below a limit, often at 80%, that starts a conversation.", "It gives time to act before a breach."),
  t("activebreach", "Active breach", "control", "A limit broken by something someone did, such as a trade.", "More serious than a passive one: it raises a question of conduct as well as size."),
  t("passivebreach", "Passive breach", "control", "A limit broken because the market or the forecast moved.", "Still a breach, still reported. The next question is the plan for getting back inside."),
  t("escalation", "Escalation", "control", "Telling the right person, at the right level, in the time the policy says.", "Early and incomplete beats late and polished."),
  t("lineage", "Data lineage", "control", "The trail from a figure in a report back to the system it came from.", "If you can’t trace it, you can’t defend it. It’s the first thing an auditor asks to see."),
  t("ipv", "Independent price verification", "control", "Checking the prices used to value the book against sources the traders don’t control.", "Matters most far out on the curve, where a trader’s own view may be the only quote."),
  t("modelrisk", "Model risk", "control", "The risk of a wrong decision because a model is wrong, or is used for something it wasn’t built for.", "Changes need independent testing and approval before they’re used."),
  t("riskappetite", "Risk appetite", "control", "How much risk the board is willing to take to meet its aims.", "Every limit should trace back to it."),
  t("keycontrol", "Key control", "control", "A check that, if it failed, could let a serious error through.", "Has an owner, a frequency and evidence that it was done. No evidence means it didn’t happen."),
  t("manipulation", "Market manipulation", "control", "Doing something to push a price where it wouldn’t have gone, such as holding back a plant that could run.", "It’s a crime under REMIT, and regulators can see every trade and every plant’s output."),
  t("remit", "REMIT", "control", "The rules against insider trading and market manipulation in wholesale energy. Ofgem enforces them in GB.", "Inside information, such as a plant outage, must be published before anyone trades on it."),
  t("insideinfo", "Inside information", "control", "Precise information that isn’t public and would be likely to move prices if it were.", "An unplanned outage at a large plant is the textbook case."),
  t("segregation", "Segregation of duties", "control", "Making sure the person who does a deal can’t also confirm it, value it and pay for it.", "Most of the famous trading losses needed it to fail first."),

  // Accounts and cash
  t("counterparty", "Counterparty risk", "finance", "The risk that the other side of a deal fails before it has delivered or paid.", "What you’d lose is the cost of replacing the deal at today’s price."),
  t("initialmargin", "Initial margin", "finance", "Cash or securities lodged when a cleared position is opened, to cover a bad few days.", "It rises when volatility rises, which is usually when cash is already tight."),
  t("variationmargin", "Variation margin", "finance", "Cash paid each day to cover the change in a cleared position’s value.", "A sound hedge can still drain cash: the margin is due today, the asset’s gain comes at delivery."),
  t("liquidityrisk", "Liquidity risk", "finance", "The risk of not having cash when it’s due, even if the business is profitable.", "In 2022 margin calls pushed sound European utilities to ask their governments for credit."),
  t("netting", "Netting", "finance", "Setting what two firms owe each other side by side and paying only the difference.", "It matters most when one of them goes bust."),
  t("guarantee", "Bank guarantee", "finance", "A promise from a lender to pay if its customer doesn’t.", "Ask for one while the other side is still healthy enough to get it."),
  t("facility", "Credit facility", "finance", "Money a lender has agreed to provide whenever it’s asked for.", "It has to be big enough for a bad week of margin calls, and drawn before everyone else is asking."),
  t("solr", "Supplier of Last Resort", "finance", "The firm that Ofgem asks to take on the customers when another one fails.", "It means buying a lot of power at a bad moment. Some of the cost can be claimed back."),
  t("ifrs9", "IFRS 9", "finance", "The accounting standard that says which contracts are financial instruments and must be carried at fair value.", "Why reported profit can swing by hundreds of millions while the business is unchanged."),
  t("ownuse", "Own use", "finance", "An exemption for contracts held to deliver or receive the commodity in the normal course of business. They stay off the balance sheet until delivery.", "It’s why Finance’s derivative figure and yours differ. Both can be right."),
  t("remeasurement", "Certain re-measurements", "finance", "The line where some energy firms show fair-value moves on commodity contracts, apart from adjusted profit.", "You’ll be asked to bridge it to the risk report."),
  t("adjusted", "Adjusted profit", "finance", "Profit with fair-value swings and one-offs taken out.", "The figure investors follow for a utility, and the one that hedging is meant to protect."),
  t("credit", "Credit limit", "finance", "The most you’ll let one counterparty owe you, unsecured.", "Exposure grows as prices move your way, so a limit can be broken by good news."),

  // Plant and the grid
  t("ccgt", "CCGT", "plant", "A Combined Cycle Gas Turbine: an efficient gas power station.", "[[long|Long]] power, [[short]] gas and carbon. The one plant that usually sets the price."),
  t("loadfactor", "Load factor", "plant", "Output as a share of what the plant would make flat out.", "Turns MW into expected MWh. Offshore wind manages roughly 40% to 50%, onshore less."),
  t("pumped", "Pumped storage", "plant", "Pumps water uphill when power is cheap and runs it back down when it’s dear.", "Earns from the spread within the day, so average prices say little about its value."),
  t("startcost", "Start cost", "plant", "What it takes in fuel and wear to bring a cold plant up to speed.", "It’s why a plant will run at a small loss for a few hours when stopping would mean doing it again."),
  t("systemprice", "System price", "plant", "What the grid charges, or pays, for any difference between what a firm sold and what it made.", "It’s only known afterwards, and it’s at its worst when everyone’s [[short]]."),
  t("imbalance", "Imbalance", "plant", "The gap between what you told the system you’d deliver and what you did, settled each half hour.", "Charged at the system price, which can reach thousands of pounds a MWh in a tight hour."),
  t("neso", "NESO", "plant", "The National Energy System Operator, which keeps GB supply and demand matched.", "Runs the Balancing Mechanism, where plants are paid to turn up or down at short notice."),
  t("balancingmechanism", "Balancing Mechanism", "plant", "The grid’s own market. Plants, batteries and big users say what they’d want to make more or less at short notice, and the grid takes what it needs.", "It’s how the lights stay on when the wind or a plant does something nobody expected. What it costs ends up on bills."),
  t("constraint", "Constraint", "plant", "When the wires out of an area are full, so power made there can’t get to where it’s wanted.", "The grid has to pay someone to stop on one side and someone else to start on the other. Between Scotland and England it can happen on any windy day."),
  t("curtailment", "Curtailment", "plant", "Turning a wind or solar farm down when it could be making more.", "Usually it’s because the wires are full. More wires and more storage would put that power to use."),
  t("networkcharges", "Network charges", "plant", "What’s paid for the pylons, cables and pipes, and for the grid’s own costs in keeping supply and demand matched.", "The second biggest part of a home’s bill. It’s going up as the wires are rebuilt for wind and electric cars."),
  t("transmission", "Transmission", "plant", "Moving power long distances at high voltage, on the big pylons and the cables under the sea.", "Wind farms can be built faster than the wires to connect them, which is why the wires fill up."),
  t("frequency", "Frequency", "plant", "How many times a second the grid’s current changes direction: 50 when supply and demand match.", "It sags when there’s too little power and climbs when there’s too much. It’s the first sign that something’s tripped."),
  t("settlement", "Settlement period", "plant", "The half hour that GB power is measured and paid for in. There are 48 on a normal day.", "Clock-change days have 46 or 50, which catches out spreadsheets every year."),
  t("gasstorage", "Gas storage", "plant", "Caverns or old fields filled with gas when it’s cheap and emptied when it’s dear.", "Its hedges and its stock can be valued on different bases, so profit jumps between reporting periods."),
  t("outage", "Outage", "plant", "Time when a plant can’t run, planned or not.", "A gas plant that trips has sold power it can’t make and bought gas it can’t burn."),
];

const BY_ID = new Map(TERMS.map((x) => [x.id, x]));
export const term = (id: string) => BY_ID.get(id);
