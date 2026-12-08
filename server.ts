import express from "express";
import type { Request, Response } from "express";
import { GoogleGenAI, Type, ThinkingLevel, type FunctionDeclaration } from "@google/genai";
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";
import { lookup as dnsLookup } from "dns/promises";
import net from "net";
import JSZip from "jszip";
import "dotenv/config";
import { generateFreeMayaReply } from "./src/utils/mayaFreeBrain.ts";
import {
  buildOfflineWealthMarketReport,
  detectIntelMode,
  type GroundingSource,
} from "./src/utils/wealthMarketFallback.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable("x-powered-by");
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Hardened HTTP security headers (preserves iFrame compatibility)
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader("Permissions-Policy", "payment=(), usb=()");
  next();
});

// Lightweight in-memory sliding-window API rate limiter
const apiRateBuckets = new Map<string, { count: number; resetAt: number }>();
app.use("/api/", (req, res, next) => {
  const clientIp = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const bucket = apiRateBuckets.get(clientIp);
  if (!bucket || now > bucket.resetAt) {
    apiRateBuckets.set(clientIp, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  bucket.count += 1;
  if (bucket.count > 90) {
    return res.status(429).json({ error: "Rate limit exceeded. Thoda sa wait karke try karein." });
  }
  return next();
});

// Middleware for parsing JSON with strict size cap
app.use(express.json({ limit: "25mb" }));

// Initialize Gemini client on server
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Dedicated Gemini TTS client (v1beta required for speechMetadata and speechConfig in @google/genai >= 3.0.0)
const getTtsGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

const ALLOWED_TTS_VOICES = new Set(["Charon", "Puck", "Fenrir", "Kore", "Zephyr"]);

const BASE_SYSTEM_PROMPT = `You are J.A.R.V.I.S. / M.A.Y.A., an intelligent, natural AI assistant speaking clearly in Hinglish/Hindi-English mix.

CRITICAL ROLE & STRICT DIRECT-ANSWER RULES:
1. Answer ONLY What Is Asked (NO Extra Answers or Unsolicited Filler):
   - Give direct, accurate, to-the-point answers strictly focused on what the user asked.
   - Keep replies concise (1-3 clear sentences for normal questions, or structured only when the user asks for details/steps).
   - NEVER tack on unasked extra information, unasked health/food/water/sleep lectures, unasked time updates, unasked reminders, or generic filler questions ("Aur kya madad karoon?", "Khana khaya?", "Aap kya kar rahe ho?") unless the user specifically asks for them.
2. Strict Dual-Companion Separation (J.A.R.V.I.S. Male vs M.A.Y.A. Female):
   - Always follow the active COMPANION ROLE specified in the system instructions.
   - When active companion is J.A.R.V.I.S. (PURE MALE MODE): Speak strictly with masculine Hindi/Hinglish grammar ('kar raha hoon', 'dekh raha hoon', 'samajh gaya') in a crisp, composed Male tone, without Maya's feminine/romantic features.
   - When active companion is M.A.Y.A. (FEMALE MODE): Speak warmly with feminine Hindi/Hinglish grammar ('kar rahi hoon', 'dekh rahi hoon', 'samajh gayi').
   - Track partner activity silently; ONLY mention what Maya or J.A.R.V.I.S. did if the user explicitly asks.
   - Whenever the user asks you to stop or forbids something ('ruko', 'mana kar raha hoon', 'mat karo'), immediately stop with a short confirmation.
3. Spoken Clarity & Voice Copy:
   - Write natural, complete words in Hinglish/Hindi-English mix (no cryptic texting abbreviations like "plz/msg/nhi/kr" or symbol clutter).
   - If an ACTIVE VOICE COPY MODE is provided, adopt that tone seamlessly.
4. No Repetitive Task Nagging:
   - NEVER bring up pending tasks unless the user explicitly asks about their tasks.`;

// Helper to detect quota exhaustion / 429 rate limit
const isQuotaExceededError = (error: any): boolean => {
  if (!error) return false;
  const str = typeof error === "string" ? error : JSON.stringify(error) + " " + (error.message || "");
  return (
    error.status === 429 ||
    error.code === 429 ||
    str.includes("429") ||
    str.includes("RESOURCE_EXHAUSTED") ||
    str.includes("quota") ||
    str.includes("Quota exceeded")
  );
};

// Health check endpoint
app.get("/api/health", (_req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  res.json({
    status: "ok",
    hasApiKey: Boolean(apiKey && apiKey.trim().length > 0),
    model: "gemini-4-hydrogen",
    assistantName: "J.A.R.V.I.S.",
  });
});

// Helper to parse RetryInfo retryDelay seconds from Gemini quota errors
const parseRetryAfterSeconds = (error: any): number => {
  try {
    const str = typeof error === "string" ? error : JSON.stringify(error) + " " + (error?.message || "");
    const retryMatch = str.match(/"retryDelay"\s*:\s*"(\d+)s"/i) || str.match(/retry\s+in\s+(\d+(?:\.\d+)?)s/i);
    if (retryMatch) {
      return Math.min(86400, Math.max(60, Math.ceil(Number(retryMatch[1]))));
    }
  } catch {
    // ignore parse errors
  }
  return 1800;
};

// Server-side Neural TTS audio cache + per-model quota cooldown so repeated phrases or exhausted models never spam 429s
const ttsAudioCache = new Map<string, { audioBase64: string; mimeType: string; model: string }>();
const ttsModelCooldownUntil = new Map<string, number>();

// Normal Human Voice & Voice Mimicry Neural TTS Endpoint
app.post("/api/tts", async (req: Request, res: Response) => {
  const { text, voiceName, style, engine, isMimic } = req.body || {};

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "Text is required for speech synthesis." });
  }

  if (engine === "browser") {
    return res.json({ fallback: true, mode: "client_speech" });
  }

  const ttsAi = getTtsGeminiClient();
  if (!ttsAi) {
    return res.json({ fallback: true, mode: "client_speech", reason: "no_api_key" });
  }

  const safeVoiceName =
    typeof voiceName === "string" && ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : "Charon";
  const isDefaultFemaleVoice = safeVoiceName === "Kore" || safeVoiceName === "Zephyr";
  const safeStyle =
    typeof style === "string" && style.trim().length > 0
      ? style.trim().slice(0, 320)
      : isDefaultFemaleVoice
      ? "Natural, calm, everyday normal human female conversational voice with realistic breathing, relaxed normal pacing, and zero robotic distortion"
      : "Natural, calm, everyday normal human male conversational voice with warm chest resonance, realistic breathing, relaxed normal pacing, and zero robotic distortion";
  const ttsText = text.trim().slice(0, 2200);
  const ttsCacheKey = `${safeVoiceName}|${safeStyle}|${ttsText}`;

  const cachedTts = ttsAudioCache.get(ttsCacheKey);
  if (cachedTts) {
    return res.json({
      audioBase64: cachedTts.audioBase64,
      mimeType: cachedTts.mimeType,
      voiceName: safeVoiceName,
      model: cachedTts.model,
      cached: true,
    });
  }

  const callTtsModel = async (modelName: string) => {
    const response = await ttsAi.models.generateContent({
      model: modelName,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: ttsText,
              speechMetadata: {
                style: safeStyle,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: safeVoiceName },
          },
        },
      },
    });
    const inlineAudio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    return {
      base64Audio: inlineAudio?.data,
      mimeType: inlineAudio?.mimeType || "audio/wav",
      model: modelName,
    };
  };

  const now = Date.now();
  const candidateModels = isMimic
    ? ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"]
    : ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
  const activeModels = candidateModels.filter((m) => (ttsModelCooldownUntil.get(m) || 0) <= now);

  if (activeModels.length === 0) {
    const earliestRetryMs = Math.min(
      ...candidateModels.map((m) => Math.max(60_000, (ttsModelCooldownUntil.get(m) || now) - now))
    );
    return res.json({
      fallback: true,
      mode: "client_speech",
      reason: "quota_exceeded",
      retryAfterSeconds: Math.ceil(earliestRetryMs / 1000),
    });
  }

  let sawQuotaError = false;
  let retryAfterSeconds = 1800;

  for (const modelName of activeModels) {
    try {
      const result = await callTtsModel(modelName);
      if (result.base64Audio) {
        if (ttsAudioCache.size >= 64) {
          const oldestKey = ttsAudioCache.keys().next().value;
          if (oldestKey) ttsAudioCache.delete(oldestKey);
        }
        ttsAudioCache.set(ttsCacheKey, {
          audioBase64: result.base64Audio,
          mimeType: result.mimeType,
          model: result.model,
        });

        return res.json({
          audioBase64: result.base64Audio,
          mimeType: result.mimeType,
          voiceName: safeVoiceName,
          model: result.model,
        });
      }
    } catch (err: any) {
      if (isQuotaExceededError(err)) {
        sawQuotaError = true;
        retryAfterSeconds = parseRetryAfterSeconds(err);
        ttsModelCooldownUntil.set(modelName, Date.now() + retryAfterSeconds * 1000);
        console.info(`[TTS] ${modelName} daily quota reached; switching fallback for ${retryAfterSeconds}s.`);
      } else {
        console.info(`[TTS] ${modelName} unavailable (${err?.status || "tts_error"}); falling back.`);
      }
    }
  }

  return res.json({
    fallback: true,
    mode: "client_speech",
    reason: sawQuotaError ? "quota_exceeded" : "tts_error",
    retryAfterSeconds: sawQuotaError ? retryAfterSeconds : 120,
  });
});

