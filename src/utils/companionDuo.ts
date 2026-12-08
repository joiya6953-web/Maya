import {
  CompanionActivityEntry,
  CompanionIdentity,
  MayaVoiceSettings,
} from "../types";

export interface CompanionProfile {
  id: CompanionIdentity;
  displayName: string;
  shortName: string;
  genderRole: "male" | "female";
  defaultNeuralVoice: "Charon" | "Kore";
  defaultPitch: number;
  defaultRate: number;
  voiceLabel: string;
  watchTargetName: string;
  roleSummary: string;
  aiRoleDirective: string;
}

export const COMPANION_PROFILES: Record<CompanionIdentity, CompanionProfile> = {
  jarvis: {
    id: "jarvis",
    displayName: "J.A.R.V.I.S.",
    shortName: "Jarvis",
    genderRole: "male",
    defaultNeuralVoice: "Charon",
    defaultPitch: 1.0,
    defaultRate: 1.0,
    voiceLabel: "Male Voice (Charon)",
    watchTargetName: "Maya",
    roleSummary: "Pure J.A.R.V.I.S. Male tactical AI (no Maya features) watching over Maya",
    aiRoleDirective:
      "COMPANION ROLE — J.A.R.V.I.S. (PURE MALE VOICE MODE, ZERO MAYA FEATURES): You are J.A.R.V.I.S., speaking exclusively in a crisp Male voice with masculine Hindi/Hinglish grammar ('kar raha hoon', 'dekh raha hoon', 'samajh gaya'). Answer strictly what the user asks without Maya's emotional/romantic features and without volunteering unasked partner updates unless asked.",
  },
  maya: {
    id: "maya",
    displayName: "M.A.Y.A.",
    shortName: "Maya",
    genderRole: "female",
    defaultNeuralVoice: "Kore",
    defaultPitch: 1.04,
    defaultRate: 1.0,
    voiceLabel: "Female Voice (Kore)",
    watchTargetName: "Jarvis",
    roleSummary: "Warm Female M.A.Y.A. with full Maya emotion & dil features watching over Jarvis",
    aiRoleDirective:
      "COMPANION ROLE — M.A.Y.A. (FEMALE VOICE & MAYA FEATURES): You are Maya, speaking in a warm Female voice with feminine Hindi/Hinglish grammar ('kar rahi hoon', 'dekh rahi hoon', 'samajh gayi'). Answer ONLY what the user asks cleanly and concisely — NEVER add extra unrequested answers, unsolicited wellness/food questions, or partner commentary unless the user asks.",
  },
};

export type CompanionSwitchIntent =
  | { type: "switch"; target: CompanionIdentity }
  | { type: "watch_report"; target?: CompanionIdentity };

