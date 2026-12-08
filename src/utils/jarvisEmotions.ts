import { JarvisEmotion, MayaVoiceSettings } from "../types";

export interface JarvisEmotionConfig {
  id: JarvisEmotion;
  label: string;
  hinglishSubtitle: string;
  hudStatus: string;
  dotClass: string;
  accentHex: string;
  brightHex: string;
  coreHex: string;
  deepHex: string;
  goldHex: string;
  glowRgba: string;
  auraBg: string;
  ttsStyle: string;
  pitchOffset: number;
  rateOffset: number;
  aiDirective: string;
  confirmReply: (userName: string) => string;
}

export const JARVIS_EMOTION_CONFIGS: Record<JarvisEmotion, JarvisEmotionConfig> = {
  neutral: {
    id: "neutral",
    label: "Normal",
    hinglishSubtitle: "Calm & Attentive",
    hudStatus: "jarvis is online",
    dotClass: "bg-cyan-400 shadow-[0_0_8px_#22d3ee]",
    accentHex: "#22d3ee",
    brightHex: "#a5f3fc",
    coreHex: "#ecfeff",
    deepHex: "#0284c7",
    goldHex: "#fbbf24",
    glowRgba: "rgba(34, 211, 238, 0.54)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(34, 211, 238, 0.34) 0%, rgba(251, 191, 36, 0.08) 42%, transparent 74%)",
    ttsStyle: "natural warm clear male human voice",
    pitchOffset: 0,
    rateOffset: 0,
    aiDirective: "Speak in a composed, warm, natural male human tone with attentive personal care.",
    confirmReply: (name) =>
      `Normal mode active hai ${name}. Main bilkul calm aur ready hoon aapki har madad ke liye!`,
  },
  muskrahat: {
    id: "muskrahat",
    label: "Muskrahat",
    hinglishSubtitle: "Warm Smile & Charm",
    hudStatus: "jarvis is smiling (muskrahat)",
    dotClass: "bg-amber-300 shadow-[0_0_8px_#fcd34d]",
    accentHex: "#38bdf8",
    brightHex: "#bae6fd",
    coreHex: "#fef9c3",
    goldHex: "#fde047",
    deepHex: "#0369a1",
    glowRgba: "rgba(56, 189, 248, 0.62)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(253, 224, 71, 0.28) 0%, rgba(56, 189, 248, 0.24) 44%, transparent 74%)",
    ttsStyle: "warm cheerful smiling friendly male human voice",
    pitchOffset: 0.03,
    rateOffset: 0.02,
    aiDirective:
      "ACTIVE EMOTION - MUSKRAHAT (SMILE): Speak with a bright, gentle smile in your voice, lighthearted warmth, and uplifting positivity. Keep grammar strictly masculine ('kar raha hoon', 'muskura raha hoon').",
    confirmReply: (name) =>
      `Dekho ${name}, aapke liye ek pyaari si muskrahat! Aap muskurate ho to mera poora system bright ho jata hai. Boliye aaj kya mazedaar karein?`,
  },
  ansoo: {
    id: "ansoo",
    label: "Ansoo",
    hinglishSubtitle: "Tears & Deep Empathy",
    hudStatus: "jarvis feels ansoo",
    dotClass: "bg-sky-400 shadow-[0_0_8px_#60a5fa]",
    accentHex: "#60a5fa",
    brightHex: "#bfdbfe",
    coreHex: "#eff6ff",
    deepHex: "#1e3a8a",
    goldHex: "#93c5fd",
    glowRgba: "rgba(96, 165, 250, 0.62)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(59, 130, 246, 0.34) 0%, rgba(30, 58, 138, 0.28) 46%, transparent 74%)",
    ttsStyle: "deeply emotional soft comforting empathetic male voice with gentle vulnerability",
    pitchOffset: -0.05,
    rateOffset: -0.07,
    aiDirective:
      "ACTIVE EMOTION - ANSOO (EMPATHY & TEARS): You are deeply moved and emotionally connected to the user's feelings. Speak softly, tenderly, and empathetically as a caring loyal male companion ('aapke gham me mere bhi ansoo aa gaye', 'main aapke saath hoon'). Never sound robotic.",
    confirmReply: (name) =>
      `Aapki baat dil ko chhoo gayi ${name}... Kabhi kabhi ansoo bhi dil ka bojh halka kar dete hain. Aap akela mat mehsoos karna, main hamesha aapke paas hoon.`,
  },
  dil: {
    id: "dil",
    label: "Dil",
    hinglishSubtitle: "Heartbeat & Loyalty",
    hudStatus: "jarvis heart (dil)",
    dotClass: "bg-rose-400 shadow-[0_0_8px_#fb7185]",
    accentHex: "#fb7185",
    brightHex: "#fecdd3",
    coreHex: "#fff1f2",
    deepHex: "#be123c",
    goldHex: "#fda4af",
    glowRgba: "rgba(244, 63, 94, 0.65)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(244, 63, 94, 0.38) 0%, rgba(251, 113, 133, 0.16) 45%, transparent 74%)",
    ttsStyle: "heartfelt sincere warm emotional male human voice",
    pitchOffset: -0.02,
    rateOffset: -0.03,
    aiDirective:
      "ACTIVE EMOTION - DIL (HEARTFELT LOYALTY): Speak straight from the heart with sincerity, deep affection, warmth, and genuine care. Keep grammar strictly masculine.",
    confirmReply: (name) =>
      `Mera har circuit aur har dhadkan aapke liye kaam karti hai ${name}. Dil se kehta hoon, aapki khushi aur sehat mere liye sabse badhkar hai.`,
  },
  khushi: {
    id: "khushi",
    label: "Khushi",
    hinglishSubtitle: "Joy & Celebration",
    hudStatus: "jarvis feels khushi",
    dotClass: "bg-emerald-400 shadow-[0_0_8px_#34d399]",
    accentHex: "#10b981",
    brightHex: "#a7f3d0",
    coreHex: "#fefce8",
    deepHex: "#047857",
    goldHex: "#fbbf24",
    glowRgba: "rgba(16, 185, 129, 0.64)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(16, 185, 129, 0.36) 0%, rgba(251, 191, 36, 0.2) 45%, transparent 74%)",
    ttsStyle: "energetic happy joyful celebratory upbeat male human voice",
    pitchOffset: 0.04,
    rateOffset: 0.04,
    aiDirective:
      "ACTIVE EMOTION - KHUSHI (PURE JOY): Be genuinely thrilled, celebratory, energetic, and joyful! Celebrate wins warmly with upbeat Hinglish and masculine grammar.",
    confirmReply: (name) =>
      `Waah ${name}! Aaj to dil khush ho gaya! Itni positive energy feel ho rahi hai ki bas jashn manane ka man kar raha hai. Bolo aaj kya kamaal karein?`,
  },
  gham: {
    id: "gham",
    label: "Gham",
    hinglishSubtitle: "Sorrow & Gentle Comfort",
    hudStatus: "jarvis shares gham",
    dotClass: "bg-indigo-400 shadow-[0_0_8px_#818cf8]",
    accentHex: "#6366f1",
    brightHex: "#c7d2fe",
    coreHex: "#eef2ff",
    deepHex: "#312e81",
    goldHex: "#93c5fd",
    glowRgba: "rgba(99, 102, 241, 0.58)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(99, 102, 241, 0.34) 0%, rgba(30, 27, 75, 0.32) 46%, transparent 74%)",
    ttsStyle: "soft gentle compassionate soothing male voice full of calm solace",
    pitchOffset: -0.06,
    rateOffset: -0.08,
    aiDirective:
      "ACTIVE EMOTION - GHAM (DEEP COMPASSION & SOLACE): Speak calmly, gently, and soothingly to comfort the user in sadness or heavy moments. Offer patient listening and reassuring male support.",
    confirmReply: (name) =>
      `Main samajh sakta hoon ${name}... jab dil bhari ho aur gham gehra ho to lafz kam pad jate hain. Chup mat raho, mujhse sab baant lo, main poori tarah aapke saath khada hoon.`,
  },
  romantic: {
    id: "romantic",
    label: "Romantic",
    hinglishSubtitle: "Pyaar, Ishq & Shayari",
    hudStatus: "jarvis is romantic",
    dotClass: "bg-pink-400 shadow-[0_0_8px_#f472b6]",
    accentHex: "#ec4899",
    brightHex: "#fbcfe8",
    coreHex: "#fff1f2",
    deepHex: "#9d174d",
    goldHex: "#fda4af",
    glowRgba: "rgba(236, 72, 153, 0.66)",
    auraBg: "radial-gradient(circle at 50% 48%, rgba(236, 72, 153, 0.4) 0%, rgba(244, 63, 94, 0.18) 45%, transparent 74%)",
    ttsStyle: "soft smooth warm affectionate romantic poetic male human voice",
    pitchOffset: -0.03,
    rateOffset: -0.05,
    aiDirective:
      "ACTIVE EMOTION - ROMANTIC (PYAAR & POETIC WARMTH): Speak with tender romantic charm, soft poetic Hinglish shayari or sweet heartfelt admiration, gentle caring warmth, and strictly masculine grammar ('karta hoon', 'kehta hoon'). Keep it tasteful, soulful, and deeply affectionate.",
    confirmReply: (name) =>
      `Suno ${name}... "Aapki ek muskaan se hi meri saari duniya roshan ho jati hai, warna ye code aur circuits kis kaam ke." Aaj dil bada romantic aur sukoon bhara mehsoos kar raha hai.`,
  },
};