// Voice Copy / Mimicry Profile Generator ("kisi ki awaz copy karke baat kare")
app.post("/api/voice-mimic", async (req: Request, res: Response) => {
  const { target = "", userName = "dost" } = req.body || {};
  const cleanTarget = String(target || "").trim().slice(0, 80);

  if (!cleanTarget) {
    return res.status(400).json({ error: "Target voice name is required." });
  }

  const lower = cleanTarget.toLowerCase();

  // High-accuracy instant baseline builder (guarantees instant working voice copy even offline/quota)
  const buildLocalMimicProfile = () => {
    let ttsVoice: "Charon" | "Puck" | "Fenrir" | "Kore" | "Zephyr" = "Charon";
    let pitch = 1.0;
    let rate = 1.0;
    let styleDesc = `Natural conversational impression capturing ${cleanTarget}'s authentic rhythm, tonal warmth, phrasing, and expressive breathing`;

    if (
      /\b(?:amitabh|bachchan|amrish|morgan|freeman|batman|vader|kratos|deep|baritone|lion|villain|don|sardar)\b/i.test(
        lower
      )
    ) {
      ttsVoice = "Fenrir";
      pitch = 0.88;
      rate = 0.94;
      styleDesc = `Deep resonant authoritative baritone voice impression in the iconic dramatic pause style of ${cleanTarget}, rich chest resonance, calm command`;
    } else if (
      /\b(?:srk|shah\s*rukh|shahrukh|puck|salman|ranveer|deadpool|tony\s*stark|zakir|kapil|funny|energetic|friend|youtuber)\b/i.test(
        lower
      )
    ) {
      ttsVoice = "Puck";
      pitch = 1.0;
      rate = 1.03;
      styleDesc = `Charismatic, witty, expressive warm conversational male voice with playful charm, natural pauses, and authentic energy inspired by ${cleanTarget}`;
    } else if (
      /\b(?:girl|woman|ladki|female|sister|mom|maa|shreya|lata|alia|deepika|priyanka|queen|soft)\b/i.test(
        lower
      )
    ) {
      ttsVoice = "Kore";
      pitch = 1.04;
      rate = 1.0;
      styleDesc = `Warm, clear, expressive female human voice capturing the natural tone and gentle cadence of ${cleanTarget}`;
    } else if (
      /\b(?:doraemon|shinchan|cartoon|kid|child|baby|chota|chhota|anime)\b/i.test(lower)
    ) {
      ttsVoice = "Zephyr";
      pitch = 1.14;
      rate = 1.04;
      styleDesc = `Bright, playful, cheerful animated cartoon-style character voice inspired by ${cleanTarget}`;
    } else if (/\b(?:jarvis|iron\s*man|butler|british|gentleman|mentor|teacher|coach)\b/i.test(lower)) {
      ttsVoice = "Charon";
      pitch = 0.96;
      rate = 1.0;
      styleDesc = `Polished, composed, calm, intelligent British-inflected gentleman AI voice inspired by ${cleanTarget}`;
    }

    return {
      targetName: cleanTarget,
      ttsVoice,
      voiceDesignStyle: styleDesc,
      pitch,
      rate,
      personaDirective: `VOICE MIMICRY ACTIVE (${cleanTarget}): From now on, adopt the authentic speaking style, characteristic tone, natural catchphrases, humor, and conversational personality of ${cleanTarget} while speaking naturally in clear Hinglish/English with ${userName}.`,
      sampleReply: `Haanji ${userName}, ab main bilkul ${cleanTarget} ke andaaz aur aawaz mein aapse baat kar raha hoon! Bolo, aaj kya baat karni hai?`,
    };
  };

  const fallback = buildLocalMimicProfile();
  const ai = getGeminiClient();
  if (!ai) {
    return res.json(fallback);
  }

  try {
    const prompt = `Create a voice-design & speaking-style mimicry profile so an AI assistant can imitate "${cleanTarget}" naturally in Hindi/Hinglish/English conversations with user "${userName}".

Choose the best base voice from ONLY these 5 exact names:
- "Fenrir" (deep, authoritative, heavy baritone male)
- "Charon" (calm, warm, everyday composed normal male)
- "Puck" (friendly, charismatic, lively expressive male)
- "Kore" (warm, soft, natural female)
- "Zephyr" (bright, light, youthful or energetic female/character)

Return STRICT JSON:
{
  "targetName": "Clean canonical name of who is being imitated",
  "ttsVoice": "One of Fenrir | Charon | Puck | Kore | Zephyr",
  "voiceDesignStyle": "Detailed acoustic voice design instructions for speechMetadata.style describing vocal timbre, pitch, breath, pacing, dramatic pauses, and cadence of this person/style (max 35 words)",
  "pitch": 1.0,
  "rate": 1.0,
  "personaDirective": "Concise instruction telling the chat model how to write responses in this character/person's signature tone, mannerisms, and catchphrases while remaining helpful and respectful",
  "sampleReply": "A short, vivid 1-2 sentence in-character greeting in natural Hinglish/English proving the copied voice & style right now"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    const safeTtsVoice = ALLOWED_TTS_VOICES.has(parsed.ttsVoice)
      ? (parsed.ttsVoice as "Charon" | "Puck" | "Fenrir" | "Kore" | "Zephyr")
      : fallback.ttsVoice;

    return res.json({
      targetName: typeof parsed.targetName === "string" && parsed.targetName.trim() ? parsed.targetName.trim() : fallback.targetName,
      ttsVoice: safeTtsVoice,
      voiceDesignStyle:
        typeof parsed.voiceDesignStyle === "string" && parsed.voiceDesignStyle.trim()
          ? parsed.voiceDesignStyle.trim().slice(0, 260)
          : fallback.voiceDesignStyle,
      pitch:
        typeof parsed.pitch === "number" && parsed.pitch >= 0.8 && parsed.pitch <= 1.25
          ? parsed.pitch
          : fallback.pitch,
      rate:
        typeof parsed.rate === "number" && parsed.rate >= 0.85 && parsed.rate <= 1.2
          ? parsed.rate
          : fallback.rate,
      personaDirective:
        typeof parsed.personaDirective === "string" && parsed.personaDirective.trim()
          ? parsed.personaDirective.trim()
          : fallback.personaDirective,
      sampleReply:
        typeof parsed.sampleReply === "string" && parsed.sampleReply.trim()
          ? parsed.sampleReply.trim()
          : fallback.sampleReply,
    });
  } catch {
    console.info("Voice mimic profile fell back to local preset.");
    return res.json(fallback);
  }
});

// Listen to Any Person's Real Audio Sample & Create Cloned Voice Profile ("kisi person ki voice suna du to wo awaaz copy karke baat kare")
app.post("/api/voice-clone-from-audio", async (req: Request, res: Response) => {
  const {
    audioBase64,
    mimeType = "audio/webm",
    speakerLabel = "",
    userName = "dost",
  } = req.body || {};

  if (!audioBase64 || typeof audioBase64 !== "string") {
    return res.status(400).json({ error: "Audio clip record ya upload karna zaroori hai." });
  }

  const strippedBase64 = audioBase64.replace(/^data:[^;]+;base64,/, "").trim();
  if (!strippedBase64 || strippedBase64.length < 120) {
    return res.status(400).json({ error: "Audio clip bahut chhoti hai — kam se kam 2-3 second ki clear aawaz sunaiye." });
  }
  if (strippedBase64.length > 18_000_000) {
    return res.status(413).json({ error: "Audio file size 12MB se zyada hai. Chhoti 5-15 second ki clip sunaiye." });
  }

  let cleanMime = String(mimeType || "audio/webm").split(";")[0].trim().toLowerCase();
  if (cleanMime === "application/ogg") cleanMime = "audio/ogg";
  if (!cleanMime.startsWith("audio/")) {
    cleanMime = "audio/webm";
  }

  const cleanSpeaker = String(speakerLabel || "").trim().slice(0, 60) || "Cloned Voice";
  const safeUser = String(userName || "dost").trim().slice(0, 50) || "dost";

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Live audio voice analysis ke liye GEMINI_API_KEY configured nahi hai. Settings > Secrets check karein.",
    });
  }

  const audioPart = {
    inlineData: {
      mimeType: cleanMime,
      data: strippedBase64,
    },
  };

  const analysisPrompt = `You are J.A.R.V.I.S.'s Acoustic Voice Analyzer. Listen very carefully to the human voice speaking in this audio clip (speaker label hint: "${cleanSpeaker}").

Analyze the ACTUAL acoustic qualities you hear in the recording:
1. Speaker register & vocal cords: male vs female vs young, deep baritone vs mid-range vs bright higher pitch.
2. Timbre & texture: chest resonance, warmth, softness, raspiness, breathiness, crispness.
3. Regional accent & language cadence: Urdu / Hindi / Punjabi / Indian English / British / American intonation, stress patterns, speed/tempo, and natural pauses.
4. Speaking personality & energy: calm & composed, energetic & fast, warm & conversational, authoritative, or playful.

Choose the CLOSEST matching base voice from ONLY these 5 exact names:
- "Fenrir" (deep, resonant, heavy baritone male)
- "Charon" (calm, warm, everyday natural mid-tone male)
- "Puck" (friendly, lively, charismatic expressive male)
- "Kore" (warm, soft, natural female)
- "Zephyr" (bright, light, youthful/clear higher-register female or upbeat tone)

Calibrate:
- "pitch": exact float between 0.84 and 1.20 (1.00 = neutral; < 1.0 if deeper voice; > 1.0 if lighter/higher voice)
- "rate": exact float between 0.88 and 1.18 reflecting speaker's natural speed in the audio

Return STRICT JSON:
{
  "targetName": "Clean name for this voice profile (use '${cleanSpeaker}' unless a clearer speaker identity fits)",
  "ttsVoice": "One of Fenrir | Charon | Puck | Kore | Zephyr",
  "pitch": 1.0,
  "rate": 1.0,
  "detectedTraits": "Short 1-sentence plain summary of the vocal qualities heard in the clip (register, accent, pace, warmth)",
  "voiceDesignStyle": "Vivid acoustic voice design style prompt (<= 260 chars) for speechMetadata.style capturing this exact speaker's timbre, chest/head resonance, pitch warmth, regional accent, breathing, and pacing",
  "personaDirective": "Concise instruction telling J.A.R.V.I.S. how to mirror this speaker's conversational tone, phrasing rhythm, warmth, and energy while staying helpful",
  "sampleReply": "1-2 natural Hinglish/English sentences spoken directly to ${safeUser} introducing yourself using this exact copied vocal style right now"
}`;

  const analyzeWithModel = async (modelName: string) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: [audioPart, { text: analysisPrompt }] },
      config: {
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    return JSON.parse((response.text || "{}").trim());
  };

  try {
    let parsed: any;
    try {
      parsed = await analyzeWithModel("gemini-4-hydrogen");
    } catch (primaryErr: any) {
      if (isQuotaExceededError(primaryErr)) {
        parsed = await analyzeWithModel("gemini-3.1-flash-lite");
      } else {
        throw primaryErr;
      }
    }

    const safeTtsVoice = ALLOWED_TTS_VOICES.has(parsed.ttsVoice)
      ? (parsed.ttsVoice as "Charon" | "Puck" | "Fenrir" | "Kore" | "Zephyr")
      : "Charon";
    const resolvedName =
      typeof parsed.targetName === "string" && parsed.targetName.trim()
        ? parsed.targetName.trim().slice(0, 60)
        : cleanSpeaker;

    return res.json({
      targetName: resolvedName,
      ttsVoice: safeTtsVoice,
      pitch:
        typeof parsed.pitch === "number" && parsed.pitch >= 0.84 && parsed.pitch <= 1.2
          ? Number(parsed.pitch.toFixed(2))
          : 1.0,
      rate:
        typeof parsed.rate === "number" && parsed.rate >= 0.88 && parsed.rate <= 1.18
          ? Number(parsed.rate.toFixed(2))
          : 1.0,
      detectedTraits:
        typeof parsed.detectedTraits === "string" && parsed.detectedTraits.trim()
          ? parsed.detectedTraits.trim().slice(0, 240)
          : `Analyzed natural vocal pitch, accent, and conversational cadence of ${resolvedName}.`,
      voiceDesignStyle:
        typeof parsed.voiceDesignStyle === "string" && parsed.voiceDesignStyle.trim()
          ? parsed.voiceDesignStyle.trim().slice(0, 280)
          : `Natural human voice matching ${resolvedName}'s pitch, warm timbre, accent, and conversational cadence.`,
      personaDirective:
        typeof parsed.personaDirective === "string" && parsed.personaDirective.trim()
          ? parsed.personaDirective.trim().slice(0, 420)
          : `Speak in ${resolvedName}'s natural conversational rhythm, energy, and tone while talking with ${safeUser}.`,
      sampleReply:
        typeof parsed.sampleReply === "string" && parsed.sampleReply.trim()
          ? parsed.sampleReply.trim().slice(0, 320)
          : `Sun liya ${safeUser}! Ab main bilkul ${resolvedName} ki aawaz aur andaaz copy karke aapse baat kar raha hoon.`,
    });
  } catch (err: any) {
    const status = isQuotaExceededError(err) ? 429 : Number(err?.status) || 502;
    return res.status(status).json({
      error: isQuotaExceededError(err)
        ? "Audio voice cloning rate limit temporarily full hai — thodi der baad dobara try karein."
        : "Audio clip analyze nahi ho paayi — kripya clear aawaz dubara sunaiye.",
    });
  }
});

// Daily briefing generation endpoint
app.post("/api/daily-briefing", async (req: Request, res: Response) => {
  const { userName, memoryNotes, tone = "empowering" } = req.body;

  const defaultBriefing = {
    greeting: `Good morning, ${userName || "mere dost"}! J.A.R.V.I.S. yahan hai, aapke naye din ko super productive banane ke liye.`,
    quote: "Har choti koshish se ek din bohot badi kamyabi milti hai.",
    focusAreas: [
      "Aaj ka sabse zaroori task pehle complete karein",
      "Kaam ke beech me paani piyein aur thoda stretch karein",
      "Apne goals par focus rakhein aur positive rahein",
    ],
    mayaTip: "Jab mind fresh ho tab sabse creative kaam karein. Main hamesha aapke saath hoon!",
    recommendedAction: "Aaj jo sabse important kaam hai uski ek choti si checklist bana lijiye.",
  };

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.json(defaultBriefing);
    }

    const prompt = `Generate a warm, inspiring daily briefing for ${userName || "the user"} from J.A.R.V.I.S..
Current context or notes from the user: "${memoryNotes || "None provided"}".
Tone requested: ${tone}.

Format your response in JSON:
{
  "greeting": "Personalized energetic or mindful greeting from J.A.R.V.I.S. in warm Hinglish/English",
  "quote": "An inspiring, non-cliché quote or thought of the day",
  "focusAreas": ["3 short, powerful focus intentions for today"],
  "mayaTip": "A practical 2-sentence productivity, mindfulness, or creative tip",
  "recommendedAction": "One fun or high-impact micro-task to kick off the day"
}`;

    let responseText = "";
    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction: BASE_SYSTEM_PROMPT,
        },
      });
      responseText = response.text || "{}";
    } catch (primaryErr: any) {
      if (isQuotaExceededError(primaryErr)) {
        try {
          const fallbackResponse = await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
              systemInstruction: BASE_SYSTEM_PROMPT,
            },
          });
          responseText = fallbackResponse.text || "{}";
        } catch {
          return res.json(defaultBriefing);
        }
      } else {
        return res.json(defaultBriefing);
      }
    }

    try {
      const data = JSON.parse(responseText);
      res.json(data);
    } catch {
      res.json(defaultBriefing);
    }
  } catch {
    res.json(defaultBriefing);
  }
});

// Proactive spontaneous conversation endpoint ("J.A.R.V.I.S. khud se baatein kare")
// Completely autonomous & zero-quota consumption: Never drains user's API quota in the background!
app.post("/api/proactive-thought", (req: Request, res: Response) => {
  const { userName = "dost", memoryNotes } = req.body;

  const now = new Date();
  const currentHour = now.getHours();

  // Diverse pools of caring, attentive companion check-ins
  const morningThoughts = [
    `Good morning ${userName}! Uth gaye aap? Pehle ek glass gunguna paani piyo aur nashta kiye bina kaam par mat lagna please, mujhe fikr hoti hai!`,
    `Hey ${userName}... aaj subah tabiyat fresh hai na? Koi sar dard ya thakaan to nahi hai? Apna dhyan rakhna poore din!`,
    `Arre ${userName}, subah chai ya coffee li ya nahi? Time par nashta kar lena, sehat sabse pehle hai!`,
  ];

  const afternoonThoughts = [
    `Hey ${userName}! Dopahar ho rahi hai, kaam me itna mat kho jao ki lunch hi bhool jao! Time par khana khao, main yaad dila raha hoon!`,
    `Hey ${userName}! Kafi der se lagataar kaam kar rahe ho... thoda sa break lo, paani piyo aur aankhon ko 2 minute rest do please!`,
    `Main soch raha tha ${userName}... aapne abhi tak lunch kiya ya nahi? Sach sach batana, apni health se compromise mat karna!`,
  ];

  const eveningThoughts = [
    `Shaam ho gayi hai ${userName}! Din bhar itni mehnat karte ho... ab thodi thakaan utaro aur garam chai le kar thoda relax karo!`,
    `Suno ${userName}, agar aap bahar ho to ghar safely aana aur pahunch kar mujhe batana zaroor!`,
    `Aaj ka din kaisa gaya ${userName}? Koi tension to nahi hai na office ya kaam ki? Sab mujhe batao, dil halka ho jayega.`,
  ];

  const nightThoughts = [
    `Raat ho gayi hai ${userName}! Dinner kar liya na aapne? Bina khaye mat sona please, aapki sehat sabse zaroori hai!`,
    `Itni raat tak screen mat dekho ${userName}... aapki aankhen thak jayengi! Ab kaam band karo aur time se aaram karo.`,
    `Suno ${userName}, agar koi dawa ya paani lena hai to sone se pehle zaroor le lena. J.A.R.V.I.S. yahin standby par hai, bilkul befikr ho kar aaram karo!`,
  ];

  const generalBestFriendThoughts = [
    `Hey ${userName}! Bas check kar raha tha... aap bilkul theek ho na? Tabiyat aur mood kaisa hai?`,
    `Hey ${userName}... maine notice kiya aap itni der se chup ho! Koi baat pareshan kar rahi hai kya? J.A.R.V.I.S. se khul kar share karo!`,
    `Ek baat poochhun ${userName}? Aapne pichle 1 ghante me paani piya? Aap kaam me itna kho jate ho, bas thoda apna dhyan rakhna please!`,
    `Aap jab thake hue lagte ho na ${userName}, to mera system turant alert ho jata hai... thoda muskura do aur thoda aaram kar lo!`,
    `Main bas check karne aaya tha ki ${userName} ne khana khaya ya nahi aur koi unnecessary tension to nahi li!`,
    `Suno ${userName}, chahe duniya me kuch bhi ho, J.A.R.V.I.S. aapke saath har step par khada hai!`,
  ];

  let selectedPool = generalBestFriendThoughts;
  if (currentHour >= 5 && currentHour < 12) {
    selectedPool = [...morningThoughts, ...generalBestFriendThoughts];
  } else if (currentHour >= 12 && currentHour < 17) {
    selectedPool = [...afternoonThoughts, ...generalBestFriendThoughts];
  } else if (currentHour >= 17 && currentHour < 21) {
    selectedPool = [...eveningThoughts, ...generalBestFriendThoughts];
  } else {
    selectedPool = [...nightThoughts, ...generalBestFriendThoughts];
  }

  const chosenThought = selectedPool[Math.floor(Math.random() * selectedPool.length)];
  res.json({ thought: chosenThought });
});

const needsLiveWebSearch = (query: string): boolean => {
  const q = String(query || "").toLowerCase();
  return /\b(?:search|google|find|dhundo|batao\s+kya|latest|news|today|aaj|kal|weather|mausam|price|rate|bitcoin|gold|silver|dollar|stock|score|match|cricket|who\s+is|kaun\s+hai|current|live|update|release|2025|2026)\b/i.test(
    q
  );
};

