export interface GroundingSource {
  title: string;
  uri: string;
}

export interface WealthMarketResponse {
  query: string;
  mode: "person_wealth" | "market_price";
  title: string;
  headlineMetric: string;
  secondaryMetric?: string;
  reportMarkdown: string;
  voiceSummary: string;
  sources: GroundingSource[];
  grounded: boolean;
}

export function detectIntelMode(query: string): "person_wealth" | "market_price" {
  const q = query.toLowerCase();
  if (
    /\b(wealth|net worth|networth|ameer|rich|billionaire|assets|property|salary|income|paisa|daulat|holdings|ambani|musk|adani|gates|bezos|zuckerberg|tata|kohli|khan|ronaldo|messi|trump|modiji)\b/i.test(
      q
    )
  ) {
    return "person_wealth";
  }
  return "market_price";
}

interface KnownPersonProfile {
  keywords: string[];
  name: string;
  netWorth: string;
  inrEstimate: string;
  assets: string[];
  businesses: string;
  incomeRate: string;
  summary: string;
}

const KNOWN_PEOPLE: KnownPersonProfile[] = [
  {
    keywords: ["elon musk", "musk"],
    name: "Elon Musk",
    netWorth: "~$250B – $320B USD (Market-linked)",
    inrEstimate: "~₹21 Lakh Crore – ₹27 Lakh Crore",
    assets: [
      "Tesla (~13% equity + performance options)",
      "SpaceX (~42% controlling stake & Starlink valuation)",
      "xAI (Artificial Intelligence & Colossus compute cluster)",
      "X Corp, Neuralink & The Boring Company",
    ],
    businesses: "Tesla, SpaceX, Starlink, xAI, X, Neuralink, Boring Co.",
    incomeRate: "Portfolio fluctuates by billions weekly based on Tesla & SpaceX valuations",
    summary:
      "Elon Musk duniya ke sabse ameer insaanon me top par hain. Unki total wealth lagbhag 250 se 320 billion dollars yaani karib 21 se 27 lakh crore rupaye ke aaspaas hai, jo Tesla, SpaceX, Starlink aur xAI ke shares se aati hai.",
  },
  {
    keywords: ["mukesh ambani", "ambani"],
    name: "Mukesh Ambani",
    netWorth: "~$100B – $115B USD",
    inrEstimate: "~₹8.4 Lakh Crore – ₹9.6 Lakh Crore",
    assets: [
      "Reliance Industries Limited (~50% promoter family holding)",
      "Jio Platforms & Reliance Retail ventures",
      "Antilia Residence, Mumbai (~₹15,000 Crore estimated property value)",
      "Private Boeing & Airbus jets + global hospitality stakes (Mandarin Oriental NY)",
    ],
    businesses: "Reliance Industries, Jio Telecom, Reliance Retail, Green Energy",
    incomeRate: "Dividend, refining, telecom & retail cashflow empire",
    summary:
      "Mukesh Ambani Asia ke sabse ameer vyakti hain. Unki estimated net worth lagbhag 100 se 115 billion dollars yaani 8.5 se 9.5 lakh crore rupaye hai, jisme Reliance, Jio aur Retail ka bada hissa aur Mumbai ka Antilia shamil hai.",
  },
  {
    keywords: ["gautam adani", "adani"],
    name: "Gautam Adani",
    netWorth: "~$70B – $85B USD",
    inrEstimate: "~₹5.8 Lakh Crore – ₹7.1 Lakh Crore",
    assets: [
      "Adani Enterprises, Adani Ports & SEZ, Adani Green Energy",
      "Adani Power, Transmission & Airports Network (Mumbai & major airports)",
      "Ambuja Cements & ACC Holdings",
    ],
    businesses: "Ports, Energy, Airports, Infrastructure, Cement & Media",
    incomeRate: "Infrastructure & green-energy conglomerate cashflows",
    summary:
      "Gautam Adani ki net worth lagbhag 70 se 85 billion dollars yaani 6 se 7 lakh crore rupaye ke beech rehti hai, jo Adani Ports, Green Energy, Airports aur Cement business se judi hai.",
  },
  {
    keywords: ["jeff bezos", "bezos"],
    name: "Jeff Bezos",
    netWorth: "~$200B – $225B USD",
    inrEstimate: "~₹16.8 Lakh Crore – ₹19 Lakh Crore",
    assets: [
      "Amazon (~9% equity stake)",
      "Blue Origin aerospace company",
      "The Washington Post & Koru $500M superyacht",
      "Luxury estates in Miami, Beverly Hills & Medina",
    ],
    businesses: "Amazon, Blue Origin, Bezos Expeditions",
    incomeRate: "Amazon equity & venture investment portfolio",
    summary:
      "Jeff Bezos ki total wealth lagbhag 200 se 225 billion dollars yaani 17 se 19 lakh crore rupaye hai, jo Amazon ke shares, Blue Origin aur luxury real estate me lagi hai.",
  },
  {
    keywords: ["mark zuckerberg", "zuckerberg"],
    name: "Mark Zuckerberg",
    netWorth: "~$180B – $210B USD",
    inrEstimate: "~₹15 Lakh Crore – ₹17.6 Lakh Crore",
    assets: [
      "Meta Platforms (~13% ownership: Facebook, Instagram, WhatsApp)",
      "Hawaii Kauai Ranch & Palo Alto / Lake Tahoe properties",
      "Luxury yacht & AI compute infrastructure",
    ],
    businesses: "Meta Platforms (Instagram, WhatsApp, Facebook, Reality Labs)",
    incomeRate: "Meta ad revenue & equity appreciation",
    summary:
      "Mark Zuckerberg ki wealth lagbhag 180 se 210 billion dollars yaani karib 15 se 17 lakh crore rupaye hai, jo Meta ke Instagram, WhatsApp aur Facebook shares par adharit hai.",
  },
  {
    keywords: ["shah rukh khan", "shahrukh", "srk"],
    name: "Shah Rukh Khan",
    netWorth: "~$770M – $870M USD",
    inrEstimate: "~₹6,400 Crore – ₹7,300 Crore",
    assets: [
      "Red Chillies Entertainment & VFX Studio",
      "Kolkata Knight Riders (IPL Franchise ~55% stake)",
      "Mannat Heritage Villa, Mumbai (~₹200+ Crore)",
      "London, Dubai (Palm Jumeirah) & Alibaug properties + luxury car fleet",
    ],
    businesses: "Film Production, IPL Cricket Team, Brand Endorsements",
    incomeRate: "~₹250–₹350 Crore/year via films, profits & endorsements",
    summary:
      "Shah Rukh Khan duniya ke sabse ameer actors me se ek hain. Unki total wealth lagbhag 6,400 se 7,300 crore rupaye hai, jisme Red Chillies, KKR IPL team aur Mumbai ka Mannat shamil hai.",
  },
  {
    keywords: ["virat kohli", "kohli"],
    name: "Virat Kohli",
    netWorth: "~$125M USD",
    inrEstimate: "~₹1,050 Crore+",
    assets: [
      "WROGN, One8 brand ecosystem & Chisel fitness",
      "Blue Tribe & Digit Insurance startup investments",
      "Gurugram, Mumbai & Alibaug luxury residences",
    ],
    businesses: "Cricket, Brand Endorsements, One8 & Startup Equity",
    incomeRate: "BCCI A+, IPL RCB & ~₹7–10 Crore per brand endorsement",
    summary:
      "Virat Kohli ki complete wealth lagbhag 1,050 crore rupaye se zyada hai, jo Cricket, One8 brand, endorsements aur Alibaug/Mumbai properties se bani hai.",
  },
  {
    keywords: ["cristiano ronaldo", "ronaldo", "cr7"],
    name: "Cristiano Ronaldo",
    netWorth: "~$650M – $800M+ USD",
    inrEstimate: "~₹5,400 Crore – ₹6,700 Crore+",
    assets: [
      "CR7 Pestana Hotels, Fashion & Fragrance Empire",
      "Al-Nassr record football contract + lifetime Nike deal",
      "Private Gulfstream jet & Bugatti/Ferrari car collection",
    ],
    businesses: "Football, CR7 Hotels, Nike Lifetime Partnership",
    incomeRate: "~$200M+ per year salary & endorsements",
    summary:
      "Cristiano Ronaldo ki wealth lagbhag 650 se 800 million dollars yaani 5,500 se 6,700 crore rupaye ke aaspaas hai, jisme football contracts, CR7 hotels aur lifetime Nike deal shamil hai.",
  },
];