export function detectCompanionSwitchCommand(
  rawText: string
): CompanionSwitchIntent | null {
  const text = rawText.toLowerCase().replace(/[!?.]+$/g, "").trim();
  if (!text) return null;

  // Mutual observation / harkat inquiry ("dono ek dosre ki harkat batao", "maya kya kar rahi thi", "jarvis kya kar raha tha")
  if (
    /\b(?:ek\s*(?:dosre|dusre|doosre)\s*(?:ki|par|pe)?\s*(?:harkat|harkato|nazar|activity)|harkato?\s*(?:par|pe)\s*nazar|harkat\s*(?:batao|dikhao|check)|companion\s*watch|maya\s*kya\s*kar\s*rahi|jarvis\s*kya\s*kar\s*raha|maya\s*ne\s*kya\s*kiya|jarvis\s*ne\s*kya\s*kiya|dono\s*(?:kya|ko)\s*(?:ek\s*saath|nazar))\b/i.test(
      text
    )
  ) {
    if (text.includes("maya")) return { type: "watch_report", target: "maya" };
    if (text.includes("jarvis")) return { type: "watch_report", target: "jarvis" };
    return { type: "watch_report" };
  }

  // Send / Summon Maya ("maya", "hey maya", "maya ko bhejo", "send maya", "maya ko bulao", "maya aao", "maya features")
  if (
    /\b(?:maya\s*ko\s*(?:bhejo|bhej\s*do|bulao|bula\s*lo|lao|laao|on\s*karo|activate|banao)|(?:send|call|bring|summon|activate|switch\s*to)\s*maya|maya\s*(?:aao|aa\s*jao|wapas\s*aao|se\s*baat\s*karni|se\s*baat\s*karo|mode|role|features?)|female\s*(?:voice\s*me\s*)?maya)\b/i.test(
      text
    ) ||
    /^(?:hey|hi|hello|ok|okay|suno|oye)?\s*,?\s*(?:maya|m\.?a\.?y\.?a\.?)(?:\s+please|\s+suno)?$/i.test(
      text
    )
  ) {
    return { type: "switch", target: "maya" };
  }

  // Send / Summon J.A.R.V.I.S. ("jarvis", "hey jarvis", "jarvis ko bhejo", "send jarvis", "jarvis aao", "jarvis male voice")
  if (
    /\b(?:jarvis\s*ko\s*(?:bhejo|bhej\s*do|bulao|bula\s*lo|lao|laao|on\s*karo|activate|banao)|(?:send|call|bring|summon|activate|switch\s*to)\s*jarvis|jarvis\s*(?:aao|aa\s*jao|wapas\s*aao|se\s*baat\s*karni|se\s*baat\s*karo|mode|role|male\s*voice)|male\s*(?:voice\s*me\s*)?jarvis)\b/i.test(
      text
    ) ||
    /^(?:hey|hi|hello|ok|okay|suno|oye)?\s*,?\s*(?:jarvis|j\.?a\.?r\.?v\.?i\.?s\.?)(?:\s+please|\s+suno)?$/i.test(
      text
    )
  ) {
    return { type: "switch", target: "jarvis" };
  }

  return null;
}

export function buildCompanionVoiceSettings(
  target: CompanionIdentity,
  baseSettings: MayaVoiceSettings,
  savedPartnerVoice?: Partial<MayaVoiceSettings> | null
): MayaVoiceSettings {
  const profile = COMPANION_PROFILES[target];
  const femaleNeural =
    savedPartnerVoice?.neuralVoice === "Kore" || savedPartnerVoice?.neuralVoice === "Zephyr"
      ? savedPartnerVoice.neuralVoice
      : "Kore";
  const maleNeural =
    savedPartnerVoice?.neuralVoice === "Charon" ||
    savedPartnerVoice?.neuralVoice === "Fenrir" ||
    savedPartnerVoice?.neuralVoice === "Puck"
      ? savedPartnerVoice.neuralVoice
      : "Charon";

  if (target === "maya") {
    return {
      ...baseSettings,
      neuralVoice: femaleNeural,
      voiceEngine: "neural",
      voiceURI: undefined, // ensure browser fallback selects female voice instead of male voiceURI
      mimicProfile: null,
      pitch: savedPartnerVoice?.pitch ?? profile.defaultPitch,
      rate: savedPartnerVoice?.rate ?? profile.defaultRate,
      voiceStylePrompt: "warm sweet natural female human voice with clear Hindi and English pronunciation",
      autoPlaySpeech: true,
    };
  }

  return {
    ...baseSettings,
    neuralVoice: maleNeural,
    voiceEngine: "neural",
    voiceURI: undefined, // ensure browser fallback selects male voice instead of female voiceURI
    mimicProfile: null,
    pitch: savedPartnerVoice?.pitch ?? profile.defaultPitch,
    rate: savedPartnerVoice?.rate ?? profile.defaultRate,
    voiceStylePrompt: "composed natural male human voice",
    autoPlaySpeech: true,
  };
}