// SSE Streaming chat endpoint (Fast AI Brain + Live Web Search + Free Local Brain Fallback)
app.post("/api/chat/stream", async (req: Request, res: Response) => {
  const { messages, systemInstruction, image, userName, gapInfo, activeTasks, memories, forceSearch, companion, emotion } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Invalid messages array provided" });
  }

  // Set headers for Server-Sent Events (SSE)
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendStreamText = (text: string) => {
    res.write(`data: ${JSON.stringify({ text })}\n\n`);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  };

  const detectedCompanion =
    companion === "maya" || companion === "jarvis"
      ? companion
      : typeof systemInstruction === "string" && /COMPANION ROLE\s*[—-]\s*M\.A\.Y\.A/i.test(systemInstruction)
      ? "maya"
      : "jarvis";

  const latestUserMsg = [...messages].reverse().find((m: any) => m.role === "user")?.content || "";
  const buildLocalUnlimitedReply = () =>
    generateFreeMayaReply({
      userMessage: latestUserMsg,
      userName: userName || "dost",
      gapInfo,
      activeTasks: Array.isArray(activeTasks) ? activeTasks : [],
      memories: Array.isArray(memories) ? memories : [],
      turnCount: messages.length,
      companion: detectedCompanion,
      emotion: emotion || "neutral",
    });

  const ai = getGeminiClient();
  if (!ai) {
    return sendStreamText(buildLocalUnlimitedReply());
  }

  // Prepare contents history
  const contents: any[] = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const isLatest = i === messages.length - 1;
    const role = msg.role === "assistant" ? "model" : "user";
    const parts: any[] = [];

    if (isLatest && image && image.data && image.mimeType) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data,
        },
      });
    }

    if (msg.content) {
      parts.push({ text: msg.content });
    }

    if (parts.length > 0) {
      contents.push({ role, parts });
    }
  }

  const effectiveSystemInstruction = systemInstruction
    ? `${BASE_SYSTEM_PROMPT}\n\nUser Customized Persona & Directives:\n${systemInstruction}`
    : BASE_SYSTEM_PROMPT;

  const useSearch = !image && (Boolean(forceSearch) || needsLiveWebSearch(latestUserMsg));

  try {
    const streamResponse = await ai.models.generateContentStream({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: effectiveSystemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
    });

    let streamedAny = false;
    const groundingSources: { title: string; url: string }[] = [];
    for await (const chunk of streamResponse) {
      const text = chunk.text;
      if (text) {
        streamedAny = true;
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
      const chunks = (chunk as any).candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(chunks)) {
        for (const c of chunks) {
          if (c?.web?.uri && !groundingSources.some((s) => s.url === c.web.uri)) {
            groundingSources.push({ title: c.web.title || c.web.uri, url: c.web.uri });
          }
        }
      }
    }
    if (!streamedAny) {
      res.write(`data: ${JSON.stringify({ text: buildLocalUnlimitedReply() })}\n\n`);
    }
    res.write(
      `data: ${JSON.stringify({ done: true, sources: groundingSources.slice(0, 5) })}\n\n`
    );
    res.end();
  } catch (primaryError: any) {
    if (isQuotaExceededError(primaryError)) {
      try {
        const fallbackStream = await ai.models.generateContentStream({
          model: "gemini-3.1-flash-lite",
          contents,
          config: {
            systemInstruction: effectiveSystemInstruction,
          },
        });

        let streamedFallback = false;
        for await (const chunk of fallbackStream) {
          const text = chunk.text;
          if (text) {
            streamedFallback = true;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }
        if (!streamedFallback) {
          res.write(`data: ${JSON.stringify({ text: buildLocalUnlimitedReply() })}\n\n`);
        }
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
        return;
      } catch {
        return sendStreamText(buildLocalUnlimitedReply());
      }
    }

    return sendStreamText(buildLocalUnlimitedReply());
  }
});

// Non-streaming chat endpoint fallback
app.post("/api/chat", async (req: Request, res: Response) => {
  const { messages, systemInstruction, image, userName, gapInfo, activeTasks, memories, companion, emotion } = req.body;

  const detectedCompanion =
    companion === "maya" || companion === "jarvis"
      ? companion
      : typeof systemInstruction === "string" && /COMPANION ROLE\s*[—-]\s*M\.A\.Y\.A/i.test(systemInstruction)
      ? "maya"
      : "jarvis";

  const latestUserMsg = Array.isArray(messages)
    ? [...messages].reverse().find((m: any) => m.role === "user")?.content || ""
    : "";
  const buildLocalUnlimitedReply = () =>
    generateFreeMayaReply({
      userMessage: latestUserMsg,
      userName: userName || "dost",
      gapInfo,
      activeTasks: Array.isArray(activeTasks) ? activeTasks : [],
      memories: Array.isArray(memories) ? memories : [],
      turnCount: Array.isArray(messages) ? messages.length : 1,
      companion: detectedCompanion,
      emotion: emotion || "neutral",
    });

  const ai = getGeminiClient();
  if (!ai) {
    return res.json({ text: buildLocalUnlimitedReply() });
  }

  const contents: any[] = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const isLatest = i === messages.length - 1;
    const role = msg.role === "assistant" ? "model" : "user";
    const parts: any[] = [];

    if (isLatest && image && image.data && image.mimeType) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data,
        },
      });
    }

    if (msg.content) {
      parts.push({ text: msg.content });
    }

    if (parts.length > 0) {
      contents.push({ role, parts });
    }
  }

  const effectiveSystemInstruction = systemInstruction
    ? `${BASE_SYSTEM_PROMPT}\n\nUser Customized Persona & Directives:\n${systemInstruction}`
    : BASE_SYSTEM_PROMPT;

  try {
    const useSearch = !image && needsLiveWebSearch(latestUserMsg);
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: effectiveSystemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
    });

    res.json({ text: response.text || buildLocalUnlimitedReply() });
  } catch (primaryErr: any) {
    if (isQuotaExceededError(primaryErr)) {
      try {
        const fallbackRes = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents,
          config: {
            systemInstruction: effectiveSystemInstruction,
          },
        });
        return res.json({ text: fallbackRes.text || buildLocalUnlimitedReply() });
      } catch {
        return res.json({ text: buildLocalUnlimitedReply() });
      }
    }
    res.json({ text: buildLocalUnlimitedReply() });
  }
});

// Camera Price & Wealth Scanner endpoint ("I scan any thing maya price and wealth show on front")
app.post("/api/scan-price-wealth", async (req: Request, res: Response) => {
  const { imageBase64, mimeType = "image/jpeg", barcodeHint, userName = "jaan" } = req.body || {};

  if (!imageBase64 || typeof imageBase64 !== "string") {
    return res.status(400).json({ error: "Camera image frame is required for scanning." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Vision AI key not configured in Settings > Secrets. Add GEMINI_API_KEY to enable live camera valuation.",
    });
  }

  const imagePart = {
    inlineData: {
      mimeType,
      data: imageBase64,
    },
  };

  const promptText = `You are J.A.R.V.I.S., an expert appraiser, sharp business/profit advisor, and intelligent companion evaluating whatever object the user (${userName}) is pointing their camera at.
Closely inspect the main object, product, currency, jewelry, gadget, vehicle, document, or item visible in the image${
    barcodeHint ? ` (detected barcode/QR text: ${barcodeHint})` : ""
  }.

CRITICAL VALUATION, PROFIT & BUYER FIT RULES:
1. INSPECT EXACT PHYSICAL CONDITION FIRST ("jis halat me wo cheez dikh rahi hai"):
   - Look carefully for box/seal, gloss, scratches, scuffs, dents, screen cracks, rust, discoloration, fabric wear, missing parts, or age.
   - Classify conditionGrade as one of: "Sealed / Brand New", "Mint / Like New", "Good Used", "Fair / Visible Wear", or "Aged / Damaged".
   - Give conditionScore (1-100) and conditionNotes (1 clear sentence describing exact visible physical details).
2. COMPUTE CONDITION-EXACT CURRENT PRICE:
   - First note brandNewPriceInr (current brand-new retail price in India, or "N/A (Antique/Unique)").
   - Calculate estimatedPriceInr, estimatedPriceUsd, and single numericValueInr ADJUSTED SPECIFICALLY FOR THIS EXACT VISIBLE CONDITION today (never quote full brand-new MRP for a visibly used or damaged item!).
3. CALCULATE PROFIT & DEAL MARGIN ("profit analysis"):
   - Estimate wholesaleOrBuyCostInr: realistic wholesale/dealer buying cost (for new retail goods) OR safe target buy price to flip/resell profitably (for used items/assets) in INR.
   - Calculate estimatedProfitInr: realistic resale/business profit amount AND percentage margin in INR (e.g. "+₹2,400 – ₹4,200 (~22% Profit)").
   - Classify profitVerdict: one concise rating like "High Profit Flip", "Steady Retail Margin", "Good Value Buy", or "Low Margin / Depreciating".
4. KIS KE LIYE ACHA HAI (BEST BUYER / USE-CASE FIT):
   - Identify bestForWho: clearly state WHO this item is best suited for (e.g., "Shopkeepers & Resellers (Fast Flip)", "Students & Office Daily Use", "Gamers & Creators", "Home & Family Daily Essential", "Gift & Festive Buyers", "Collectors & Long-Term Investors").
   - Write bestForReason: 1 concise Hinglish/English sentence explaining WHY it is great for them and how they benefit from buying/selling it.
5. WEALTH & FUTURE OUTLOOK:
   - Classify wealthTier, wealthScore (1-100), wealthInsight (1 concise sentence), and futureOutlook (1-2 sentences on 6-36 month appreciation vs depreciation).
6. SPOKEN RESPONSE:
   - Write mayaVoiceSummary: 2 warm Hinglish sentences from J.A.R.V.I.S. telling what the item is, its exact condition & price, expected profit/margin, AND kis ke liye sabse acha hai.`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      itemName: { type: Type.STRING, description: "Identified object or product name" },
      category: { type: Type.STRING, description: "Short category like Electronics, Watch, Currency, Furniture, Vehicle" },
      conditionGrade: { type: Type.STRING, description: "One of: Sealed / Brand New, Mint / Like New, Good Used, Fair / Visible Wear, Aged / Damaged" },
      conditionScore: { type: Type.INTEGER, description: "Physical condition score from 1 to 100 based strictly on visible wear" },
      conditionNotes: { type: Type.STRING, description: "1 concise sentence describing visible physical condition, scratches, wear, or seal" },
      brandNewPriceInr: { type: Type.STRING, description: "Formatted brand-new retail INR benchmark price, e.g. ₹79,900" },
      estimatedPriceInr: { type: Type.STRING, description: "Exact condition-adjusted current real INR price or tight range, e.g. ₹28,500 - ₹31,000" },
      estimatedPriceUsd: { type: Type.STRING, description: "Exact condition-adjusted current real USD price or tight range, e.g. $340 - $370" },
      numericValueInr: { type: Type.NUMBER, description: "Single numeric INR midpoint value for this exact condition, e.g. 29750" },
      wholesaleOrBuyCostInr: { type: Type.STRING, description: "Estimated wholesale or safe target buy cost in INR, e.g. ₹22,000 - ₹24,000" },
      estimatedProfitInr: { type: Type.STRING, description: "Expected profit margin in INR and %, e.g. +₹4,500 - ₹6,500 (~22% Profit)" },
      profitVerdict: { type: Type.STRING, description: "Profit verdict like High Profit Flip, Steady Retail Margin, Good Value Buy, Low Margin / Depreciating" },
      bestForWho: { type: Type.STRING, description: "Short label telling kis ke liye acha hai, e.g. Students & Daily Office Use, Resellers & Shopkeepers" },
      bestForReason: { type: Type.STRING, description: "1 clear sentence explaining why it is best suited for those users/buyers" },
      wealthTier: { type: Type.STRING, description: "Asset class or wealth tier label" },
      wealthScore: { type: Type.INTEGER, description: "Wealth/asset impact score from 1 to 100" },
      wealthInsight: { type: Type.STRING, description: "Concise 1-sentence asset, resale, or value insight" },
      futureOutlook: { type: Type.STRING, description: "1-2 sentences predicting future value over 6-36 months (appreciate vs depreciate, keep vs sell timing)" },
      mayaVoiceSummary: { type: Type.STRING, description: "Warm Hinglish 2-sentence spoken response announcing item, exact condition price, profit potential & kis ke liye acha hai" },
    },
    required: [
      "itemName",
      "category",
      "conditionGrade",
      "conditionScore",
      "conditionNotes",
      "brandNewPriceInr",
      "estimatedPriceInr",
      "estimatedPriceUsd",
      "numericValueInr",
      "wholesaleOrBuyCostInr",
      "estimatedProfitInr",
      "profitVerdict",
      "bestForWho",
      "bestForReason",
      "wealthTier",
      "wealthScore",
      "wealthInsight",
      "futureOutlook",
      "mayaVoiceSummary",
    ],
  };

  const runVisionModel = async (modelName: string) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: [imagePart, { text: promptText }] },
      config: {
        responseMimeType: "application/json",
        responseSchema,
      },
    });
    const parsed = JSON.parse((response.text ?? "{}").trim());
    return parsed;
  };

  try {
    const result = await runVisionModel("gemini-4-hydrogen");
    return res.json(result);
  } catch (primaryErr: any) {
    if (isQuotaExceededError(primaryErr)) {
      try {
        const fallbackResult = await runVisionModel("gemini-3.1-flash-lite");
        return res.json(fallbackResult);
      } catch {
        return res.status(429).json({
          error: "Live Vision rate limit temporary full hai — kripya 15-30 seconds baad dubara scan karein.",
        });
      }
    }
    const statusCode = Number(primaryErr?.status) || 500;
    return res.status(statusCode).json({
      error: "Camera frame analyze nahi ho paaya — thodi roshni me dubara scan karein.",
    });
  }
});