interface KnownMarketItem {
  keywords: string[];
  name: string;
  retailPrice: string;
  wholesaleOrBase: string;
  resalePrice: string;
  globalPrice: string;
  trend: string;
  summary: string;
}

const KNOWN_ITEMS: KnownMarketItem[] = [
  {
    keywords: ["gold", "sona", "24k", "22k"],
    name: "Gold (24K / 22K Bullion)",
    retailPrice: "24K: ₹76,000 – ₹82,000 / 10g | 22K: ₹70,000 – ₹75,500 / 10g",
    wholesaleOrBase: "Bullion Spot / MCX Benchmark (excluding 3% GST & making charges)",
    resalePrice: "98% – 100% of current 24K melt rate (with hallmark)",
    globalPrice: "~$2,550 – $2,780 USD per Troy Ounce (31.1g)",
    trend: "Long-term inflation hedge & strong central-bank accumulation",
    summary:
      "Gold ki market price lagbhag 76,000 se 82,000 rupaye per 10 gram (24K) aur 22K karib 70,000 se 75,500 rupaye chal rahi hai, plus making charges aur GST.",
  },
  {
    keywords: ["silver", "chandi"],
    name: "Silver (999 Fine)",
    retailPrice: "₹90,000 – ₹99,000 / 1 kg (~₹90–₹99 / gram)",
    wholesaleOrBase: "Commodity Spot per kg bar (lower making premium on bars)",
    resalePrice: "94% – 98% of daily spot bullion rate",
    globalPrice: "~$30 – $34 USD per Troy Ounce",
    trend: "Rising industrial solar & EV electronics demand",
    summary:
      "Chandi yaani Silver ki market price lagbhag 90,000 se 99,000 rupaye per kilo ke aaspaas rehti hai.",
  },
  {
    keywords: ["iphone 16", "iphone 15", "iphone"],
    name: "Apple iPhone (15 / 16 Pro Max Series)",
    retailPrice: "iPhone 16: ₹79,900 | 16 Pro: ₹1,19,900 | 16 Pro Max: ₹1,44,900",
    wholesaleOrBase: "Distributor / Bank Cashback Effective: ₹5,000 – ₹10,000 off",
    resalePrice: "1-year Used Resale: ~68% – 76% of retail value",
    globalPrice: "$799 – $1,199 USD (US MSRP before tax)",
    trend: "High resale retention compared to Android flagships",
    summary:
      "Apple iPhone ki India market price iPhone 16 ke liye lagbhag 79,900 rupaye aur iPhone 16 Pro Max ke liye 1,44,900 rupaye hai, jisme bank offers par 5 se 10 hazaar ki chhoot mil jaati hai.",
  },
  {
    keywords: ["macbook", "laptop"],
    name: "Apple MacBook Air / Pro (M3 / M4)",
    retailPrice: "MacBook Air: ₹99,900 – ₹1,14,900 | MacBook Pro: ₹1,69,900+",
    wholesaleOrBase: "Education / Corporate Bulk: ~8% – 12% discount",
    resalePrice: "Used 1–2 Years: ₹65,000 – ₹1,10,000 depending on RAM/SSD",
    globalPrice: "$999 – $1,599+ USD",
    trend: "Strong multi-year productivity asset value",
    summary:
      "MacBook Air lagbhag 99,900 se 1,14,900 rupaye aur MacBook Pro 1,69,900 rupaye se shuru hota hai.",
  },
  {
    keywords: ["bitcoin", "btc", "crypto"],
    name: "Bitcoin (BTC)",
    retailPrice: "₹65 Lakh – ₹82 Lakh+ per 1 BTC (exchange spread applies)",
    wholesaleOrBase: "Global Spot Liquidity Exchange Rate",
    resalePrice: "Instant 24/7 global liquidity minus 0.1%–1% exchange fee",
    globalPrice: "$75,000 – $98,000+ USD (Live volatile crypto market)",
    trend: "High volatility digital asset — check live exchange ticker before trade",
    summary:
      "Ek Bitcoin ki price market volatility ke hisaab se lagbhag 75,000 se 95,000 dollars yaani 65 se 80 lakh rupaye ke aaspaas ghoomti rehti hai.",
  },
  {
    keywords: ["fortuner", "toyota", "suv", "car"],
    name: "Toyota Fortuner / SUV Segment",
    retailPrice: "Ex-Showroom: ₹33.4 Lakh – ₹51.4 Lakh | On-Road: ₹40 Lakh – ₹60 Lakh",
    wholesaleOrBase: "Fleet / CSD / Corporate Lease pricing varies by state tax",
    resalePrice: "3-Year Used Market: ₹28 Lakh – ₹40 Lakh (highest SUV resale)",
    globalPrice: "$42,000 – $62,000 USD regional equivalent",
    trend: "Top resale retention in Indian SUV market",
    summary:
      "Toyota Fortuner ki Ex-Showroom market price lagbhag 33.4 lakh se 51.4 lakh aur on-road 40 se 60 lakh rupaye hai, aur iski resale value sabse strong maani jaati hai.",
  },
];