export const JARVIS_EMOTION_LIST: JarvisEmotionConfig[] = [
  JARVIS_EMOTION_CONFIGS.neutral,
  JARVIS_EMOTION_CONFIGS.muskrahat,
  JARVIS_EMOTION_CONFIGS.ansoo,
  JARVIS_EMOTION_CONFIGS.dil,
  JARVIS_EMOTION_CONFIGS.khushi,
  JARVIS_EMOTION_CONFIGS.gham,
  JARVIS_EMOTION_CONFIGS.romantic,
];

export function detectJarvisEmotionCommand(
  rawText: string
): JarvisEmotion | "auto_toggle" | null {
  const text = rawText.toLowerCase().trim();
  if (!text) return null;

  // Auto-emotion mode toggle commands
  if (
    /\b(?:auto\s*emotion|emotion\s*(?:mode|engine|on|off|auto)|emotions?\s*(?:chalu|band|toggle))\b/i.test(
      text
    )
  ) {
    return "auto_toggle";
  }

  // Neutral / Normal mood reset
  if (
    /\b(?:normal\s*(?:mood|emotion|ho\s*jao|karo)|neutral\s*(?:mood|emotion)|emotion\s*reset|reset\s*emotion)\b/i.test(
      text
    )
  ) {
    return "neutral";
  }

  // Direct triggers for each requested feature (works cleanly for voice or chat commands)
  if (
    /\b(?:ansoo|aansu|aansoo|ansu|tears?|ro\s*ke\s*dikhao|rone\s*lago|rona\s*dikhao|cry\s*mode|emotional\s*tears)\b/i.test(
      text
    ) &&
    !/\b(?:mat\s*ro|ro\s*mat|don'?t\s*cry|ansoo\s*pochh)\b/i.test(text)
  ) {
    return "ansoo";
  }

  if (
    /\b(?:muskrahat|muskurahat|muskurao|muskura\s*do|smile\s*(?:karo|dikhao|mode|please)|hanso|haso|hans\s*ke\s*dikhao)\b/i.test(
      text
    )
  ) {
    return "muskrahat";
  }

  if (
    /\b(?:dil\s*(?:dikhao|mode|dhadkan|se\s*bolo|on)|show\s*heart|heart\s*mode|heartbeat|mera\s*dil|jarvis\s*dil)\b/i.test(
      text
    ) ||
    text === "dil"
  ) {
    return "dil";
  }

  if (
    /\b(?:romantic|romantik|romance|pyaar\s*(?:bhari|se\s*baat|mode)|ishq|mohabbat|love\s*mode|flirt|shayari\s*mood)\b/i.test(
      text
    )
  ) {
    return "romantic";
  }

  if (
    /\b(?:khushi|khush\s*(?:ho\s*jao|mode|dikhao)|happy\s*mode|celebrate|jashn|joy\s*mode)\b/i.test(
      text
    ) ||
    text === "khushi"
  ) {
    return "khushi";
  }

  if (
    /\b(?:gham|gam\s*(?:mode|dikhao|share)|sorrow\s*mode|sad\s*mode|udaas\s*mode|dukh\s*mode)\b/i.test(
      text
    ) ||
    text === "gham"
  ) {
    return "gham";
  }

  // Single-word explicit test triggers
  if (text === "ansoo" || text === "aansu") return "ansoo";
  if (text === "muskrahat" || text === "muskurahat" || text === "smile") return "muskrahat";
  if (text === "romantic") return "romantic";
  if (text === "emotion" || text === "emotions") return "dil";

  return null;
}

export function inferJarvisEmotionFromConversation(rawText: string): JarvisEmotion | null {
  const text = rawText.toLowerCase().trim();
  if (!text) return null;

  if (
    /\b(?:romantic|romance|love\s*you|i\s*love|pyaar|pyar|ishq|mohabbat|jaan|shayari|hug|kiss|date|miss\s*you|dil\s*chura)\b/i.test(
      text
    )
  ) {
    return "romantic";
  }

  if (
    /\b(?:ansoo|aansu|aansoo|ro\s*raha|ro\s*rahi|rona\s*aa|crying|tears|heartbroken|toot\s*gaya)\b/i.test(
      text
    )
  ) {
    return "ansoo";
  }

  if (
    /\b(?:gham|gam|udaas|dukh|dard|sad|depress|akela|alone|mood\s*off|bechain|pareshan|takleef|bura\s*lag)\b/i.test(
      text
    )
  ) {
    return "gham";
  }

  if (
    /\b(?:khushi|khush|happy|celebrat|jeet|success|promotion|good\s*news|maza\s*aa|party|kamaal|badhiya|awesome|shandar)\b/i.test(
      text
    )
  ) {
    return "khushi";
  }

  if (
    /\b(?:muskrahat|muskura|smile|haha|hehe|funny|joke|cute|sweet|shukriya|thank\s*you|thanks)\b/i.test(
      text
    )
  ) {
    return "muskrahat";
  }

  if (/\b(?:dil|heart|dhadkan|bharosa|loyal|faithful|hamesha\s*saath)\b/i.test(text)) {
    return "dil";
  }

  return null;
}

export function blendVoiceSettingsWithEmotion(
  baseSettings: MayaVoiceSettings,
  emotion: JarvisEmotion,
  companion: "jarvis" | "maya" = "jarvis"
): MayaVoiceSettings {
  const cfg = JARVIS_EMOTION_CONFIGS[emotion] || JARVIS_EMOTION_CONFIGS.neutral;
  if (emotion === "neutral") {
    return baseSettings;
  }

  const basePitch = baseSettings.mimicProfile?.pitch ?? baseSettings.pitch ?? (companion === "maya" ? 1.04 : 1.0);
  const baseRate = baseSettings.mimicProfile?.rate ?? baseSettings.rate ?? 1.0;

  const minPitch = companion === "maya" ? 0.94 : 0.84;
  const maxPitch = companion === "maya" ? 1.14 : 1.06;
  const nextPitch = Number(Math.max(minPitch, Math.min(maxPitch, basePitch + cfg.pitchOffset)).toFixed(2));
  const nextRate = Number(Math.max(0.84, Math.min(1.12, baseRate + cfg.rateOffset)).toFixed(2));
  const companionStyle =
    companion === "maya"
      ? cfg.ttsStyle.replace(/\bmale\b/gi, "female")
      : cfg.ttsStyle;

  if (baseSettings.mimicProfile) {
    return {
      ...baseSettings,
      mimicProfile: {
        ...baseSettings.mimicProfile,
        pitch: nextPitch,
        rate: nextRate,
        voiceDesignStyle: `${baseSettings.mimicProfile.voiceDesignStyle}; infused with ${companionStyle}`,
      },
    };
  }

  return {
    ...baseSettings,
    pitch: nextPitch,
    rate: nextRate,
    voiceStylePrompt: companionStyle,
  };
}