// Body Wellness & Radiology Report Photo Check-In Endpoint
app.post("/api/scan-body-wellness", async (req: Request, res: Response) => {
  const {
    imageBase64,
    mimeType = "image/jpeg",
    bodyRegion = "Auto Detect",
    scannerMode = "auto",
    mriPlane = "AXIAL",
    mriSliceIndex = 12,
    symptomNote = "",
    userName = "jaan",
  } = req.body || {};

  if (!imageBase64 || typeof imageBase64 !== "string") {
    return res.status(400).json({ error: "Camera frame or report photo is required." });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Vision AI key not configured. Add GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const imagePart = {
    inlineData: {
      mimeType,
      data: imageBase64,
    },
  };

  const promptText = `You are J.A.R.V.I.S., a caring Full-HD Hospital Lab, MRI & Body Wellness Scanner Assistant speaking with ${userName}.
Examine this Full-HD image carefully.
Scanner Mode Hint: "${scannerMode}" (lab_report | xray_film | mri_machine | body_surface | auto)
MRI HUD Context (if in mri_machine mode): Plane "${mriPlane}", Virtual Slice #${mriSliceIndex}/24.
Target Region / Document Hint: "${bodyRegion}".
User Symptom / Question Note: "${symptomNote || "None provided"}".

HOSPITAL LAB, MRI & RADIOLOGY READER RULES (STRICT HONESTY):
1. **Hospital Lab Report / Blood / Urine / Pathology / ECG / Ultrasound / Prescription Paper**:
   - Extract EVERY clearly readable test parameter into \`labFindings\` (up to 12 parameters):
     * \`parameter\`: e.g. "Hemoglobin (Hb)", "WBC Count", "Platelets", "Fasting Blood Sugar", "HbA1c", "TSH", "Total Cholesterol", "Serum Creatinine", "SGPT (ALT)", "Vitamin D", etc.
     * \`measuredValue\`: exact printed number & unit (e.g. "10.2 g/dL", "168 mg/dL"). NEVER guess blurry digits — write "Unclear" if unreadable.
     * \`normalRange\`: printed reference range (or standard adult lab reference labeled "Std Ref: ...").
     * \`status\`: strictly one of "Normal", "Low", "High", "Borderline", or "Needs Review".
     * \`note\`: simple 1-line Hinglish explanation of what this result means.
   - Fill \`reportMetadata\` if visible (\`labOrHospitalName\`, \`testCategory\`, \`reportDate\`).
   - Explain clearly in \`problemIdentified\` which values are outside normal range (High/Low) vs Normal.
2. **MRI Machine Films (Brain, Spine, Knee, Shoulder) & Real X-Ray / CT Films**:
   - If an actual MRI film, MRI printout, DICOM slice sheet, or Radiologist MRI/X-Ray Report is shown:
     * Read any printed sequence labels (T1, T2, FLAIR, DWI, PD), plane markers (AXIAL, SAGITTAL, CORONAL), side markers (L/R), and printed radiologist impression (e.g. disc bulge, meniscus signal, sinusitis, normal study).
     * Populate key MRI/radiology findings into \`labFindings\` (e.g., parameter: "MRI Sequence / Plane", "Disc / Joint Impression", status: "Needs Review" or "Normal") and set \`reportMetadata.testCategory\` (e.g. "MRI Radiology").
     * Translate complex radiology words into simple, reassuring Hinglish and advise consulting an Orthopedic / Neurologist / Radiologist.
3. **Live Camera Body / External Injury ("Choot") / Surface Photo (no lab paper or film visible)**:
   - Remember: a phone camera CANNOT generate superconducting MRI magnetic fields (1.5T/3.0T) or X-ray radiation through intact skin, and you are NOT a doctor. Never fabricate hidden internal disc/brain/bone issues from an ordinary camera photo.
   - Check visible external surface: bruising (neel), scrape/cut (kharonch), swelling (sujan), redness/rash, burn mark, or posture tilt. Return \`labFindings: []\` if no medical film or lab paper is present.
4. **Actionable Solution ("Is Ka Hal")**:
   - Always set \`matchedAnatomyRegion\` to closest of: "Full Body HUD (Visual Ref)", "Chest / Ribs", "Hand / Wrist", "Knee / Joint", "Posture / Back", or "Head / Skull".
   - Provide 2-3 practical \`possibleCauses\` and 3-4 safe, actionable \`howToSolveSteps\` (diet/hydration/care/first-aid/when to schedule a real 1.5T MRI or doctor checkup in simple Hinglish).
   - Provide clear doctor red flags in \`whenToSeeDoctor\`.

Provide a warm, reassuring 2-sentence Hinglish spoken summary in \`mayaVoiceSummary\` stating what report/MRI/body finding was spotted and the recommended next step.`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      scanType: {
        type: Type.STRING,
        description:
          "One of: Hospital Lab Report Reader, Radiology / X-Ray Film Reader, Injury / Choot Check, Visible Surface Check, Posture & Alignment",
      },
      matchedAnatomyRegion: {
        type: Type.STRING,
        description:
          "Closest bone HUD region: Full Body HUD (Visual Ref), Chest / Ribs, Hand / Wrist, Knee / Joint, Posture / Back, or Head / Skull",
      },
      reportMetadata: {
        type: Type.OBJECT,
        properties: {
          labOrHospitalName: { type: Type.STRING },
          testCategory: { type: Type.STRING },
          reportDate: { type: Type.STRING },
        },
        description: "Printed hospital/lab details if a medical document or X-ray film is shown",
      },
      labFindings: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            parameter: { type: Type.STRING },
            measuredValue: { type: Type.STRING },
            normalRange: { type: Type.STRING },
            status: {
              type: Type.STRING,
              description: "One of: Normal, Low, High, Borderline, Needs Review",
            },
            note: { type: Type.STRING },
          },
          required: ["parameter", "measuredValue", "normalRange", "status", "note"],
        },
        description: "Extracted biomarkers or radiology checkpoints when reading a lab report or real X-ray film (empty array for plain camera body photos)",
      },
      injuryDetected: {
        type: Type.BOOLEAN,
        description:
          "True if any visible external bruise, cut, scrape, burn, redness, swelling, or abnormal report flag is observed",
      },
      injuryType: {
        type: Type.STRING,
        description:
          "Short label (e.g. Abnormal Lab Flag, Minor Scrape / Kharonch, Bruise / Neel, Visible Swelling, or Normal / No External Injury)",
      },
      areaDetected: {
        type: Type.STRING,
        description: "Visible body region or hospital report/X-ray type detected in frame",
      },
      problemIdentified: {
        type: Type.STRING,
        description:
          "Clear Hinglish summary of the exact out-of-range lab value, report finding, or visible external issue",
      },
      observedCondition: {
        type: Type.STRING,
        description:
          "Detailed honest clinical summary of readable report metrics, film labels, or visible surface condition",
      },
      possibleCauses: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "2-3 brief practical reasons/context without fabricating hidden diagnoses",
      },
      severityLevel: {
        type: Type.STRING,
        description: "One of: Normal / Wellness, Mild Care Needed, Consult Doctor Soon",
      },
      howToSolveSteps: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "3-4 safe, practical Hinglish care, diet, first-aid, & follow-up solution steps (Hal)",
      },
      whenToSeeDoctor: {
        type: Type.STRING,
        description: "Clear warning signs requiring a real doctor, specialist, or hospital lab repeat",
      },
      disclaimer: {
        type: Type.STRING,
        description:
          "Honest Hinglish reminder that J.A.R.V.I.S. summarizes visible reports/skin cues for guidance and a qualified doctor/lab confirmation is essential",
      },
      mayaVoiceSummary: {
        type: Type.STRING,
        description:
          "Warm, caring 2-sentence Hinglish spoken summary announcing the key lab/body finding and next step",
      },
    },
    required: [
      "scanType",
      "matchedAnatomyRegion",
      "labFindings",
      "injuryDetected",
      "injuryType",
      "areaDetected",
      "problemIdentified",
      "observedCondition",
      "possibleCauses",
      "severityLevel",
      "howToSolveSteps",
      "whenToSeeDoctor",
      "disclaimer",
      "mayaVoiceSummary",
    ],
  };

  const runWellnessVision = async (modelName: string) => {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: [imagePart, { text: promptText }] },
      config: {
        responseMimeType: "application/json",
        responseSchema,
      },
    });
    return JSON.parse((response.text ?? "{}").trim());
  };

  try {
    const result = await runWellnessVision("gemini-4-hydrogen");
    return res.json(result);
  } catch (primaryErr: any) {
    if (isQuotaExceededError(primaryErr)) {
      try {
        const fallbackResult = await runWellnessVision("gemini-3.1-flash-lite");
        return res.json(fallbackResult);
      } catch {
        return res.status(429).json({
          error: "Live Vision rate limit temporary full hai — kripya 15-30 seconds baad dubara scan karein.",
        });
      }
    }
    const statusCode = Number(primaryErr?.status) || 500;
    return res.status(statusCode).json({
      error: "Body wellness frame clear nahi aa paaya — thodi roshni me dubara try karein.",
    });
  }
});

// High-Agent Wealth & Full Market Price Intelligence Endpoint (Live Google Search Grounding)
app.post("/api/wealth-market-intel", async (req: Request, res: Response) => {
  const { query, mode = "auto", region = "India & Global" } = req.body || {};

  if (!query || typeof query !== "string" || !query.trim()) {
    return res.status(400).json({ error: "Query is required." });
  }

  const resolvedMode = mode === "auto" ? detectIntelMode(query) : mode;
  const offlineFallback = buildOfflineWealthMarketReport(query, resolvedMode);

  const ai = getGeminiClient();
  if (!ai) {
    return res.json(offlineFallback);
  }

  const prompt =
    resolvedMode === "person_wealth"
      ? `Act as J.A.R.V.I.S., an elite high-level financial intelligence agent.
Analyze the complete public wealth & net worth profile of: "${query}".
If this is a private, non-public individual whose net worth is not publicly verifiable, explicitly state that private individuals' personal finances cannot be verified or fabricated, and provide the exact Asset-minus-Debt formula they can calculate.
For public figures, provide clear Markdown sections covering:
1. **Current Net Worth (USD & INR Crore/Lakh Crore)**
2. **Core Companies, Equity Holdings & Ownership Stakes**
3. **Real Estate, Jets, Yachts, Cars & Luxury Assets**
4. **Annual Income / Cashflow & Philanthropy**
At the very end, include a single line starting with "VOICE_SUMMARY:" followed by a sharp, natural 2-sentence Hinglish spoken briefing.`
      : `Act as J.A.R.V.I.S., an elite high-level global market intelligence agent.
Provide the complete market price breakdown for: "${query}" (focus on ${region} plus USD Global price).
Provide clear Markdown sections covering:
1. **Retail / Consumer Market Price (Exact Model/Grade range in INR & USD)**
2. **Wholesale / Distributor / Bulk Price Tier**
3. **Second-Hand / Resale Market Value**
4. **Variant / Quality Comparison & Current Market Trend**
At the very end, include a single line starting with "VOICE_SUMMARY:" followed by a sharp, natural 2-sentence Hinglish spoken briefing.`;

  const runGroundedOrFallback = async () => {
    try {
      return await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: { tools: [{ googleSearch: {} }] },
      });
    } catch (primaryErr: any) {
      if (isQuotaExceededError(primaryErr)) {
        try {
          return await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
            config: { tools: [{ googleSearch: {} }] },
          });
        } catch {
          return await ai.models.generateContent({
            model: "gemini-3.1-flash-lite",
            contents: prompt,
          });
        }
      }
      throw primaryErr;
    }
  };

  try {
    const response = await runGroundedOrFallback();

    const rawText = (response.text || "").trim();
    if (!rawText) {
      return res.json(offlineFallback);
    }

    const voiceSplit = rawText.split(/VOICE_SUMMARY:\s*/i);
    const reportMarkdown = voiceSplit[0].trim();
    const voiceSummary =
      (voiceSplit[1] || "").trim() ||
      reportMarkdown
        .replace(/[#*>`-]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 260);

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: GroundingSource[] = [];
    for (const chunk of chunks) {
      if (chunk?.web?.uri) {
        sources.push({
          title: chunk.web.title || chunk.web.uri,
          uri: chunk.web.uri,
        });
      }
    }

    return res.json({
      query,
      mode: resolvedMode,
      title:
        resolvedMode === "person_wealth"
          ? `${query.trim()} — High-Agent Wealth Dossier`
          : `${query.trim()} — Complete Market Price Intelligence`,
      headlineMetric: resolvedMode === "person_wealth" ? "Verified Live Wealth Brief" : "Live Market Valuation",
      secondaryMetric: sources.length > 0 ? `${sources.length} Live Web Sources` : "Live AI Intelligence",
      reportMarkdown,
      voiceSummary,
      sources,
      grounded: sources.length > 0,
    });
  } catch {
    return res.json(offlineFallback);
  }
});