export function buildOfflineWealthMarketReport(
  query: string,
  requestedMode: "person_wealth" | "market_price" | "auto" = "auto"
): WealthMarketResponse {
  const mode = requestedMode === "auto" ? detectIntelMode(query) : requestedMode;
  const qLower = query.toLowerCase();

  if (mode === "person_wealth") {
    const matched = KNOWN_PEOPLE.find((p) => p.keywords.some((k) => qLower.includes(k)));
    if (matched) {
      return {
        query,
        mode: "person_wealth",
        title: `${matched.name} — Complete Wealth Dossier`,
        headlineMetric: matched.netWorth,
        secondaryMetric: matched.inrEstimate,
        reportMarkdown: `### Executive Net Worth & Assets Breakdown
- **Net Worth (Global):** ${matched.netWorth}
- **INR Equivalent:** ${matched.inrEstimate}
- **Core Businesses:** ${matched.businesses}
- **Income & Cashflow Profile:** ${matched.incomeRate}

### Major Wealth & Asset Pillars
${matched.assets.map((a) => `- ${a}`).join("\n")}

> *Note: Figures represent reference intelligence estimates; live stock fluctuations update via connected Google Search Grounding.*`,
        voiceSummary: matched.summary,
        sources: [],
        grounded: false,
      };
    }

    const cleanTarget = query
      .replace(/maya|ki|ka|complete|wealth|net worth|batao|bataye|kitni|hai|person/gi, "")
      .trim() || "Target Individual";

    return {
      query,
      mode: "person_wealth",
      title: `${cleanTarget} — Privacy & Wealth Verification`,
      headlineMetric: "Private / Live Search Needed",
      secondaryMetric: "Zero Fake Fabrication Policy",
      reportMarkdown: `### Intelligence Verification Notice
- **Target:** ${cleanTarget}
- **Status:** Agar yeh koi **Public Figure / Billionaire / Listed Promoter** hain, to live **Google Search Grounding** (Gemini API key via Settings > Secrets) real-time verified net worth nikal kar layega.
- **Private Individuals:** Kisi bhi aam private insaan ke bank balance, tax records ya personal property ki jankari public nahi hoti aur na hi main jhootha data dikhaungi.

### Personal Wealth Estimator Formula
Agar aap apni ya apne business ki complete wealth calculate karna chahte hain, mujhe ye details batayein:
- **Cash & Bank + Investments (Stocks / Gold / FD)**
- **Real Estate / Land / Shop Market Value**
- **Vehicles & Business Inventory minus Total Loans/EMI**`,
      voiceSummary: `${cleanTarget} ki private wealth bina live public record ke guess nahi ki ja sakti. Agar wo ek public figure hain to live search key se unki poori verified net worth nikal aayegi, ya aap mujhe assets bata kar complete wealth calculate karwa sakte hain.`,
      sources: [],
      grounded: false,
    };
  }

  // Market Price Mode
  const matchedItem = KNOWN_ITEMS.find((item) => item.keywords.some((k) => qLower.includes(k)));
  if (matchedItem) {
    return {
      query,
      mode: "market_price",
      title: `${matchedItem.name} — Full Market Price Sheet`,
      headlineMetric: matchedItem.retailPrice,
      secondaryMetric: matchedItem.globalPrice,
      reportMarkdown: `### Complete Market Pricing Intelligence
- **Current Retail / Consumer Price:** ${matchedItem.retailPrice}
- **Wholesale / Base / Cashback Level:** ${matchedItem.wholesaleOrBase}
- **Second-Hand / Resale Value:** ${matchedItem.resalePrice}
- **Global USD Benchmark:** ${matchedItem.globalPrice}
- **Market Trend:** ${matchedItem.trend}`,
      voiceSummary: matchedItem.summary,
      sources: [],
      grounded: false,
    };
  }

  const cleanItem = query
    .replace(/maya|ki|ka|poori|market|price|rate|batao|bataye|kitne|ka|hai|cheez/gi, "")
    .trim() || "Requested Item";

  return {
    query,
    mode: "market_price",
    title: `${cleanItem} — Market Intelligence Ready`,
    headlineMetric: "Check Live Search / Camera Scan",
    secondaryMetric: "Retail • Wholesale • Resale",
    reportMarkdown: `### Live Market Price Intelligence Needed for "${cleanItem}"
- Is exact item/model ke aaj ke **Live Retail, Wholesale aur Used Resale Rates** dekhne ke liye live **Google Search Grounding** (via \`GEMINI_API_KEY\` in Settings > Secrets) ya **Camera Price Scanner** use karein.
- Aap exact brand/model (jaise *"iPhone 16 Pro Max"*, *"24K Gold"*, *"Toyota Fortuner"*, *"Bitcoin"*) ya item ki photo scan karke turant valuation dekh sakte hain.`,
    voiceSummary: `${cleanItem} ka exact live rate dekhne ke liye kripya model name ya camera scan use karein, ya main live search ke zariye aaj ka market price check kar sakti hoon.`,
    sources: [],
    grounded: false,
  };
}
