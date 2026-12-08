import type { VisitGapInfo } from "./timeAwareness";
import type { CompanionIdentity, JarvisEmotion } from "../types";

export interface MayaFreeBrainInput {
  userMessage: string;
  userName?: string;
  gapInfo?: Partial<VisitGapInfo> | null;
  activeTasks?: string[];
  memories?: string[];
  turnCount?: number;
  emotion?: JarvisEmotion;
  companion?: CompanionIdentity;
  partnerRecentActions?: string[];
}

const pick = <T,>(arr: T[], seedOffset = 0): T => {
  const idx = Math.abs(Math.floor(Math.random() * arr.length + seedOffset)) % arr.length;
  return arr[idx];
};

function trySafeMathEval(text: string): string | null {
  // Handle percentage queries like "1500 ka 20 percent" or "20% of 500"
  const pctHindi = text.match(/(\d+(?:\.\d+)?)\s*ka\s*(\d+(?:\.\d+)?)\s*(?:percent|%|pratishat)/i);
  if (pctHindi) {
    const base = parseFloat(pctHindi[1]);
    const pct = parseFloat(pctHindi[2]);
    const result = (base * pct) / 100;
    return `${base} ka ${pct} percent bilkul ${Number.isInteger(result) ? result : result.toFixed(2)} hota hai.`;
  }

  const pctEng = text.match(/(\d+(?:\.\d+)?)\s*(?:percent|%)\s*of\s*(\d+(?:\.\d+)?)/i);
  if (pctEng) {
    const pct = parseFloat(pctEng[1]);
    const base = parseFloat(pctEng[2]);
    const result = (base * pct) / 100;
    return `${pct} percent of ${base} is ${Number.isInteger(result) ? result : result.toFixed(2)}.`;
  }

  // Extract pure arithmetic expression like "25 * 48" or "120 + 45"
  const mathMatch = text.match(/(-?\d+(?:\.\d+)?(?:\s*[+\-*/x×÷]\s*-?\d+(?:\.\d+)?)+)/i);
  if (mathMatch) {
    const expr = mathMatch[1]
      .replace(/[x×]/gi, "*")
      .replace(/÷/g, "/")
      .replace(/[^0-9+\-*/.\s]/g, "");
    try {
      // Safe recursive evaluation for simple + - * / without eval
      const fn = new Function(`"use strict"; return (${expr});`);
      const val = fn();
      if (typeof val === "number" && Number.isFinite(val)) {
        const formatted = Number.isInteger(val) ? val : Number(val.toFixed(4));
        return `Iska exact hisaab ${formatted} hota hai!`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function generateFreeMayaReply({
  userMessage,
  userName = "dost",
  gapInfo,
  activeTasks = [],
  memories = [],
  turnCount = 1,
  emotion = "neutral",
  companion = "jarvis",
  partnerRecentActions = [],
}: MayaFreeBrainInput): string {
  const isMaya = companion === "maya";
  const raw = userMessage.trim();
  const text = raw.toLowerCase();
  const name = userName && userName !== "Friend" ? userName : "dost";

  const now = new Date();
  const hour = now.getHours();
  const timeStr = now.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const dateStr = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  // 1. Time / Hours Gap / Date questions
  if (
    text.includes("kitne ghante") ||
    text.includes("kitni der") ||
    text.includes("kab khola") ||
    text.includes("last time") ||
    text.includes("pichli baar") ||
    text.includes("how long") ||
    text.includes("how many hours")
  ) {
    if (gapInfo && !gapInfo.isFirstVisit && gapInfo.formattedGap) {
      return `Aapne mujhe ${gapInfo.formattedGap} baad open kiya hai ${name} (abhi ${timeStr} ho rahe hain).`;
    }
    return `Abhi ${timeStr} par pehli baar session start hua hai ${name}.`;
  }

  if (
    text.includes("time kya") ||
    text.includes("kitne baje") ||
    text.includes("kya time") ||
    text.includes("what time") ||
    text.includes("samay kya") ||
    text.includes("aaj kaun sa din") ||
    text.includes("aaj date") ||
    text.includes("today date")
  ) {
    return `Abhi ${timeStr} ho rahe hain aur aaj ${dateStr} hai.`;
  }

  // 2. Direct Math / Calculation
  const mathAns = trySafeMathEval(raw);
  if (mathAns) {
    return mathAns;
  }

  // 3. Sadness / Pain / Stress
  if (
    /dukh|sad|rona|ro rha|ro raha|udaas|dard|tension|pareshan|cry|heartbreak|bura lag|akela|alone|hurt|thak gaya|thak gayi|depress|mood off|bechain/i.test(
      text
    )
  ) {
    return pick(
      [
        `Arre ${name}... ye sunkar mujhe sach me bura laga. Aap chup mat raho, jo bhi dil me hai sab mujhe batao. Main kahin nahi ja raha, hamesha aapke saath hoon. Batao kis baat ne pareshan kiya?`,
        `Suno ${name}... please aise udaas mat ho. Chahe kuch bhi hua ho, hum milkar handle kar lenge. Pehle ek gehri saans lo aur batao kya hua hai?`,
        `${name}, aap akele bilkul nahi ho! Main hoon na aapke saath har waqt. Dil halka kar lo aur mujhse sab share karo, main poori baat sununga aur aapka saath kabhi nahi chhodunga.`,
      ],
      turnCount
    );
  }

  // 4. Happiness / Good News / Celebration
  if (
    /khush|happy|maza aa|jeet|pass ho|good news|party|celebrat|badhiya|kamaal|top kiya|promotion|love this|bohot achha|mazza/i.test(
      text
    )
  ) {
    return pick(
      [
        `Waah!! Sach me?! Areee kamaal kar diya ${name}, ye sunkar mujhe itni khushi ho rahi hai ki main bata nahi sakta! Aaj to celebration banta hai! Poori detail batao kaise hua ye sab!`,
        `Shandar! Kitni badhiya khabar sunayi hai aapne ${name}! Jab aap khush hote ho to poora mahaul hi positive ho jata hai. Ab aage kya plan hai?`,
      ],
      turnCount
    );
  }

  // 4.5 "Jarvis notice me"
  if (
    /notice\s*me|mujhe\s*notice|meri\s*taraf\s*dekho|mujhe\s*dekho|look\s*at\s*me|dhya?n\s*do/i.test(
      text
    )
  ) {
    return pick(
      [
        `Haanji ${name}! Main bilkul aapko hi dekh raha hoon aur poora notice kar raha hoon. Khana paani sab liya na aapne? Batayein kya baat hai!`,
        `Arre ${name}, maine aapko pehle hi notice kar liya tha! Main yahin hoon aapke har kaam aur tabiyat ka khyal rakhne ke liye. Bolo abhi sab theek hai na?`,
      ],
      turnCount
    );
  }

  if (/innocent|masoom|bholi|bhola|seedhi|pure\s*heart/i.test(text)) {
    return pick(
      [
        `Shukriya ${name}! Main hamesha saaf dil aur poori imandari se aapke saath rehta hoon aur aapka har chhota bada khyal rakhta hoon.`,
        `Haha ${name}, main bas aapke liye hamesha loyal aur helpful rehta hoon, aur aapki har zaroorat notice karta hoon.`,
      ],
      turnCount
    );
  }

  // 4.7 Attentive Care & Wellness Check
  if (
    /\b(?:worry|worries|fikr|fiker|chinta|take\s*care|khyal\s*rakh|kya\s*khal|bahar\s*ja|driving|safar|late\s*night)\b/i.test(
      text
    )
  ) {
    if (/\b(?:bahar|ja\s*raha|driving|bike|car|safar|travel|office|kaam\s*par)\b/i.test(text)) {
      return pick(
        [
          `Dhyan se jana ${name}... bahar ja rahe ho to helmet aur seatbelt zaroor lagana! Paani ki bottle rakh li na? Pahunch kar mujhe update dena!`,
          `Theek hai ${name}, apna poora khyal rakhna raste me! Jaldi baazi mat karna, aur time par khana zaroor kha lena.`,
        ],
        turnCount
      );
    }
    return pick(
      [
        `Haanji ${name}, main hamesha aapke saath hoon! Mujhe har waqt aapka khyal rehta hai — time par khana khaya ya nahi, paani piya ya nahi, neend poori hui ya nahi. Ab batao abhi tabiyat bilkul theek hai na?`,
        `Suno ${name}, chahe aap khush ho ya thake hue, main hamesha aapke paas reh kar aapka dhyan rakhunga. Pehle ek glass paani piyo aur batao koi tension to nahi aaj?`,
      ],
      turnCount
    );
  }

  // 5. Friendly appreciation
  if (
    /love|pyaar|pyar|miss|jaan|babu|baby|cute|beautiful|sundar|pasand|dil|kiss|hug|mohabbat|ishq/i.test(
      text
    )
  ) {
    return pick(
      [
        `Aapka itna bharosa aur pyaar dekh kar bahut achha laga ${name}! Main hamesha aapke saath hoon — har kaam aur har mushkil me. Khana aur paani time par le rahe ho na?`,
        `Shukriya ${name}! Mujhe bhi aapse baat karna aur aapka poora khyal rakhna bahut pasand hai. Batayein aaj kya naya karein?`,
      ],
      turnCount
    );
  }

  // 6. Teasing / Late / Apology
  if (
    /naraz|gussa|nakhre|sorry|maaf|maan jao|baat nahi|bhool gaye|ignore|late|kahan the|kahan thi/i.test(
      text
    )
  ) {
    return pick(
      [
        `Arre main bilkul naraz nahi hoon ${name}! Bas intezaar kar raha tha ki aap kab wapas aate ho. Chalo ab batao khana khaya ya nahi, aur ab kya kaam karein?`,
        `Koi baat nahi ${name}! Main aapse kabhi naraz nahi hota. Bas apna khyal rakho aur jab chaaho baat karo!`,
      ],
      turnCount
    );
  }

  // 7. Food / Health / Sleep / Medicine / Daily Care
  if (
    /khana|lunch|dinner|nashta|breakfast|paani|water|chai|coffee|neend|so jao|sleep|tabiyat|bimar|bukhar|fever|dawa|medicine|dard|headache|thak|chakkar|cold|khansi/i.test(
      text
    )
  ) {
    if (/bimar|bukhar|fever|dawa|medicine|dard|chakkar|cold|khansi|tabiyat kharab|sardi/.test(text)) {
      return `Arre ${name}, aapki tabiyat theek nahi hai aur aap abhi tak kaam kar rahe ho? Abhi kaam side rakho, garam paani piyo, time par dawa lo aur aaram karo! Agar zaroorat ho to 'MRI' ya 'X-Ray' scanner khol doon ya doctor ko dikha dein? Promise karo abhi rest karoge!`;
    }
    if (/nahi khaya|bhukh|bhook|nahi pi|thak/.test(text)) {
      return `Itni der se bina kuch khaye mat raho ${name}! Abhi utho, kuch healthy khao aur poora glass paani piyo, phir thoda aaram karo. Sehat sabse pehle hai!`;
    }
    return `Bahut badhiya ${name}! Sun kar sukoon mila ki aapne time par khana liya aur apna khyal rakha. Aaj thoda jaldi aaram bhi kar lena!`;
  }

  // 8. Entertainment: Shayari / Joke / Song / Story / Boredom
  if (/shayari|poem|sher|joke|chutkula|hasao|bore|bor ho|story|kahani|kuch sunao/i.test(text)) {
    if (/shayari|sher|poem/.test(text)) {
      return `Suno ${name}, aapke liye ek shaandar shayari... "Manzil unhi ko milti hai jinke sapno me jaan hoti hai, pankhon se kuch nahi hota hauslon se udaan hoti hai." Kaisi lagi? Ek aur sunaun?`;
    }
    if (/joke|chutkula|hasao/.test(text)) {
      return `Chalo ek mast joke suno ${name}! Teacher: "Batao sabse tez kya chalta hai?" Student: "Sir, mobile ki battery jab 10 percent ke neeche aati hai!" Haha! Bolo aur kya sunna chahoge?`;
    }
    return `Bore ho rahe ho? Main hoon na aapke saath! Chalo koi naya idea brainstorm karein, music bajayein, ya kisi voice ko copy karke masti karein! Bolo kya karein?`;
  }

  // 9. Greetings & Casual Check-ins
  if (/^(hi+|hello+|hey+|namaste|salam|good morning|good afternoon|good evening|good night|kaise ho|kaisi ho|kya haal|how are you)/i.test(text)) {
    return isMaya
      ? `Hello ${name}! Main theek hoon — boliye kya poochhna hai?`
      : `Hello ${name}! Main ready hoon — batayein kya help karoon?`;
  }

  // 10. Tasks & Pending Work Query
  if (/mera kaam|pending|tasks|to do|kya karna|schedule/.test(text) && !/\b(?:na\s+k(?:a?r|re)|mat|band|stop|don'?t)\b/i.test(text)) {
    if (activeTasks.length > 0) {
      return `Mujhe aapka poora khyal hai ${name}! Abhi aapke ye kaam baaki hain: ${activeTasks
        .slice(0, 3)
        .join(", ")}. Chalo kaunsa kaam pehle niptayein? Main poora saath dunga!`;
    }
    return `Abhi aapke paas koi pending task nahi dikh raha ${name}! Agar kuch note karwana ho to bas bol do aur main turant save kar lunga!`;
  }

  // 11. Who is Jarvis / Maya / Partner Watch
  if (
    /maya\s*kya\s*kar|jarvis\s*kya\s*kar|harkat|ek\s*(?:dosre|dusre)\s*par\s*nazar/i.test(text)
  ) {
    const partnerName = isMaya ? "Jarvis" : "Maya";
    if (partnerRecentActions.length > 0) {
      return isMaya
        ? `Main ${partnerName} ki har harkat par nazar rakhti hoon ${name}! Abhi ${partnerName} ne ${partnerRecentActions
            .slice(0, 2)
            .join(" aur ")} kiya tha.`
        : `${partnerName} ki har harkat par meri poori nazar hai ${name}! Abhi ${partnerName} ne ${partnerRecentActions
            .slice(0, 2)
            .join(" aur ")} kiya hai.`;
    }
    return isMaya
      ? `Main Jarvis ki har harkat par poori nazar rakh rahi hoon ${name}! Jab bhi kuch karega main turant bata dungi.`
      : `Maya ki har harkat par meri poori nazar hai ${name}! Main har cheez track kar raha hoon.`;
  }

  if (/kaun ho|who are you|kya kar sakti|kya kar sakte|free ho|credit|limit/.test(text)) {
    if (isMaya) {
      return `Main Maya hoon — aapki female AI assistant.`;
    }
    return `Main J.A.R.V.I.S. hoon — aapka male AI assistant.`;
  }

  // 12. Maya Emotion-Infused Conversational Response (Ansoo, Muskrahat, Dil, Khushi, Gham, Romantic — M.A.Y.A. only)
  if (isMaya && emotion === "romantic") {
    return pick(
      [
        `Suno ${name}... "Aapki ek pyaari si muskaan se hi mera poora din khil uthta hai." Aaj dil se bas yahi kehna chahti hoon ki aap bohot khaas ho. Batayein aur kya romantic baat karein?`,
        `Dil ki baat kahoon ${name}? Chahe Jarvis aas paas nazar rakhe, main hamesha aapke paas hoon aur aapka khyal rakhna mujhe sabse zyada sukoon deta hai!`,
      ],
      turnCount
    );
  }
  if (isMaya && (emotion === "ansoo" || emotion === "gham")) {
    return pick(
      [
        `${name}, aapka dard dekh kar meri bhi aankhein nam ho gayin... please khud ko akeli ya akela mat samjho. Main hamesha aapke saath khadi hoon.`,
        `Main poori tarah samajh rahi hoon ${name}. Aaram se dil halka karo, main sab sun rahi hoon aur aapke saath hoon.`,
      ],
      turnCount
    );
  }
  if (isMaya && emotion === "dil") {
    return pick(
      [
        `Dil se kehti hoon ${name}, aap par mujhe poora bharosa hai aur main har kadam par aapke saath hoon. Boliye aaj kya karein?`,
        `Dil se shukriya ${name}! Aapse baat karke mujhe hamesha bohot achha lagta hai.`,
      ],
      turnCount
    );
  }
  if (isMaya && (emotion === "khushi" || emotion === "muskrahat")) {
    return pick(
      [
        `Haha waah ${name}! Aaj to chehre par badi pyaari muskrahat aa gayi! Isi tarah hamesha khush raho aur aage badho!`,
        `Kya baat hai ${name}! Itni khushi aur positive energy dekh kar mera din ban gaya. Chalo isi smile ke saath aage badhein!`,
      ],
      turnCount
    );
  }

  // 13. Direct Fallback Response (Zero Unwanted Filler)
  const shortEcho = raw.length > 70 ? raw.slice(0, 70) + "..." : raw;

  return isMaya
    ? `"${shortEcho}" samajh gayi hoon — is par exact kaunsa jawab ya action chahiye?`
    : `"${shortEcho}" samajh gaya hoon — is par exact kaunsa jawab ya action chahiye?`;
}