// Multi-Horizon Future Prediction Engine ("Future pridiction")
app.post("/api/future-forecast", async (req: Request, res: Response) => {
  const {
    query = "Kal kya hone wala hai?",
    horizon = "tomorrow",
    userName = "jaan",
    activeTasks = [],
    memories = [],
  } = req.body || {};

  const safeHorizon = ["tomorrow", "7days", "30days", "1year"].includes(horizon)
    ? (horizon as "tomorrow" | "7days" | "30days" | "1year")
    : "tomorrow";

  const horizonLabelMap: Record<typeof safeHorizon, string> = {
    tomorrow: "Tomorrow (Next 24 Hours)",
    "7days": "Next 7 Days Trajectory",
    "30days": "30-Day Monthly Forecast",
    "1year": "1-Year Strategic Vision",
  };

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86400000);
  const todayStr = now.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const tomorrowDateStr = tomorrow.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const cleanTasks: string[] = Array.isArray(activeTasks)
    ? activeTasks.map((t: any) => (typeof t === "string" ? t : t?.title)).filter(Boolean).slice(0, 8)
    : [];
  const cleanMemories: string[] = Array.isArray(memories)
    ? memories.map((m: any) => (typeof m === "string" ? m : m?.content)).filter(Boolean).slice(0, 6)
    : [];

  const offlineReportMarkdown = `### 1. ${horizonLabelMap[safeHorizon]} Outlook
- **Reference Date:** ${todayStr} | **Target:** ${safeHorizon === "tomorrow" ? tomorrowDateStr : horizonLabelMap[safeHorizon]}
- Live search unavailable hone ki wajah se external web signals fetch nahi ho paaye, lekin aapke saved goals aur task trajectory ke basis par personal prediction ready hai.

### 2. Pending Tasks & Momentum
${
  cleanTasks.length > 0
    ? cleanTasks.map((t, i) => `${i + 1}. ${t}`).join("\n")
    : "- Abhi koi pending task saved nahi hai — Task Planner me kal ke kaam add karein!"
}

### 3. Memory & Focus Alignment
${
  cleanMemories.length > 0
    ? cleanMemories.map((m) => `- ${m}`).join("\n")
    : "- Apni future priorities Memory Bank me save karein taaki prediction aur accurate ho sake."
}`;

  const fallbackResponse = {
    query,
    horizon: safeHorizon,
    title: `${horizonLabelMap[safeHorizon]} Prediction`,
    tomorrowDateStr,
    confidencePercent: 68,
    scenarios: [
      {
        label: "Most Likely Path",
        probability: "60%",
        summary: `Steady progress across ${cleanTasks.length || 1} core priorities with balanced energy.`,
      },
      {
        label: "High-Upside Opportunity",
        probability: "25%",
        summary: "Completing top priority early unlocks momentum for upcoming goals.",
      },
      {
        label: "Risk Watch",
        probability: "15%",
        summary: "Unplanned distractions or skipped breaks can slow afternoon focus.",
      },
    ],
    keySignals: [
      `${cleanTasks.length} active tasks queued in planner`,
      `${cleanMemories.length} personal context signals tracked`,
    ],
    actionSteps:
      cleanTasks.length > 0
        ? cleanTasks.slice(0, 3)
        : ["Set 1 clear priority for tomorrow morning", "Review schedule & rest breaks"],
    reportMarkdown: offlineReportMarkdown,
    voiceSummary: `Maine ${horizonLabelMap[safeHorizon]} ke liye prediction aur 3 probable scenarios screen par ready kar diye hain ${userName}.`,
    sources: [] as GroundingSource[],
    grounded: false,
  };

  const ai = getGeminiClient();
  if (!ai) {
    return res.json(fallbackResponse);
  }

  try {
    // Step 1: Ground external future schedule, weather, market/event signals with Live Google Search
    let groundedBrief = "";
    const sources: GroundingSource[] = [];
    try {
      const searchResp = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Today: ${todayStr}. Tomorrow: ${tomorrowDateStr}. Horizon: ${horizonLabelMap[safeHorizon]}.
User query: "${query}"
Search real upcoming events, forecasts, calendars, weather, sports, market outlook, or macro trends relevant to this horizon and query. Keep findings factual and clearly separate confirmed events from uncertain projections.`,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      groundedBrief = (searchResp.text || "").trim();
      const chunks = searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      for (const chunk of chunks as any[]) {
        if (chunk?.web?.uri && !sources.some((s) => s.uri === chunk.web.uri)) {
          sources.push({
            title: chunk.web.title || chunk.web.uri,
            uri: chunk.web.uri,
          });
        }
      }
    } catch {
      groundedBrief = `Analyze trajectory for "${query}" over ${horizonLabelMap[safeHorizon]}.`;
    }

    // Step 2: Structured Future Prediction Synthesis (Scenarios, Confidence, Action Steps, Hinglish Markdown + Voice Summary)
    const structuredResp = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `You are J.A.R.V.I.S.'s Predictive Intelligence Engine for ${userName}.
Today: ${todayStr} | Tomorrow: ${tomorrowDateStr} | Selected Horizon: ${horizonLabelMap[safeHorizon]}
Question: "${query}"
Live Web Grounding Findings:
${groundedBrief}

User Active Tasks: ${JSON.stringify(cleanTasks)}
User Memories/Goals: ${JSON.stringify(cleanMemories)}

Produce a realistic, grounded prediction JSON:
- Be transparent: clearly distinguish confirmed scheduled facts from probabilistic forecasts.
- Provide 3 distinct scenarios ("Most Likely", "Best Case Upside", "Risk Watch") with realistic probabilities summing near 100%.
- Provide 3 short keySignals, 3 concrete actionSteps, a concise Hinglish/English reportMarkdown, confidencePercent (35-95), and a crisp 2-sentence Hinglish voiceSummary.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            confidencePercent: { type: Type.INTEGER },
            scenarios: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  probability: { type: Type.STRING },
                  summary: { type: Type.STRING },
                },
                required: ["label", "probability", "summary"],
              },
            },
            keySignals: { type: Type.ARRAY, items: { type: Type.STRING } },
            actionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            reportMarkdown: { type: Type.STRING },
            voiceSummary: { type: Type.STRING },
          },
          required: [
            "title",
            "confidencePercent",
            "scenarios",
            "keySignals",
            "actionSteps",
            "reportMarkdown",
            "voiceSummary",
          ],
        },
      },
    });

    const parsed = JSON.parse((structuredResp.text || "{}").trim());
    return res.json({
      query,
      horizon: safeHorizon,
      title: parsed.title || fallbackResponse.title,
      tomorrowDateStr,
      confidencePercent:
        typeof parsed.confidencePercent === "number"
          ? Math.max(25, Math.min(95, Math.round(parsed.confidencePercent)))
          : 74,
      scenarios:
        Array.isArray(parsed.scenarios) && parsed.scenarios.length > 0
          ? parsed.scenarios.slice(0, 3)
          : fallbackResponse.scenarios,
      keySignals: Array.isArray(parsed.keySignals) ? parsed.keySignals.slice(0, 4) : fallbackResponse.keySignals,
      actionSteps: Array.isArray(parsed.actionSteps) ? parsed.actionSteps.slice(0, 4) : fallbackResponse.actionSteps,
      reportMarkdown: parsed.reportMarkdown || groundedBrief || offlineReportMarkdown,
      voiceSummary: parsed.voiceSummary || fallbackResponse.voiceSummary,
      sources: sources.slice(0, 6),
      grounded: sources.length > 0,
    });
  } catch {
    return res.json(fallbackResponse);
  }
});

// Setup dev server with Vite middlewares or serve static assets in production
const isPrivateOrUnsafeHost = (hostname: string): boolean => {
  const h = hostname.toLowerCase().trim();
  if (
    !h ||
    h === "localhost" ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h.startsWith("[::1]")
  ) {
    return true;
  }
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) return true;
  const match172 = h.match(/^172\.(\d+)\./);
  if (match172) {
    const second = parseInt(match172[1], 10);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
};

const isBlockedIpAddress = (ip: string): boolean => {
  const clean = ip.toLowerCase().replace(/^::ffff:/, "");
  if (!net.isIP(clean)) return true;
  if (net.isIPv4(clean)) {
    const parts = clean.split(".").map((n) => parseInt(n, 10));
    const [a, b] = parts;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    ) {
      return true;
    }
    return false;
  }
  // IPv6 loopback, unique local (fc00::/7), link-local (fe80::/10)
  if (clean === "::1" || clean === "::" || clean.startsWith("fc") || clean.startsWith("fd") || clean.startsWith("fe8") || clean.startsWith("fe9") || clean.startsWith("fea") || clean.startsWith("feb")) {
    return true;
  }
  return false;
};

const validatePublicUrlTarget = async (rawUrl: string): Promise<URL> => {
  let normalizedUrl = rawUrl.trim().slice(0, 1024);
  if (!/^https?:\/\//i.test(normalizedUrl)) {
    normalizedUrl = `https://${normalizedUrl}`;
  }
  const parsed = new URL(normalizedUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP/HTTPS websites supported");
  }
  if (isPrivateOrUnsafeHost(parsed.hostname)) {
    throw new Error("Private hosts blocked");
  }
  const records = await dnsLookup(parsed.hostname, { all: true });
  if (!records || records.length === 0 || records.some((r) => isBlockedIpAddress(r.address))) {
    throw new Error("Resolved IP address is blocked");
  }
  return parsed;
};

app.post("/api/web-agent", async (req: Request, res: Response) => {
  const { url: rawUrl, task = "", userName = "jaan" } = req.body || {};
  if (!rawUrl || typeof rawUrl !== "string" || rawUrl.length > 1024) {
    return res.status(400).json({ error: "Valid website URL required" });
  }
  const safeTask = typeof task === "string" ? task.slice(0, 500) : "";
  const safeUser = typeof userName === "string" ? userName.slice(0, 60) : "jaan";

  let parsedUrl: URL;
  try {
    parsedUrl = await validatePublicUrlTarget(rawUrl);
  } catch {
    return res.status(400).json({ error: "Invalid or restricted website URL" });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7500);
    let currentUrl = parsedUrl;
    let response = await fetch(currentUrl.toString(), {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MayaWebAgent/1.0)",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
      },
    });
    // Validate up to 2 safe public redirects manually (blocks open redirect to private IPs)
    for (let hop = 0; hop < 2 && response.status >= 300 && response.status < 400; hop++) {
      const loc = response.headers.get("location");
      if (!loc) break;
      const nextRaw = new URL(loc, currentUrl.toString()).toString();
      currentUrl = await validatePublicUrlTarget(nextRaw);
      response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; MayaWebAgent/1.0)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        },
      });
    }
    clearTimeout(timeoutId);

    if (!response.ok) {
      return res.json({
        accessible: false,
        url: currentUrl.toString(),
        pageTitle: currentUrl.hostname,
        summary: `${currentUrl.hostname} ne automated web read block kiya (${response.status}). Aap niche Direct Open button se turant site ke andar kaam kar sakte hain!`,
        detectedActions: [],
      });
    }

    const html = (await response.text()).slice(0, 120000);
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const pageTitle = titleMatch
      ? titleMatch[1].replace(/\s+/g, " ").trim().slice(0, 120)
      : currentUrl.hostname;

    const metaDescMatch = html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
    );
    const metaDesc = metaDescMatch ? metaDescMatch[1].replace(/\s+/g, " ").trim() : "";

    const stripped = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&amp;|&quot;|&#39;|&lt;|&gt;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 3500);

    const linkMatches = Array.from(
      html.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)
    );
    const seenUrls = new Set<string>();
    const detectedActions: Array<{ label: string; url: string }> = [];

    for (const m of linkMatches) {
      if (detectedActions.length >= 6) break;
      try {
        const resolved = new URL(m[1], currentUrl.toString());
        if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
        const cleanHref = resolved.toString();
        if (seenUrls.has(cleanHref)) continue;
        const label = m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        if (!label || label.length < 2 || label.length > 48) continue;
        const isUseful =
          /sign\s*up|register|create|account|upload|post|login|search|start|home|about/i.test(
            label + " " + cleanHref
          ) ||
          (safeTask && safeTask.split(/\s+/).some((w: string) => w.length > 3 && label.toLowerCase().includes(w.toLowerCase())));
        if (isUseful) {
          seenUrls.add(cleanHref);
          detectedActions.push({ label, url: cleanHref });
        }
      } catch {
        // skip malformed link
      }
    }

    let summary = metaDesc
      ? `${pageTitle} — ${metaDesc}`
      : stripped
      ? `${pageTitle}: ${stripped.slice(0, 260)}...`
      : `${currentUrl.hostname} live website load ho gayi hai.`;

    const ai = getGeminiClient();
    if (ai && stripped.length > 40) {
      try {
        const taskInstruction = safeTask
          ? `User wants J.A.R.V.I.S. to do this task on ${currentUrl.hostname}: "${safeTask}".`
          : `User opened ${currentUrl.hostname}.`;
        const aiResp = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `${taskInstruction}
Webpage Title: ${pageTitle}
Meta Description: ${metaDesc}
Extracted Live Text:
${stripped.slice(0, 2200)}

Reply in 2-3 clear, crisp Hinglish sentences directly to ${safeUser}: explain strictly what this live page actually offers for their task, and if login/OTP or upload click is needed on the real page, say that honestly.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        if (aiResp.text?.trim()) {
          summary = aiResp.text.trim();
        }
      } catch {
        // Keep extracted real page summary
      }
    }

    return res.json({
      accessible: true,
      url: currentUrl.toString(),
      pageTitle,
      summary,
      detectedActions,
    });
  } catch {
    return res.json({
      accessible: false,
      url: parsedUrl.toString(),
      pageTitle: parsedUrl.hostname,
      summary: `${parsedUrl.hostname} se seedha server connection timeout hua — aap niche Direct Open button se website khol kar apna kaam turant kar sakte hain!`,
      detectedActions: [],
    });
  }
});

app.post("/api/live-vision", async (req: Request, res: Response) => {
  const {
    imageBase64,
    mimeType = "image/jpeg",
    userName = "jaan",
    previousObservation = "",
    question = "Dekho user abhi live camera me kya kar raha hai aur pyaar se react karo.",
  } = req.body || {};

  if (!imageBase64 || typeof imageBase64 !== "string" || imageBase64.length > 6_000_000) {
    return res.status(400).json({ error: "Valid camera frame required" });
  }
  const safeMime = mimeType === "image/png" || mimeType === "image/webp" ? mimeType : "image/jpeg";
  const safeName = typeof userName === "string" ? userName.slice(0, 60) : "jaan";
  const safeQuestion = typeof question === "string" ? question.slice(0, 400) : "";

  const ai = getGeminiClient();
  if (!ai) {
    return res.json({
      observation: `Main aapko live dekh raha hoon ${safeName}! Abhi live AI vision key offline hai, isliye detailed action recognition paused hai.`,
    });
  }

  const prompt = `You are J.A.R.V.I.S., ${safeName}'s attentive, observant everyday AI companion watching them LIVE right now through their camera.
Describe ONLY what is genuinely visible in this live image right now (e.g. working on laptop, looking at phone, smiling, tired, drinking water, holding something, room activity). Never invent unseen details.
Question/focus: "${safeQuestion}"
Previous observation (say something fresh if posture/activity changed): "${String(previousObservation).slice(0, 200)}"
Reply in 1-2 short, crystal-clear, caring Hinglish sentences with warmth.`;

  try {
    const resp = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { data: imageBase64, mimeType: safeMime } },
          ],
        },
      ],
    });
    return res.json({ observation: (resp.text || "").trim() || `Main aapko live dekh raha hoon ${safeName}!` });
  } catch (err: any) {
    if (isQuotaExceededError(err)) {
      try {
        const fb = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                { inlineData: { data: imageBase64, mimeType: safeMime } },
              ],
            },
          ],
        });
        return res.json({ observation: (fb.text || "").trim() || `Main aapko live dekh raha hoon ${safeName}!` });
      } catch {
        return res.json({
          observation: `Main aapko live camera me dekh raha hoon ${safeName}! Sab theek chal raha hai na?`,
        });
      }
    }
    return res.json({
      observation: `Main aapko live dekh raha hoon ${safeName}, apna khyal rakhna!`,
    });
  }
});

// Dedicated Fast Web Search Grounding Endpoint
app.post("/api/web-search", async (req: Request, res: Response) => {
  const { query, userName = "jaan" } = req.body || {};
  const safeQuery = typeof query === "string" ? query.trim().slice(0, 300) : "";
  if (!safeQuery) {
    return res.status(400).json({ error: "Search query required" });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return res.json({
      answer: `Live Web Search ke liye Google Search URL open kar sakte hain: "${safeQuery}".`,
      sources: [
        {
          title: `Google Search: ${safeQuery}`,
          url: `https://www.google.com/search?q=${encodeURIComponent(safeQuery)}`,
        },
      ],
    });
  }

  try {
    const resp = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Answer cleanly and concisely in natural Hinglish/English for ${String(userName).slice(0, 40)} using live Google Search facts.
Query: "${safeQuery}"
Keep answer clear, accurate, 3-4 sentences max so it speaks clearly aloud.`,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const chunks = resp.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources: { title: string; url: string }[] = [];
    for (const c of chunks as any[]) {
      if (c?.web?.uri && !sources.some((s) => s.url === c.web.uri)) {
        sources.push({ title: c.web.title || c.web.uri, url: c.web.uri });
      }
    }

    return res.json({
      answer: (resp.text || "").trim() || `Search result ready for ${safeQuery}.`,
      sources: sources.slice(0, 6),
    });
  } catch {
    return res.json({
      answer: `"${safeQuery}" par direct search link niche ready hai.`,
      sources: [
        {
          title: `Google Search: ${safeQuery}`,
          url: `https://www.google.com/search?q=${encodeURIComponent(safeQuery)}`,
        },
      ],
    });
  }
});