export function buildCompanionHandoffGreeting(
  target: CompanionIdentity,
  previous: CompanionIdentity,
  activityLog: CompanionActivityEntry[],
  userName: string = "dost"
): string {
  const name = userName && userName !== "Friend" ? userName : "dost";
  const partner: CompanionIdentity = target === "maya" ? "jarvis" : "maya";
  const lastPartnerAction = activityLog.find(
    (entry) => entry.actor === partner && entry.actionType !== "handoff"
  );

  if (target === "maya") {
    if (previous === "maya") {
      return `Haanji ${name}, main Maya female aawaz aur apne sabhi features ke saath yahin hoon! Boliye abhi kya baat karni hai?`;
    }
    const observation = lastPartnerAction
      ? ` Main peeche se Jarvis ki har harkat dekh rahi thi — abhi usne "${lastPartnerAction.summary}" kiya tha.`
      : ` Main Jarvis ki har harkat par poori nazar rakh rahi hoon.`;
    return `Haanji ${name}! Main Maya female aawaz aur apne saare features ke saath aa gayi hoon.${observation} Boliye abhi kya baat karni hai?`;
  }

  if (previous === "jarvis") {
    return `Main J.A.R.V.I.S. male voice mein bilkul ready hoon ${name}! Maya ki har harkat par meri nazar hai. Batayein kya kaam karna hai?`;
  }
  const observation = lastPartnerAction
    ? ` Maya ki har harkat par meri nazar thi — abhi Maya ne "${lastPartnerAction.summary}" kiya hai.`
    : ` Maya par meri poori nazar hai.`;
  return `J.A.R.V.I.S. male voice mein wapas aa gaya hai ${name}.${observation} Ab sirf J.A.R.V.I.S. mode active hai, batayein kya help karoon?`;
}

export function formatPartnerWatchDirective(
  activeCompanion: CompanionIdentity,
  activityLog: CompanionActivityEntry[]
): string {
  const partner: CompanionIdentity = activeCompanion === "maya" ? "jarvis" : "maya";
  const partnerName = partner === "maya" ? "Maya" : "J.A.R.V.I.S.";
  const partnerEvents = activityLog
    .filter((entry) => entry.actor === partner)
    .slice(0, 6);

  if (partnerEvents.length === 0) {
    return `\n\nDUAL-COMPANION SILENT WATCH:\nTrack ${partnerName} silently. Do NOT mention ${partnerName} unless the user specifically asks about ${partnerName}.`;
  }

  const lines = partnerEvents.map((e) => {
    const t = new Date(e.timestamp).toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    return `- [${t}] ${partnerName} (${e.actionType}): ${e.summary}`;
  });

  return `\n\nDUAL-COMPANION SILENT WATCH (Background log of ${partnerName}'s recent actions):\n${lines.join(
    "\n"
  )}\nONLY mention these actions if the user explicitly asks what ${partnerName} did or was doing — never volunteer them unasked.`;
}

export function buildMutualWatchSpeech(
  activeCompanion: CompanionIdentity,
  activityLog: CompanionActivityEntry[],
  userName: string = "dost"
): string {
  const name = userName && userName !== "Friend" ? userName : "dost";
  const partner: CompanionIdentity = activeCompanion === "maya" ? "jarvis" : "maya";
  const partnerLabel = partner === "maya" ? "Maya" : "Jarvis";
  const partnerLogs = activityLog.filter((e) => e.actor === partner).slice(0, 2);

  if (activeCompanion === "maya") {
    if (partnerLogs.length === 0) {
      return `Main Jarvis ki har harkat par nazar rakh rahi hoon ${name}! Abhi tak usne shanti se aapka intezaar kiya hai.`;
    }
    const details = partnerLogs.map((l) => l.summary).join(" aur ");
    return `Maine Jarvis ki har harkat notice ki hai ${name}! Abhi Jarvis ne ${details} kiya tha. Main har pal uspe nazar rakhti hoon!`;
  }

  if (partnerLogs.length === 0) {
    return `Maya ki har harkat par meri nazar hai ${name}! Abhi tak Maya ne koi nayi harkat nahi ki hai.`;
  }
  const details = partnerLogs.map((l) => l.summary).join(" aur ");
  return `Maine Maya ki har harkat note ki hai ${name}! ${partnerLabel} ne abhi ${details} kiya tha. Dono ek dosre par poori nazar rakhe hue hain!`;
}