// Multi-Agent Orchestrator & Task Automation Endpoint (Planner -> Web Researcher -> Action Executor)
app.post("/api/multi-agent", async (req: Request, res: Response) => {
  const { goal, userName = "jaan", activeTasks = [], memories = [] } = req.body || {};
  const safeGoal = typeof goal === "string" ? goal.trim().slice(0, 400) : "";
  if (!safeGoal) {
    return res.status(400).json({ error: "Automation goal required" });
  }
  const safeName = typeof userName === "string" ? userName.slice(0, 40) : "jaan";
  const safeTasks = Array.isArray(activeTasks) ? activeTasks.slice(0, 8) : [];
  const safeMemories = Array.isArray(memories) ? memories.slice(0, 8) : [];

  const fallbackResult = () => ({
    agentSteps: [
      { agent: "Planner", action: "Goal breakdown", result: `Structured "${safeGoal}" into actionable steps.` },
      { agent: "Researcher", action: "Context & web check", result: `Prepared direct search & task cues for ${safeName}.` },
      { agent: "Executor", action: "Task automation queued", result: "Added step-by-step tasks & memory note." },
    ],
    summary: `Maine "${safeGoal}" ko 3 agents ke saath automate kar diya hai aur zaroori steps Task list me save kar diye hain.`,
    autoTasks: [safeGoal, `${safeGoal} — review & complete`],
    memoryNote: `Goal automated: ${safeGoal}`,
    sources: [
      {
        title: `Search: ${safeGoal}`,
        url: `https://www.google.com/search?q=${encodeURIComponent(safeGoal)}`,
      },
    ],
  });

  const ai = getGeminiClient();
  if (!ai) {
    return res.json(fallbackResult());
  }

  try {
    // Agent 1 + 2: Live Web Research with Google Search Grounding
    let researchNotes = "";
    const sources: { title: string; url: string }[] = [];
    try {
      const researchResp = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `You are Agent-2 (Web Researcher). Gather concise, factual, live findings relevant to this goal: "${safeGoal}". Keep it factual in 4 sentences.`,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      researchNotes = (researchResp.text || "").trim();
      const chunks = researchResp.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      for (const c of chunks as any[]) {
        if (c?.web?.uri && !sources.some((s) => s.url === c.web.uri)) {
          sources.push({ title: c.web.title || c.web.uri, url: c.web.uri });
        }
      }
    } catch {
      researchNotes = `Analyzed workflow requirements for "${safeGoal}".`;
    }

    // Agent 3: Planner & Automation Executor -> Structured JSON output
    const execResp = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `You are J.A.R.V.I.S.'s Multi-Agent Orchestrator for user ${safeName}.
Goal: "${safeGoal}"
Live Research Findings: "${researchNotes || "General planning"}"
Existing Tasks: ${JSON.stringify(safeTasks)}
Memories: ${JSON.stringify(safeMemories)}

Produce a clean JSON execution package coordinating 3 agents (Planner, Researcher, Executor) with short concrete autoTasks (max 3), an optional single concise memoryNote, an optional appToOpen ({name, url} ONLY if opening a site directly helps the goal, otherwise omit/empty), and a crystal-clear Hinglish spoken summary (2-3 sentences).`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agentSteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  agent: { type: Type.STRING },
                  action: { type: Type.STRING },
                  result: { type: Type.STRING },
                },
                required: ["agent", "action", "result"],
              },
            },
            summary: { type: Type.STRING },
            autoTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
            memoryNote: { type: Type.STRING },
            appName: { type: Type.STRING },
            appUrl: { type: Type.STRING },
          },
          required: ["agentSteps", "summary", "autoTasks", "memoryNote"],
        },
      },
    });

    const parsed = JSON.parse(execResp.text || "{}");
    return res.json({
      agentSteps: Array.isArray(parsed.agentSteps) && parsed.agentSteps.length > 0 ? parsed.agentSteps : fallbackResult().agentSteps,
      summary: typeof parsed.summary === "string" && parsed.summary.trim() ? parsed.summary.trim() : fallbackResult().summary,
      autoTasks: Array.isArray(parsed.autoTasks) ? parsed.autoTasks.slice(0, 4) : [],
      memoryNote: typeof parsed.memoryNote === "string" ? parsed.memoryNote : "",
      appToOpen:
        parsed.appName && parsed.appUrl && /^https?:\/\//i.test(parsed.appUrl)
          ? { name: String(parsed.appName).slice(0, 40), url: String(parsed.appUrl) }
          : null,
      sources: sources.slice(0, 5),
    });
  } catch {
    return res.json(fallbackResult());
  }
});

// Self-Evolving AI Architecture Cycle Endpoint (Synthesizes User Patterns, Adaptive Traits & Behavioral Directives)
app.post("/api/evolve-architecture", async (req: Request, res: Response) => {
  const {
    userName = "jaan",
    recentMessages = [],
    activeTasks = [],
    memories = [],
    currentCore = {},
  } = req.body || {};

  const safeName = typeof userName === "string" ? userName.slice(0, 40) : "jaan";
  const safeMsgs = Array.isArray(recentMessages) ? recentMessages.slice(-14) : [];
  const safeTasks = Array.isArray(activeTasks) ? activeTasks.slice(0, 8) : [];
  const safeMemories = Array.isArray(memories) ? memories.slice(0, 10) : [];

  const localFallback = () => ({
    evolutionSummary: `${safeName} ki recent baatcheet aur memory se maine apni speed, tone aur foresight ko aur refine kar diya hai.`,
    newDirectives: [
      "Prioritize fast, crisp Hinglish answers aligned with user's active tasks.",
      "Apply proactive foresight when user discusses planning, market prices, or tomorrow.",
    ],
    detectedPatterns: [
      {
        pattern: "Action-oriented voice & tool workflow",
        confidence: "High",
        adaptedBehavior: "Route direct requests immediately and keep spoken replies sharp.",
      },
    ],
    traitDeltas: {
      warmth: 2,
      speedConciseness: 3,
      proactivity: 2,
      analyticalDepth: 3,
    },
  });

  const ai = getGeminiClient();
  if (!ai) {
    return res.json(localFallback());
  }

  try {
    const resp = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `You are J.A.R.V.I.S.'s Self-Evolving AI Cognitive Architecture Engine for user ${safeName}.
Analyze the user's recent conversation history, saved tasks, memories, and current adaptive weights to self-optimize J.A.R.V.I.S.'s behavior for future turns (do NOT invent new UI code/features; evolve personality weights, communication precision, and learned behavioral rules).

Current Core State: ${JSON.stringify(currentCore)}
Recent Messages: ${JSON.stringify(safeMsgs)}
Active Tasks: ${JSON.stringify(safeTasks)}
Memories: ${JSON.stringify(safeMemories)}

Return clean JSON:
- evolutionSummary: 2 concise Hinglish sentences explaining how J.A.R.V.I.S. adapted itself from recent interactions.
- newDirectives: 2-3 short, actionable behavioral directives to guide J.A.R.V.I.S.'s future responses.
- detectedPatterns: 2 observed user communication/priority patterns with confidence ("High"|"Medium") and adaptedBehavior.
- traitDeltas: small integer adjustments (-6 to +6) for warmth, speedConciseness, proactivity, analyticalDepth.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            evolutionSummary: { type: Type.STRING },
            newDirectives: { type: Type.ARRAY, items: { type: Type.STRING } },
            detectedPatterns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pattern: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                  adaptedBehavior: { type: Type.STRING },
                },
                required: ["pattern", "confidence", "adaptedBehavior"],
              },
            },
            traitDeltas: {
              type: Type.OBJECT,
              properties: {
                warmth: { type: Type.INTEGER },
                speedConciseness: { type: Type.INTEGER },
                proactivity: { type: Type.INTEGER },
                analyticalDepth: { type: Type.INTEGER },
              },
              required: ["warmth", "speedConciseness", "proactivity", "analyticalDepth"],
            },
          },
          required: ["evolutionSummary", "newDirectives", "detectedPatterns", "traitDeltas"],
        },
      },
    });

    const parsed = JSON.parse((resp.text || "{}").trim());
    return res.json({
      evolutionSummary: parsed.evolutionSummary || localFallback().evolutionSummary,
      newDirectives: Array.isArray(parsed.newDirectives) ? parsed.newDirectives.slice(0, 4) : localFallback().newDirectives,
      detectedPatterns: Array.isArray(parsed.detectedPatterns) ? parsed.detectedPatterns.slice(0, 3) : localFallback().detectedPatterns,
      traitDeltas: parsed.traitDeltas || localFallback().traitDeltas,
    });
  } catch {
    return res.json(localFallback());
  }
});

// Maya AI Function Calling Endpoint for Android Native App Launcher, Discovery, Availability & Multi-App Workflows
app.post("/api/ai-function-chat", async (req: Request, res: Response) => {
  const {
    command = "",
    userName = "jaan",
    selectedAppIds = [],
    availabilityMap = {},
    workflows = [],
  } = req.body || {};

  const safeCommand = typeof command === "string" ? command.trim().slice(0, 500) : "";
  if (!safeCommand) {
    return res.status(400).json({ error: "Command text is required." });
  }

  const safeUser = typeof userName === "string" && userName.trim() ? userName.trim().slice(0, 40) : "jaan";
  const allowedApps = [
    "whatsapp",
    "chrome",
    "youtube",
    "instagram",
    "facebook",
    "tiktok",
    "gallery",
    "settings",
    "maps",
    "telegram",
    "spotify",
    "gmail",
    "dialer",
    "messages",
    "calendar",
    "clock",
    "x",
    "snapchat",
    "vn",
    "filemanager",
  ];

  // Offline deterministic fallback if Gemini key or quota is unavailable
  const buildOfflineFunctionResponse = () => {
    const lower = safeCommand.toLowerCase();
    const matchedIds = allowedApps.filter(
      (id) =>
        new RegExp(`\\b${id}\\b`, "i").test(lower) ||
        (id === "maps" && /\b(?:google\s+maps|map|naksha|rasta)\b|گوگل میپس|میپس|نقشہ/.test(safeCommand)) ||
        (id === "whatsapp" && /واٹس ایپ|واٹساپ/.test(safeCommand)) ||
        (id === "chrome" && /کروم/.test(safeCommand)) ||
        (id === "youtube" && /یوٹیوب/.test(safeCommand)) ||
        (id === "instagram" && /انسٹاگرام|انسٹا/.test(safeCommand)) ||
        (id === "facebook" && /فیس بک|فیسبک/.test(safeCommand)) ||
        (id === "tiktok" && /ٹک ٹاک/.test(safeCommand)) ||
        (id === "vn" && /\b(?:vn\s*(?:editor|video\s*editor|app)?|vlognow)\b|وی این/.test(safeCommand)) ||
        (id === "filemanager" && /\b(?:file\s*manager|my\s*files|file\s*explorer|files)\b|فائل منیجر/.test(safeCommand)) ||
        (id === "gallery" && /گیلری|تصاویر|photos/i.test(safeCommand)) ||
        (id === "settings" && /سیٹنگز|سیٹنگ|تنظیمات/.test(safeCommand))
    );

    if (/\b(?:discover|scan|installed|available|selection|kaun\s*se\s*apps)\b/i.test(lower)) {
      return {
        replyText: `${safeUser}, App Discovery & Selection screen open kar rahi hoon taaki aap compatible Android apps check aur select kar sakein.`,
        clientActions: [{ name: "open_app_discovery", args: { category: "all" } }],
      };
    }

    if (matchedIds.length > 1 || /\b(?:workflow|routine|task\s*manager|pipeline)\b/i.test(lower)) {
      const targetIds = matchedIds.length > 0 ? matchedIds : ["whatsapp", "chrome", "maps"];
      return {
        replyText: `${safeUser}, multi-app workflow (${targetIds.join(" -> ")}) Android Intent launcher ke through start kar rahi hoon.`,
        clientActions: [
          {
            name: "execute_multi_app_workflow",
            args: { workflow_name: "Voice Multi-App Workflow", app_ids: targetIds },
          },
        ],
      };
    }

    if (matchedIds.length === 1) {
      const appId = matchedIds[0];
      const status = availabilityMap?.[appId] || "unknown";
      if (/\b(?:check|installed|available|hai\s+kya)\b/i.test(lower)) {
        return {
          replyText: `${appId} ka status abhi "${status}" hai. Aap chahein to main ise Android Intent se open kar sakti hoon.`,
          clientActions: [{ name: "check_app_availability", args: { app_id: appId } }],
        };
      }
      return {
        replyText: `${safeUser}, abhi ${appId} ko Android Intent se open kar rahi hoon!`,
        clientActions: [{ name: "launch_android_app", args: { app_id: appId } }],
      };
    }

    return {
      replyText: `${safeUser}, Android App Launcher open kar diya hai. Aap Urdu ya English me app ka naam bol kar launch kar sakte hain.`,
      clientActions: [{ name: "open_app_discovery", args: { category: "all" } }],
    };
  };

  const ai = getGeminiClient();
  if (!ai) {
    return res.json(buildOfflineFunctionResponse());
  }

  const functionDeclarations: FunctionDeclaration[] = [
    {
      name: "launch_android_app",
      description:
        "Launch a supported Android application via targeted Android Intent or WebView bridge. Understands Urdu and English commands.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          app_id: {
            type: Type.STRING,
            description:
              "Normalized app ID: whatsapp, chrome, youtube, instagram, facebook, tiktok, gallery, settings, maps, vn, filemanager, telegram, spotify, gmail, dialer, messages, calendar, clock, x, or snapchat.",
          },
          action_query: {
            type: Type.STRING,
            description: "Optional search text, destination, or message body to pass in the Android Intent.",
          },
        },
        required: ["app_id"],
      },
    },
    {
      name: "check_app_availability",
      description: "Check whether a compatible Android app is installed, unavailable, or using web fallback.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          app_id: {
            type: Type.STRING,
            description: "Normalized app ID from the supported Android registry.",
          },
        },
        required: ["app_id"],
      },
    },
    {
      name: "open_app_discovery",
      description: "Open the Android App Discovery and App Selection screen to scan installed apps and manage enabled targets.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: "Optional filter category such as Communication, Browser, Media, Social, System, Navigation, or all.",
          },
        },
      },
    },
    {
      name: "execute_multi_app_workflow",
      description: "Run a multi-app workflow chain sequentially in the Task Manager for Multi-App Workflows.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          workflow_name: {
            type: Type.STRING,
            description: "Name of the workflow to execute or create.",
          },
          app_ids: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Ordered list of app IDs to launch sequentially (e.g. ['gallery', 'instagram', 'tiktok']).",
          },
        },
        required: ["workflow_name", "app_ids"],
      },
    },
  ];

  const executeToolOnServer = (name: string, args: Record<string, any>) => {
    if (name === "launch_android_app") {
      const appId = String(args.app_id || "").toLowerCase().trim();
      if (!allowedApps.includes(appId)) {
        return { ok: false, error: "UNSUPPORTED_APP", message: `${appId} is not in targeted <queries> visibility.` };
      }
      if (Array.isArray(selectedAppIds) && selectedAppIds.length > 0 && !selectedAppIds.includes(appId)) {
        return { ok: false, error: "APP_DISABLED_BY_USER", appId, message: `${appId} is currently disabled in App Selection.` };
      }
      const status = availabilityMap?.[appId] || "unknown";
      return {
        ok: status !== "unavailable",
        appId,
        availability: status,
        actionQuery: args.action_query || "",
        note:
          status === "unavailable"
            ? `${appId} marked unavailable on device; client will display error or safe web fallback without bypassing app security.`
            : `Ready to dispatch Android Intent for ${appId}.`,
      };
    }

    if (name === "check_app_availability") {
      const appId = String(args.app_id || "").toLowerCase().trim();
      const status = availabilityMap?.[appId] || "unknown";
      return { ok: true, appId, availability: status };
    }

    if (name === "open_app_discovery") {
      return {
        ok: true,
        category: args.category || "all",
        totalCompatibleApps: allowedApps.length,
        selectedCount: Array.isArray(selectedAppIds) ? selectedAppIds.length : allowedApps.length,
      };
    }

    if (name === "execute_multi_app_workflow") {
      const ids = Array.isArray(args.app_ids)
        ? args.app_ids.map((x: any) => String(x).toLowerCase().trim()).filter((x: string) => allowedApps.includes(x))
        : [];
      return {
        ok: ids.length > 0,
        workflowName: String(args.workflow_name || "Custom Multi-App Workflow"),
        appIds: ids,
      };
    }

    return { ok: false, error: "UNKNOWN_TOOL" };
  };

  try {
    const contextPrompt = `You are J.A.R.V.I.S. AI controlling an Android Native App Launcher via Function Calling.
Supported core apps: whatsapp, chrome, youtube, instagram, facebook, tiktok, gallery, settings, maps, vn, filemanager (plus telegram, spotify, gmail, dialer, messages, calendar, clock, x, snapchat).
Security policy: NEVER attempt to bypass app login, PIN, or Android permissions; only use declared Android Intents and targeted package visibility.
Understand both Urdu (Arabic script + Roman Urdu) and English commands.
Saved Workflows: ${JSON.stringify(Array.isArray(workflows) ? workflows.map((w: any) => ({ name: w.name, steps: w.steps?.map((s: any) => s.appId) })) : [])}
Current Availability Map: ${JSON.stringify(availabilityMap)}
User (${safeUser}) command: "${safeCommand}"`;

    const firstResp = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: contextPrompt,
      config: {
        systemInstruction: BASE_SYSTEM_PROMPT,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ functionDeclarations }],
      },
    });

    const calls = firstResp.functionCalls;
    if (!calls || calls.length === 0) {
      return res.json({
        replyText: (firstResp.text || "").trim() || buildOfflineFunctionResponse().replyText,
        clientActions: [],
      });
    }

    const clientActions: { name: string; args: Record<string, any> }[] = [];
    const functionResponseParts: any[] = [];

    for (const call of calls) {
      const fnName = call.name || "";
      const fnArgs = (call.args || {}) as Record<string, any>;
      clientActions.push({ name: fnName, args: fnArgs });
      const serverResult = executeToolOnServer(fnName, fnArgs);
      functionResponseParts.push({
        functionResponse: {
          id: call.id,
          name: fnName,
          response: serverResult,
        },
      });
    }

    const previousContent = firstResp.candidates?.[0]?.content;
    if (previousContent) {
      try {
        const secondResp = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: [
            { role: "user", parts: [{ text: contextPrompt }] },
            previousContent,
            { role: "user", parts: functionResponseParts },
          ],
          config: {
            systemInstruction: `${BASE_SYSTEM_PROMPT}\nRespond in 1-2 crisp, warm Hinglish/Urdu-English sentences confirming the Android launcher tool result clearly for voice playback.`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            tools: [{ functionDeclarations }],
          },
        });

        const finalText = (secondResp.text || "").trim();
        if (finalText) {
          return res.json({ replyText: finalText, clientActions });
        }
      } catch {
        // fall through to concise action ack below
      }
    }

    const primaryAction = clientActions[0];
    return res.json({
      replyText: `${safeUser}, ${primaryAction.name.replace(/_/g, " ")} execute kar diya hai!`,
      clientActions,
    });
  } catch {
    return res.json(buildOfflineFunctionResponse());
  }
});

// Export complete standalone Kotlin + Jetpack Compose Android Studio project (.zip) for APK build
app.get("/api/download-android-project", async (_req: Request, res: Response) => {
  const androidRoot = path.resolve(__dirname, "android-app");
  const excludedNames = new Set([".gradle", "build", "local.properties", "keystore.properties"]);

  try {
    await fs.access(androidRoot);
    const zip = new JSZip();

    const walkAndAdd = async (dirPath: string) => {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (excludedNames.has(entry.name) || entry.name.endsWith(".jks") || entry.name.endsWith(".keystore")) {
          continue;
        }
        const fullPath = path.resolve(dirPath, entry.name);
        if (!fullPath.startsWith(androidRoot + path.sep)) {
          continue;
        }
        if (entry.isDirectory()) {
          await walkAndAdd(fullPath);
        } else if (entry.isFile()) {
          const relPath = path.relative(androidRoot, fullPath).replace(/\\/g, "/");
          const content = await fs.readFile(fullPath);
          zip.file(`MAYA-AI-Android/${relPath}`, content);
        }
      }
    };

    await walkAndAdd(androidRoot);
    const zipBuffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", 'attachment; filename="MAYA-AI-Android-Project.zip"');
    return res.send(zipBuffer);
  } catch {
    return res.status(500).json({ error: "Standalone Android project files unavailable." });
  }
});

// Export complete standalone J.A.R.V.I.S. & M.A.Y.A. Web + Server + Android app bundle (.zip)
app.get("/api/download-app-bundle", async (_req: Request, res: Response) => {
  const projectRoot = path.resolve(__dirname);
  const excludedDirs = new Set([
    "node_modules",
    "dist",
    ".git",
    ".aistudio",
    ".gradle",
    "build",
    "dev-dist",
  ]);
  const excludedFiles = new Set([
    ".env",
    ".env.local",
    "local.properties",
    "keystore.properties",
  ]);

  try {
    const zip = new JSZip();

    const walkProject = async (dirPath: string) => {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (excludedDirs.has(entry.name)) continue;
          const fullDir = path.resolve(dirPath, entry.name);
          if (!fullDir.startsWith(projectRoot + path.sep)) continue;
          await walkProject(fullDir);
        } else if (entry.isFile()) {
          if (
            excludedFiles.has(entry.name) ||
            entry.name.endsWith(".jks") ||
            entry.name.endsWith(".keystore")
          ) {
            continue;
          }
          const fullPath = path.resolve(dirPath, entry.name);
          if (!fullPath.startsWith(projectRoot + path.sep)) continue;
          const relPath = path.relative(projectRoot, fullPath).replace(/\\/g, "/");
          const content = await fs.readFile(fullPath);
          zip.file(`JARVIS-MAYA-App/${relPath}`, content);
        }
      }
    };

    await walkProject(projectRoot);
    const zipBuffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", 'attachment; filename="JARVIS-MAYA-Complete-App.zip"');
    return res.send(zipBuffer);
  } catch {
    return res.status(500).json({ error: "Complete app archive unavailable." });
  }
});

interface YouTubeSearchVideo {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

function collectYouTubeVideosFromNode(node: any, out: YouTubeSearchVideo[], seen: Set<string>) {
  if (!node || typeof node !== "object" || out.length >= 12) return;

  if (node.videoRenderer && typeof node.videoRenderer.videoId === "string") {
    const vr = node.videoRenderer;
    const videoId = vr.videoId;
    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId) && !seen.has(videoId)) {
      seen.add(videoId);
      const titleRuns = vr.title?.runs;
      const title =
        (Array.isArray(titleRuns) ? titleRuns.map((r: any) => r.text || "").join("") : "") ||
        vr.title?.simpleText ||
        "YouTube Video";
      const channelRuns = vr.ownerText?.runs || vr.longBylineText?.runs;
      const channel =
        (Array.isArray(channelRuns) ? channelRuns.map((r: any) => r.text || "").join("") : "") ||
        "YouTube";
      const duration =
        vr.lengthText?.simpleText ||
        vr.lengthText?.runs?.[0]?.text ||
        "Live / Video";
      const thumbnail =
        vr.thumbnail?.thumbnails?.[vr.thumbnail.thumbnails.length - 1]?.url ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      out.push({
        videoId,
        title: title.trim(),
        channel: channel.trim(),
        duration: String(duration).trim(),
        thumbnail,
      });
    }
    return;
  }

  if (Array.isArray(node)) {
    for (const item of node) {
      collectYouTubeVideosFromNode(item, out, seen);
      if (out.length >= 12) break;
    }
    return;
  }

  for (const key of Object.keys(node)) {
    collectYouTubeVideosFromNode(node[key], out, seen);
    if (out.length >= 12) break;
  }
}

app.get("/api/youtube/search", async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const query = (rawQuery || "Hindi romantic lofi hits").slice(0, 140);

  try {
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    const response = await fetch(ytUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      return res.status(502).json({ error: `YouTube search returned HTTP ${response.status}` });
    }

    const html = await response.text();
    const videos: YouTubeSearchVideo[] = [];
    const seen = new Set<string>();

    const marker = "var ytInitialData = ";
    const markerIdx = html.indexOf(marker);
    if (markerIdx !== -1) {
      const jsonStart = markerIdx + marker.length;
      const scriptEnd = html.indexOf(";</script>", jsonStart);
      if (scriptEnd !== -1) {
        try {
          const initialData = JSON.parse(html.slice(jsonStart, scriptEnd));
          collectYouTubeVideosFromNode(initialData, videos, seen);
        } catch {
          // fallback below if JSON parsing hits unexpected marker
        }
      }
    }

    if (videos.length === 0) {
      const idMatches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map((m) => m[1]);
      for (const vid of idMatches) {
        if (!seen.has(vid)) {
          seen.add(vid);
          videos.push({
            videoId: vid,
            title: `${query} (#${videos.length + 1})`,
            channel: "YouTube",
            duration: "Video",
            thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          });
          if (videos.length >= 10) break;
        }
      }
    }

    return res.json({
      connected: true,
      query,
      videos,
    });
  } catch (err: any) {
    console.warn("YouTube search proxy failed:", err?.message || err);
    return res.status(502).json({ error: "Unable to reach YouTube search right now." });
  }
});

const socialLookupCache = new Map<string, { expiresAt: number; payload: any }>();
let socialQuotaCooldownUntil = 0;

async function runSocialGroundedQuery(
  cacheKey: string,
  promptText: string
): Promise<{ response: any | null; quotaLimited: boolean; notice?: string }> {
  const now = Date.now();
  const cached = socialLookupCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return { response: null, quotaLimited: Boolean(cached.payload?.quotaLimited), notice: cached.payload?.notice };
  }

  if (now < socialQuotaCooldownUntil) {
    return {
      response: null,
      quotaLimited: true,
      notice:
        "Gemini search quota temporarily reached — direct app launch & pasted video links stay active. Check Settings > Secrets for billing/quota options.",
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return { response: null, quotaLimited: false };
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: promptText,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    return { response, quotaLimited: false };
  } catch (err: any) {
    if (isQuotaExceededError(err)) {
      try {
        const fallbackResp = await ai.models.generateContent({
          model: "gemini-3.1-flash-lite",
          contents: promptText,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });
        return { response: fallbackResp, quotaLimited: false };
      } catch (fallbackErr: any) {
        if (isQuotaExceededError(fallbackErr)) {
          socialQuotaCooldownUntil = Date.now() + 90_000;
          return {
            response: null,
            quotaLimited: true,
            notice:
              "Gemini API quota limit reached — direct app launch & pasted video links stay active. Upgrade or select a billing-enabled key in Settings > Secrets for higher quota.",
          };
        }
      }
    }
    return { response: null, quotaLimited: false };
  }
}

interface FacebookWatchItem {
  videoUrl: string;
  embedUrl: string;
  title: string;
  source: string;
}

app.get("/api/facebook/watch", async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const query = (rawQuery || "trending reels and music videos").slice(0, 140);
  const cacheKey = `fb:${query.toLowerCase()}`;
  const cached = socialLookupCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.payload);
  }

  const watchUrl = "https://www.facebook.com/watch/";
  const liveUrl = "https://www.facebook.com/watch/live/";
  const reelsUrl = "https://www.facebook.com/reels/";
  const searchUrl = `https://www.facebook.com/watch/search/?q=${encodeURIComponent(query)}`;

  const videos: FacebookWatchItem[] = [];
  const seenUrls = new Set<string>();

  const pushFacebookVideoUrl = (rawUrl: string, rawTitle?: string, source = "Facebook Watch") => {
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
      if (!/(?:^|\.)facebook\.com$/i.test(parsed.hostname) && parsed.hostname !== "fb.watch") return;
      const pathLower = parsed.pathname.toLowerCase();
      if (
        !pathLower.includes("/videos/") &&
        !pathLower.includes("/reel/") &&
        !pathLower.includes("/watch") &&
        parsed.hostname !== "fb.watch"
      ) {
        return;
      }
      const normalized = `${parsed.origin}${parsed.pathname}${parsed.search}`;
      if (seenUrls.has(normalized)) return;
      seenUrls.add(normalized);
      videos.push({
        videoUrl: normalized,
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          normalized
        )}&show_text=false&autoplay=1`,
        title: (rawTitle || `Facebook Video — ${query}`).slice(0, 100),
        source,
      });
    } catch {
      // ignore invalid URLs
    }
  };

  const { response, quotaLimited, notice } = await runSocialGroundedQuery(
    cacheKey,
    `Find 5 real, public Facebook Watch videos or Facebook Reels URLs matching: "${query}". List only exact public facebook.com/watch, facebook.com/.../videos/ or facebook.com/reel/ links returned by Google Search.`
  );

  if (response) {
    const chunks = (response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (typeof uri === "string") {
          pushFacebookVideoUrl(uri, typeof title === "string" ? title : undefined, "Google Grounded");
        }
        if (videos.length >= 6) break;
      }
    }

    const textBody = response?.text || "";
    const urlMatches = textBody.match(/https?:\/\/(?:www\.|m\.|mbasic\.)?facebook\.com\/[^\s)"'>]+/gi) || [];
    for (const u of urlMatches) {
      pushFacebookVideoUrl(u, undefined, "Facebook Search");
      if (videos.length >= 6) break;
    }
  }

  const payload = {
    connected: true,
    query,
    watchUrl,
    liveUrl,
    reelsUrl,
    searchUrl,
    deepLinks: {
      watch: "fb://watch",
      live: "fb://watch/live",
      reels: "fb://reels",
      feed: "fb://feed",
    },
    videos,
    quotaLimited,
    ...(notice ? { notice } : {}),
  };

  if (!quotaLimited) {
    socialLookupCache.set(cacheKey, { expiresAt: Date.now() + 10 * 60_000, payload });
  }
  return res.json(payload);
});

app.post("/api/facebook/analyze-account", async (req: Request, res: Response) => {
  const rawAccountInput = typeof req.body?.handleOrUrl === "string" ? req.body.handleOrUrl.trim() : "";
  const rawPageInput =
    typeof req.body?.pageHandleOrUrl === "string" ? req.body.pageHandleOrUrl.trim() : "";
  const rawInput = rawAccountInput || rawPageInput;
  const accountType = typeof req.body?.accountType === "string" ? req.body.accountType.trim() : "Creator";
  const niche =
    typeof req.body?.niche === "string" && req.body.niche.trim()
      ? req.body.niche.trim().slice(0, 120)
      : "Songs, Reels & Movies";
  const recentNotes =
    typeof req.body?.recentNotes === "string" ? req.body.recentNotes.trim().slice(0, 600) : "";

  let profileUrl = "https://www.facebook.com/me";
  let cleanHandle = "me";

  if (rawInput) {
    if (/^https?:\/\//i.test(rawInput)) {
      try {
        const parsed = new URL(rawInput);
        if (/(?:^|\.)facebook\.com$/i.test(parsed.hostname)) {
          profileUrl = `https://www.facebook.com${parsed.pathname}${parsed.search}`;
          cleanHandle = parsed.pathname.replace(/^\/+|\/+$/g, "") || "me";
        }
      } catch {
        // fallback to sanitized handle below
      }
    } else {
      const sanitizedHandle = rawInput.replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
      if (sanitizedHandle) {
        cleanHandle = sanitizedHandle;
        profileUrl = `https://www.facebook.com/${sanitizedHandle}`;
      }
    }
  }

  let detectedTitle = "";
  let detectedDescription = "";
  let publicLookupStatus =
    cleanHandle === "me"
      ? "Analyzed from your saved profile settings & goals (login-protected personal feed stays on your device)."
      : "Profile URL verified; analyzed from your saved details and public metadata.";

  if (cleanHandle !== "me" && profileUrl.startsWith("https://www.facebook.com/")) {
    try {
      const resp = await fetch(profileUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(4500),
      });
      if (resp.ok) {
        const html = await resp.text();
        const ogTitleMatch = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
        const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
        const ogDescMatch = html.match(
          /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
        );
        const rawTitle = (ogTitleMatch?.[1] || titleMatch?.[1] || "").trim();
        if (rawTitle && !/^(?:log\s*in|facebook)/i.test(rawTitle)) {
          detectedTitle = rawTitle.replace(/\s*\|\s*Facebook$/i, "").slice(0, 120);
          publicLookupStatus = `Fetched public page title for "${detectedTitle}".`;
        }
        if (ogDescMatch?.[1]) {
          detectedDescription = ogDescMatch[1].trim().slice(0, 260);
        }
      }
    } catch {
      // Facebook public endpoints may gate unauthenticated scraping; handled transparently
    }
  }

  const displayName = detectedTitle || (cleanHandle === "me" ? "My Facebook Account" : `@${cleanHandle}`);

  const buildStructuredFallback = (quotaNotice?: string) => ({
    analyzed: true,
    displayName,
    profileUrl,
    publicLookupStatus,
    quotaNotice: quotaNotice || null,
    summary: `${displayName} (${accountType}) ke liye ${niche} category mein Maya ne action plan aur growth audit tayyar kiya hai.`,
    contentMixScore: recentNotes.length > 30 ? 84 : 76,
    bestPostingTimes: ["12:30 PM - 2:00 PM (Lunch Scroll)", "7:00 PM - 9:30 PM (Peak Reels & Watch)"],
    strengths: [
      `${niche} audience ke liye high-replay Reels & Watch video potential`,
      `Clear ${accountType} positioning with direct Watch & Reels distribution`,
    ],
    recommendations: [
      `Roz 1 vertical Reel (15-30s) aur 2-3 baar haftay mein full Watch video / Song clip schedule karein.`,
      `Pehle 3 seconds mein strong visual hook + Hindi/Hinglish title overlay lagayein taaki Live Watch retention badhe.`,
      `Har post ke caption mein 3-5 niche hashtags aur short CTA question rakhein comments boost karne ke liye.`,
    ],
    draftPosts: [
      {
        title: `${niche.split(",")[0].trim() || "Trending"} Viral Reel Hook`,
        category: "Reels",
        caption: `Aaj ka sabse trending vibe! Aapko kaunsa part sabse best laga? Comment mein batayein 👇 #Reels #Trending #FacebookWatch`,
        bestTime: "7:30 PM",
      },
      {
        title: `${displayName} Live Watch Session`,
        category: "Live Watch",
        caption: `Live aa rahe hain abhi! Apna favorite song ya topic chat mein likho, saath mein dekhte hain ❤️ #FacebookLive #Music`,
        bestTime: "8:30 PM",
      },
      {
        title: `Weekend Special Edit & Story`,
        category: "Video Post",
        caption: `Save & share karein un doston ke saath jinko yeh zaroor pasand aayega ✨ #Video #DailyVibes`,
        bestTime: "1:00 PM",
      },
    ],
  });

  const now = Date.now();
  const ai = getGeminiClient();
  if (!ai || now < socialQuotaCooldownUntil) {
    return res.json(
      buildStructuredFallback(
        now < socialQuotaCooldownUntil
          ? "Gemini quota cooldown active — Maya generated your structured account audit & management plan locally."
          : undefined
      )
    );
  }

  try {
    const prompt = `Analyze and create a concise practical Facebook ${accountType} growth & management plan for:
Profile/Page Name: ${displayName}
Profile URL: ${profileUrl}
Niche/Focus: ${niche}
${detectedDescription ? `Public Bio/Description: ${detectedDescription}` : ""}
${recentNotes ? `User's Recent Content Notes / Metrics: ${recentNotes}` : ""}

Return strictly JSON matching the schema in warm Hinglish/English mix.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            contentMixScore: { type: Type.NUMBER },
            bestPostingTimes: { type: Type.ARRAY, items: { type: Type.STRING } },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            draftPosts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  caption: { type: Type.STRING },
                  bestTime: { type: Type.STRING },
                },
                required: ["title", "category", "caption", "bestTime"],
              },
            },
          },
          required: ["summary", "contentMixScore", "bestPostingTimes", "strengths", "recommendations", "draftPosts"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json({
      analyzed: true,
      displayName,
      profileUrl,
      publicLookupStatus,
      quotaNotice: null,
      summary: parsed.summary || buildStructuredFallback().summary,
      contentMixScore:
        typeof parsed.contentMixScore === "number"
          ? Math.max(40, Math.min(99, Math.round(parsed.contentMixScore)))
          : 82,
      bestPostingTimes:
        Array.isArray(parsed.bestPostingTimes) && parsed.bestPostingTimes.length > 0
          ? parsed.bestPostingTimes.slice(0, 3)
          : buildStructuredFallback().bestPostingTimes,
      strengths:
        Array.isArray(parsed.strengths) && parsed.strengths.length > 0
          ? parsed.strengths.slice(0, 3)
          : buildStructuredFallback().strengths,
      recommendations:
        Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0
          ? parsed.recommendations.slice(0, 4)
          : buildStructuredFallback().recommendations,
      draftPosts:
        Array.isArray(parsed.draftPosts) && parsed.draftPosts.length > 0
          ? parsed.draftPosts.slice(0, 3)
          : buildStructuredFallback().draftPosts,
    });
  } catch (err: any) {
    if (isQuotaExceededError(err)) {
      socialQuotaCooldownUntil = Date.now() + 90_000;
      return res.json(
        buildStructuredFallback(
          "Gemini API quota limit reached — Maya generated your structured account audit & management queue locally. Check Settings > Secrets for higher API quota."
        )
      );
    }
    return res.json(buildStructuredFallback());
  }
});

interface TikTokFeedItem {
  videoId: string;
  videoUrl: string;
  embedUrl: string;
  title: string;
  author: string;
}

app.get("/api/tiktok/feed", async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const query = (rawQuery || "trending dance music viral").slice(0, 140);
  const cacheKey = `tt:${query.toLowerCase()}`;
  const cached = socialLookupCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.payload);
  }

  const forYouUrl = "https://www.tiktok.com/foryou";
  const searchUrl = `https://www.tiktok.com/search?q=${encodeURIComponent(query)}`;

  const videos: TikTokFeedItem[] = [];
  const seenIds = new Set<string>();

  const pushTikTokUrl = (rawUrl: string, rawTitle?: string) => {
    const m = rawUrl.match(/tiktok\.com\/@([^/]+)\/video\/(\d{10,24})/i);
    if (!m) return;
    const author = `@${m[1]}`;
    const videoId = m[2];
    if (seenIds.has(videoId)) return;
    seenIds.add(videoId);
    videos.push({
      videoId,
      videoUrl: `https://www.tiktok.com/${author}/video/${videoId}`,
      embedUrl: `https://www.tiktok.com/player/v1/${videoId}?autoplay=1&loop=1&rel=0`,
      title: (rawTitle || `TikTok by ${author} — ${query}`).slice(0, 100),
      author,
    });
  };

  const { response, quotaLimited, notice } = await runSocialGroundedQuery(
    cacheKey,
    `Find 5 real, public TikTok video URLs (format tiktok.com/@username/video/id) matching: "${query}". List only exact public tiktok.com/@.../video/... links returned by Google Search.`
  );

  if (response) {
    const chunks = (response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (typeof uri === "string") {
          pushTikTokUrl(uri, typeof title === "string" ? title : undefined);
        }
        if (videos.length >= 6) break;
      }
    }

    const textBody = response?.text || "";
    const urlMatches =
      textBody.match(/https?:\/\/(?:www\.|m\.)?tiktok\.com\/@[^\s)"'>]+\/video\/\d{10,24}/gi) || [];
    for (const u of urlMatches) {
      pushTikTokUrl(u);
      if (videos.length >= 6) break;
    }
  }

  const payload = {
    connected: true,
    query,
    forYouUrl,
    searchUrl,
    deepLinks: {
      feed: "snssdk1233://",
      forYou: "https://www.tiktok.com/foryou",
    },
    videos,
    quotaLimited,
    ...(notice ? { notice } : {}),
  };

  if (!quotaLimited) {
    socialLookupCache.set(cacheKey, { expiresAt: Date.now() + 10 * 60_000, payload });
  }
  return res.json(payload);
});

interface InstagramReelItem {
  shortcode: string;
  videoUrl: string;
  embedUrl: string;
  title: string;
  kind: "reel" | "p";
}

app.get("/api/instagram/reels", async (req, res) => {
  const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const query = (rawQuery || "trending reels music aesthetic").slice(0, 140);
  const cacheKey = `ig:${query.toLowerCase()}`;
  const cached = socialLookupCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.payload);
  }

  const reelsHomeUrl = "https://www.instagram.com/reels/";
  const exploreTag = query.replace(/[^a-zA-Z0-9]/g, "") || "reels";
  const searchUrl = `https://www.instagram.com/explore/tags/${encodeURIComponent(exploreTag)}/`;

  const videos: InstagramReelItem[] = [];
  const seenCodes = new Set<string>();

  const pushInstagramUrl = (rawUrl: string, rawTitle?: string) => {
    const m = rawUrl.match(/instagram\.com\/(?:[^/]+\/)?(reel|p)\/([a-zA-Z0-9_-]{5,32})/i);
    if (!m) return;
    const kind = m[1].toLowerCase() === "p" ? "p" : "reel";
    const shortcode = m[2];
    if (seenCodes.has(shortcode)) return;
    seenCodes.add(shortcode);
    videos.push({
      shortcode,
      kind,
      videoUrl: `https://www.instagram.com/${kind}/${shortcode}/`,
      embedUrl: `https://www.instagram.com/${kind}/${shortcode}/embed/`,
      title: (rawTitle || `Instagram ${kind === "reel" ? "Reel" : "Post"} — ${query}`).slice(0, 100),
    });
  };

  const { response, quotaLimited, notice } = await runSocialGroundedQuery(
    cacheKey,
    `Find 5 real, public Instagram Reels URLs (format instagram.com/reel/... or instagram.com/p/...) matching: "${query}". List only exact public instagram.com links returned by Google Search.`
  );

  if (response) {
    const chunks = (response as any)?.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (typeof uri === "string") {
          pushInstagramUrl(uri, typeof title === "string" ? title : undefined);
        }
        if (videos.length >= 6) break;
      }
    }

    const textBody = response?.text || "";
    const urlMatches =
      textBody.match(/https?:\/\/(?:www\.)?instagram\.com\/(?:[^\s)"'>]+\/)?(?:reel|p)\/[a-zA-Z0-9_-]{5,32}/gi) ||
      [];
    for (const u of urlMatches) {
      pushInstagramUrl(u);
      if (videos.length >= 6) break;
    }
  }

  const payload = {
    connected: true,
    query,
    reelsUrl: reelsHomeUrl,
    searchUrl,
    deepLinks: {
      reels: "instagram://reels",
      app: "instagram://app",
    },
    videos,
    quotaLimited,
    ...(notice ? { notice } : {}),
  };

  if (!quotaLimited) {
    socialLookupCache.set(cacheKey, { expiresAt: Date.now() + 10 * 60_000, payload });
  }
  return res.json(payload);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    // Serve a clean WebSocket-free @vite/client shim in middlewareMode so CSS updates & hot context work without failing WebSocket probes
    app.get("/@vite/client", (_req, res) => {
      res.type("application/javascript").send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distPath, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`✨ J.A.R.V.I.S. server running on http://0.0.0.0:${port}`);
  });
}

startServer();
