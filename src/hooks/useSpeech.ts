import { useState, useEffect, useRef, useCallback } from "react";
import { MayaVoiceSettings } from "../types";

// Clean markdown, emojis, and Roman shorthand so TTS speaks every word crisply and naturally
function prepareTextForClearSpeech(rawText: string): string {
  return rawText
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Strip all Unicode pictographs/emojis & variation selectors so browser TTS never reads emoji names
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, " ")
    // Replace visual dividers/arrows with natural spoken pauses
    .replace(/[→•|—–]+/g, ", ")
    .replace(/[*_~#>]/g, " ")
    .replace(/&/g, " and ")
    .replace(/\bpls\b/gi, "please")
    .replace(/\bplz\b/gi, "please")
    .replace(/\bmsg\b/gi, "message")
    .replace(/\bthx\b/gi, "thanks")
    .replace(/\bok\b/gi, "okay")
    .replace(/\bkro\b/gi, "karo")
    .replace(/\bkr\b/gi, "kar")
    .replace(/\bkrna\b/gi, "karna")
    .replace(/\bkrte\b/gi, "karte")
    .replace(/\bkrti\b/gi, "karti")
    .replace(/\bnhi\b/gi, "nahi")
    .replace(/\bnai\b/gi, "nahi")
    .replace(/\brha\b/gi, "raha")
    .replace(/\brhi\b/gi, "rahi")
    .replace(/\brhe\b/gi, "rahe")
    .replace(/\bbaate\b/gi, "baatein")
    .replace(/\bkhyal\b/gi, "khayal")
    .replace(/\bfikr\b/gi, "fikar")
    .replace(/\bdhyan\b/gi, "dhyaan")
    .replace(/\bpuch\b/gi, "poochh")
    // Smooth punctuation pauses so words don't slur together
    .replace(/\.{2,}/g, ", ")
    .replace(/!+/g, "!")
    .replace(/\?+/g, "?")
    .replace(/\s*([,!?;:.])\s*/g, "$1 ")
    .replace(/\n+/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

// Split speech into concise natural clauses (~135 chars) so browser TTS enunciates every word clearly
function splitIntoSpeechChunks(text: string, maxLen = 135): string[] {
  const sentences = text.match(/[^.!?।]+[.!?।]*\s*/g) || [text];
  const chunks: string[] = [];
  let current = "";

  const pushOversized = (sentence: string) => {
    const clauses = sentence.split(/,\s*/);
    let part = "";
    for (let i = 0; i < clauses.length; i++) {
      const piece = clauses[i].trim() + (i < clauses.length - 1 ? "," : "");
      if (!piece) continue;
      if ((part + " " + piece).trim().length <= maxLen) {
        part = (part + " " + piece).trim();
      } else {
        if (part) chunks.push(part);
        if (piece.length <= maxLen) {
          part = piece;
        } else {
          const words = piece.split(/\s+/);
          let wordBuf = "";
          for (const w of words) {
            if ((wordBuf + " " + w).trim().length <= maxLen) {
              wordBuf = (wordBuf + " " + w).trim();
            } else {
              if (wordBuf) chunks.push(wordBuf);
              wordBuf = w;
            }
          }
          part = wordBuf;
        }
      }
    }
    if (part) chunks.push(part);
  };

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;

    if ((current + " " + sentence).trim().length <= maxLen) {
      current = (current + " " + sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence;
      } else {
        current = "";
        pushOversized(sentence);
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

// Wake-up word parser ("Hey Jarvis ...", "Hey Maya ...", "Maya ko bhejo", "Jarvis ko bhejo")
export function extractWakeWordCommand(transcript: string): { woken: boolean; command: string } {
  const clean = transcript.replace(/\s+/g, " ").trim();
  if (!clean) return { woken: false, command: "" };

  // Direct summon commands should trigger immediately as wake+command
  if (
    /\b(?:maya\s*ko\s*(?:bhejo|bulao|lao)|jarvis\s*ko\s*(?:bhejo|bulao|lao)|(?:send|call)\s*(?:maya|jarvis))\b/i.test(
      clean
    )
  ) {
    return { woken: true, command: clean };
  }

  const wakeRegex = /^(?:hey|hi|hello|ok|okay|suno|oye|please)?\s*,?\s*(?:jarvis|j\.?a\.?r\.?v\.?i\.?s\.?|maya)\b[\s,.:;-]*(.*)$/i;
  const match = clean.match(wakeRegex);
  if (match) {
    return { woken: true, command: (match[1] || "").trim() };
  }
  const inlineWake = /\b(?:hey\s+(?:jarvis|maya)|ok\s+(?:jarvis|maya)|suno\s+(?:jarvis|maya)|hello\s+(?:jarvis|maya)|hi\s+(?:jarvis|maya))\b[\s,.:;-]*(.*)$/i.exec(clean);
  if (inlineWake) {
    return { woken: true, command: (inlineWake[1] || "").trim() };
  }
  return { woken: false, command: "" };
}

// Detect whether heard SpeechRecognition text is just Jarvis's own TTS speaker echo vs real human interruption
function isEchoOfMayaSpeech(heardText: string, mayaText: string): boolean {
  const cleanHeard = heardText
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleanHeard) return true;

  // Immediate human barge-in trigger words always interrupt right away
  if (
    /\b(ruko+|stop|chup|mana|bas|band|mat|shut|quiet|silence|shant|rehne|chhod|dont|don't|no|nahi|khatam|close|back|jarvis|suno|sunno|wait|hey|hello|haan|accha|listen|excuse|camera|zoom|mri|laser|scan|whatsapp|message|ok|okay)\b/i.test(
      cleanHeard
    )
  ) {
    return false;
  }

  if (cleanHeard.length < 3) return true;

  const cleanMaya = mayaText
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097F\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleanMaya) return false;
  if (cleanMaya.includes(cleanHeard)) return true;

  const heardWords = cleanHeard.split(" ").filter((w) => w.length >= 3);
  if (heardWords.length === 0) return false;

  let overlap = 0;
  for (const w of heardWords) {
    if (cleanMaya.includes(w)) overlap++;
  }
  return overlap / heardWords.length >= 0.65 && heardWords.length <= 8;
}

export function useSpeech(voiceSettings: MayaVoiceSettings) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [isAiVoiceActive] = useState<boolean>(true);

  const recognitionRef = useRef<any>(null);
  const isRecognitionRunningRef = useRef<boolean>(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const currentObjectUrlRef = useRef<string | null>(null);
  const ttsAbortControllerRef = useRef<AbortController | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const neuralQuotaCooldownUntilRef = useRef<number>(0);
  const speechQueueIdRef = useRef<number>(0);
  const chunkDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentlySpokenTextRef = useRef<string>("");
  const speechStartTsRef = useRef<number>(0);
  const bargeInModeRef = useRef<boolean>(false);
  const isSpeakingRef = useRef<boolean>(false);
  const ignoredResultIndicesRef = useRef<Set<number>>(new Set());
  const onBargeInCallbackRef = useRef<(() => void) | null>(null);
  const listenSilenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const accumulatedTranscriptRef = useRef<string>("");
  const interimTranscriptRef = useRef<string>("");
  const onResultCallbackRef = useRef<((transcript: string) => void) | null>(null);
  const hasDeliveredResultRef = useRef<boolean>(false);

  const cleanupAudioPlayback = useCallback(() => {
    if (ttsAbortControllerRef.current) {
      ttsAbortControllerRef.current.abort();
      ttsAbortControllerRef.current = null;
    }
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.onended = null;
        currentAudioRef.current.onerror = null;
        currentAudioRef.current.src = "";
      } catch {
        // ignore audio cleanup error
      }
      currentAudioRef.current = null;
    }
    if (currentObjectUrlRef.current) {
      try {
        URL.revokeObjectURL(currentObjectUrlRef.current);
      } catch {
        // ignore revoke error
      }
      currentObjectUrlRef.current = null;
    }
  }, []);

  // Load all available system TTS human voices (male & female, prioritizing natural/neural voices)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        const sorted = [...voices].sort((a, b) => {
          const aName = a.name.toLowerCase();
          const bName = b.name.toLowerCase();
          const aLang = a.lang.toLowerCase();
          const bLang = b.lang.toLowerCase();

          const FEMALE_VOICE_RE =
            /\b(female|woman|girl|neerja|swara|heera|kalpana|lekha|veena|aria|jenny|samantha|victoria|karen|moira|tessa|zira|susan|hazel|sonia|libby|natasha|clara|emily|ava|allison|google\s+us\s+english|google\s+हिन्दी|google\s+hindi)\b/i;
          const MALE_VOICE_RE =
            /\b(male|man|boy|prabhat|madhur|hemant|ravi|rishi|ryan|guy|andrew|brian|george|mark|david|daniel|alex|aaron|arthur|oliver|thomas|james|arjun|kabir)\b/i;

          const score = (name: string, lang: string) => {
            let pts = 0;
            if (name.includes("natural") || name.includes("neural") || name.includes("online")) pts += 55;
            if (lang.includes("hi") || lang.includes("en-in")) pts += 35;
            if (lang.startsWith("en")) pts += 20;
            if (MALE_VOICE_RE.test(name)) pts += 40;
            else if (!FEMALE_VOICE_RE.test(name)) pts += 10;
            return pts;
          };

          return score(bName, bLang) - score(aName, aLang);
        });

        setAvailableVoices(sorted);
      }
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    const interval = setInterval(loadVoices, 400);
    const timeout = setTimeout(() => clearInterval(interval), 3000);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      if (chunkDelayTimerRef.current) {
        clearTimeout(chunkDelayTimerRef.current);
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      cleanupAudioPlayback();
    };
  }, [cleanupAudioPlayback]);

  // Select the clearest normal human system voice matched to language & chosen persona
  const pickHumanVoice = useCallback(
    (activeSettings: MayaVoiceSettings, chunkText?: string): SpeechSynthesisVoice | undefined => {
      if (availableVoices.length === 0) return undefined;

      const femaleVoiceRe =
        /\b(female|woman|girl|neerja|swara|heera|kalpana|lekha|veena|aria|jenny|samantha|victoria|karen|moira|tessa|zira|susan|hazel|sonia|libby|natasha|clara|emily|ava|allison|google\s+us\s+english|google\s+हिन्दी|google\s+hindi)\b/i;
      const maleVoiceRe =
        /\b(male|man|boy|prabhat|madhur|hemant|ravi|rishi|ryan|guy|andrew|brian|george|mark|david|daniel|alex|aaron|arthur|oliver|thomas|james|arjun|kabir)\b/i;

      const prefersFemale =
        activeSettings.neuralVoice === "Kore" || activeSettings.neuralVoice === "Zephyr";

      if (activeSettings.voiceURI) {
        const selected = availableVoices.find(
          (v) => v.voiceURI === activeSettings.voiceURI || v.name === activeSettings.voiceURI
        );
        // Never allow a stale female system voice when J.A.R.V.I.S. is in Male mode
        if (selected && (prefersFemale || !femaleVoiceRe.test(selected.name))) {
          return selected;
        }
      }

      const hasDevanagari = Boolean(chunkText && /[\u0900-\u097F]/.test(chunkText));
      const isHinglish = Boolean(
        chunkText &&
          /\b(?:haan|nahi|haanji|suno|aap|mera|meri|mujhe|karo|raha|rahi|theek|accha|khana|paani|fikar|khayal|jaan)\b/i.test(
            chunkText
          )
      );

      if (prefersFemale) {
        const femaleCandidates = availableVoices.filter((v) => !maleVoiceRe.test(v.name));
        const preferredFemaleNames = hasDevanagari
          ? ["microsoft swara online", "swara", "google हिन्दी", "google hindi", "lekha", "neerja"]
          : isHinglish
          ? ["microsoft neerja online", "neerja", "microsoft swara online", "swara", "google हिन्दी", "jenny", "aria"]
          : ["microsoft neerja online", "microsoft jenny online", "microsoft aria online", "samantha", "neerja", "jenny"];

        for (const preferred of preferredFemaleNames) {
          const match = femaleCandidates.find(
            (v) =>
              v.name.toLowerCase().includes(preferred.toLowerCase()) ||
              v.lang.toLowerCase().includes(preferred.toLowerCase())
          );
          if (match) return match;
        }
        const explicitFemale = femaleCandidates.find((v) => femaleVoiceRe.test(v.name));
        if (explicitFemale) return explicitFemale;
        return femaleCandidates[0] || availableVoices[0];
      }

      // Strict Male voice selection order
      const preferredMaleNames = hasDevanagari
        ? ["microsoft madhur online", "madhur", "prabhat", "hemant", "ravi", "rishi"]
        : isHinglish
        ? [
            "microsoft prabhat online",
            "prabhat",
            "microsoft madhur online",
            "madhur",
            "rishi",
            "ravi",
            "google uk english male",
            "microsoft ryan online",
            "microsoft guy online",
            "daniel",
          ]
        : [
            "microsoft ryan online",
            "microsoft guy online",
            "microsoft andrew online",
            "microsoft brian online",
            "microsoft george",
            "microsoft prabhat online",
            "google uk english male",
            "daniel",
            "prabhat",
            "ryan",
            "guy",
            "david",
            "mark",
            "alex",
            "rishi",
          ];

      const maleCandidates = availableVoices.filter((v) => !femaleVoiceRe.test(v.name));

      for (const preferred of preferredMaleNames) {
        const match = maleCandidates.find((v) =>
          v.name.toLowerCase().includes(preferred.toLowerCase())
        );
        if (match) return match;
      }

      const explicitMale = maleCandidates.find((v) => maleVoiceRe.test(v.name));
      if (explicitMale) return explicitMale;

      const neutralIndianOrEnglish = maleCandidates.find(
        (v) =>
          v.lang.toLowerCase().includes("en-in") ||
          v.lang.toLowerCase().includes("hi") ||
          v.lang.toLowerCase().startsWith("en")
      );
      if (neutralIndianOrEnglish) return neutralIndianOrEnglish;

      return maleCandidates[0] || availableVoices[0];
    },
    [availableVoices]
  );

  // Browser speech synthesis fallback calibrated to natural normal human male cadence
  const speakWebSpeech = useCallback(
    (cleanedText: string, onEnd?: () => void, overrideSettings?: MayaVoiceSettings, existingQueueId?: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        return;
      }

      if (chunkDelayTimerRef.current) {
        clearTimeout(chunkDelayTimerRef.current);
        chunkDelayTimerRef.current = null;
      }

      window.speechSynthesis.cancel();
      const myQueueId = existingQueueId ?? ++speechQueueIdRef.current;
      if (myQueueId !== speechQueueIdRef.current) return;

      currentlySpokenTextRef.current = cleanedText;
      speechStartTsRef.current = Date.now();
      isSpeakingRef.current = true;
      setIsSpeaking(true);

      const activeSettings = overrideSettings || voiceSettings;
      const mimic = activeSettings.mimicProfile;
      const effectiveVoiceSettings = mimic
        ? {
            ...activeSettings,
            neuralVoice: mimic.ttsVoice,
            pitch: mimic.pitch,
            rate: mimic.rate,
          }
        : activeSettings;
      const chunks = splitIntoSpeechChunks(cleanedText, 165);
      const prefersFemale =
        effectiveVoiceSettings.neuralVoice === "Kore" || effectiveVoiceSettings.neuralVoice === "Zephyr";
      const maleVoiceRe =
        /\b(male|man|boy|prabhat|madhur|hemant|ravi|rishi|ryan|guy|andrew|brian|george|mark|david|daniel|alex|aaron|arthur|oliver|thomas|james|arjun|kabir)\b/i;

      const speakChunkAt = (idx: number) => {
        if (myQueueId !== speechQueueIdRef.current) return;
        if (idx >= chunks.length) {
          isSpeakingRef.current = false;
          bargeInModeRef.current = false;
          currentlySpokenTextRef.current = "";
          setIsSpeaking(false);
          if (onEnd) onEnd();
          return;
        }

        const chunkText = chunks[idx];
        const selectedVoice = pickHumanVoice(effectiveVoiceSettings, chunkText);
        const utterance = new SpeechSynthesisUtterance(chunkText);

        // Natural human pace; lower pitch gently if fallback voice isn't explicitly male so it sounds unmistakably male
        const isConfirmedMaleVoice = Boolean(selectedVoice && maleVoiceRe.test(selectedVoice.name));
        const basePitch = effectiveVoiceSettings.pitch || 1.0;
        utterance.rate = Math.max(0.75, Math.min(1.25, effectiveVoiceSettings.rate || 1.0));
        utterance.pitch =
          !prefersFemale && !isConfirmedMaleVoice
            ? Math.max(0.72, Math.min(0.88, basePitch))
            : Math.max(0.75, Math.min(1.25, basePitch));
        utterance.volume = 1.0;

        if (selectedVoice) {
          utterance.voice = selectedVoice;
          utterance.lang = selectedVoice.lang;
        } else {
          const hasDevanagari = /[\u0900-\u097F]/.test(chunkText);
          utterance.lang = hasDevanagari ? "hi-IN" : "en-IN";
        }

        utterance.onstart = () => {
          if (myQueueId === speechQueueIdRef.current) {
            isSpeakingRef.current = true;
            setIsSpeaking(true);
          }
        };

        utterance.onend = () => {
          if (myQueueId !== speechQueueIdRef.current) return;
          chunkDelayTimerRef.current = setTimeout(() => {
            speakChunkAt(idx + 1);
          }, 30);
        };

        utterance.onerror = (e) => {
          if (e.error !== "canceled" && e.error !== "interrupted") {
            console.warn("Speech error:", e.error);
          }
          if (myQueueId === speechQueueIdRef.current) {
            isSpeakingRef.current = false;
            bargeInModeRef.current = false;
            setIsSpeaking(false);
          }
        };

        window.speechSynthesis.speak(utterance);
      };

      speakChunkAt(0);
    },
    [voiceSettings, pickHumanVoice]
  );

  const playBase64Wav = useCallback(
    async (
      base64Audio: string,
      mimeType: string,
      myQueueId: number,
      activeSettings: MayaVoiceSettings,
      cleanedText: string,
      onEnd?: () => void
    ) => {
      if (myQueueId !== speechQueueIdRef.current) return false;

      try {
        const binaryString = window.atob(base64Audio);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const wavBlob = new Blob([bytes], { type: mimeType || "audio/wav" });
        const objectUrl = URL.createObjectURL(wavBlob);
        currentObjectUrlRef.current = objectUrl;

        const audio = new Audio(objectUrl);
        const targetRate = activeSettings.mimicProfile?.rate ?? activeSettings.rate ?? 1.0;
        audio.playbackRate = Math.max(0.82, Math.min(1.22, targetRate));
        audio.volume = 1.0;
        currentAudioRef.current = audio;

        audio.onended = () => {
          if (myQueueId !== speechQueueIdRef.current) return;
          cleanupAudioPlayback();
          isSpeakingRef.current = false;
          bargeInModeRef.current = false;
          currentlySpokenTextRef.current = "";
          setIsSpeaking(false);
          if (onEnd) onEnd();
        };

        audio.onerror = () => {
          if (myQueueId !== speechQueueIdRef.current) return;
          cleanupAudioPlayback();
          speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
        };

        speechStartTsRef.current = Date.now();
        await audio.play();
        return true;
      } catch (err) {
        console.warn("Neural WAV playback fallback to browser speech:", err);
        cleanupAudioPlayback();
        return false;
      }
    },
    [cleanupAudioPlayback, speakWebSpeech]
  );

  // Main Speak function: Real Gemini Normal Human & Voice-Copy TTS with automatic zero-gap fallback
  const speak = useCallback(
    (text: string, onEnd?: () => void, overrideSettings?: MayaVoiceSettings) => {
      const cleanedText = prepareTextForClearSpeech(text);
      if (!cleanedText) return;

      const activeSettings = overrideSettings || voiceSettings;
      const myQueueId = ++speechQueueIdRef.current;

      if (chunkDelayTimerRef.current) {
        clearTimeout(chunkDelayTimerRef.current);
        chunkDelayTimerRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      cleanupAudioPlayback();

      // Direct browser mode if explicitly requested
      if (activeSettings.voiceEngine === "browser") {
        speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
        return;
      }

      const mimic = activeSettings.mimicProfile;
      const isMimic = Boolean(mimic && mimic.targetName);
      const voiceName = mimic?.ttsVoice || activeSettings.neuralVoice || "Charon";
      const stylePrompt = mimic?.voiceDesignStyle || activeSettings.voiceStylePrompt || "";
      const cacheKey = `${isMimic ? mimic?.targetName : "normal"}|${voiceName}|${stylePrompt}|${cleanedText}`;

      currentlySpokenTextRef.current = cleanedText;
      speechStartTsRef.current = Date.now();
      isSpeakingRef.current = true;
      setIsSpeaking(true);

      const cachedAudio = ttsCacheRef.current.get(cacheKey);
      if (cachedAudio) {
        void playBase64Wav(
          cachedAudio,
          "audio/wav",
          myQueueId,
          activeSettings,
          cleanedText,
          onEnd
        ).then((played) => {
          if (!played && myQueueId === speechQueueIdRef.current) {
            speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
          }
        });
        return;
      }

      if (Date.now() < neuralQuotaCooldownUntilRef.current) {
        speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
        return;
      }

      const abortController = new AbortController();
      ttsAbortControllerRef.current = abortController;

      void (async () => {
        try {
          const response = await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              text: cleanedText,
              voiceName,
              style: stylePrompt,
              engine: activeSettings.voiceEngine || "neural",
              isMimic,
            }),
            signal: abortController.signal,
          });

          if (myQueueId !== speechQueueIdRef.current || abortController.signal.aborted) {
            return;
          }

          if (!response.ok) {
            speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
            return;
          }

          const data = await response.json();
          if (myQueueId !== speechQueueIdRef.current || abortController.signal.aborted) {
            return;
          }

          if (data?.fallback || !data?.audioBase64) {
            if (data?.reason === "quota_exceeded") {
              const cooldownSec = Math.min(3600, Math.max(60, Number(data?.retryAfterSeconds) || 900));
              neuralQuotaCooldownUntilRef.current = Date.now() + cooldownSec * 1000;
            }
            speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
            return;
          }

          neuralQuotaCooldownUntilRef.current = 0;

          // Bounded FIFO cache for fast replay of common responses
          if (ttsCacheRef.current.size >= 16) {
            const firstKey = ttsCacheRef.current.keys().next().value;
            if (firstKey) ttsCacheRef.current.delete(firstKey);
          }
          ttsCacheRef.current.set(cacheKey, data.audioBase64);

          const played = await playBase64Wav(
            data.audioBase64,
            data.mimeType || "audio/wav",
            myQueueId,
            activeSettings,
            cleanedText,
            onEnd
          );

          if (!played && myQueueId === speechQueueIdRef.current) {
            speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
          }
        } catch (err: any) {
          if (err?.name === "AbortError" || myQueueId !== speechQueueIdRef.current) {
            return;
          }
          speakWebSpeech(cleanedText, onEnd, activeSettings, myQueueId);
        }
      })();
    },
    [voiceSettings, cleanupAudioPlayback, playBase64Wav, speakWebSpeech]
  );

  const stopSpeaking = useCallback(() => {
    speechQueueIdRef.current++;
    if (chunkDelayTimerRef.current) {
      clearTimeout(chunkDelayTimerRef.current);
      chunkDelayTimerRef.current = null;
    }
    isSpeakingRef.current = false;
    bargeInModeRef.current = false;
    currentlySpokenTextRef.current = "";
    cleanupAudioPlayback();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [cleanupAudioPlayback]);

  const finalizeAndDeliverListening = useCallback(() => {
    if (listenSilenceTimerRef.current) {
      clearTimeout(listenSilenceTimerRef.current);
      listenSilenceTimerRef.current = null;
    }
    const combined = `${accumulatedTranscriptRef.current} ${interimTranscriptRef.current}`
      .replace(/\s+/g, " ")
      .trim();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    isRecognitionRunningRef.current = false;

    if (combined && !hasDeliveredResultRef.current && onResultCallbackRef.current) {
      hasDeliveredResultRef.current = true;
      const cb = onResultCallbackRef.current;
      onResultCallbackRef.current = null;
      accumulatedTranscriptRef.current = "";
      interimTranscriptRef.current = "";
      ignoredResultIndicesRef.current.clear();
      setIsListening(false);
      cb(combined);
    } else {
      setIsListening(false);
    }
  }, []);

  // Full-Command Continuous Speech-To-Text + Zero-Touch Barge-In ("Maya baat kar rahi ho to beech me apni baat kar sakta hu without click touch")
  const startListening = useCallback(
    (
      onResult: (transcript: string) => void,
      onInterim?: (interim: string) => void,
      options?: { bargeInWhileSpeaking?: boolean; onBargeIn?: () => void }
    ) => {
      setSpeechError(null);
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognition) {
        setSpeechError("Speech recognition is not supported in this browser.");
        return;
      }

      const wantsBargeIn = Boolean(options?.bargeInWhileSpeaking);

      // Update callbacks dynamically if recognition is already running seamlessly
      if (isRecognitionRunningRef.current && recognitionRef.current) {
        onResultCallbackRef.current = onResult;
        onBargeInCallbackRef.current = options?.onBargeIn || null;
        bargeInModeRef.current = wantsBargeIn && isSpeakingRef.current;
        hasDeliveredResultRef.current = false;
        return;
      }

      try {
        if (listenSilenceTimerRef.current) {
          clearTimeout(listenSilenceTimerRef.current);
          listenSilenceTimerRef.current = null;
        }
        if (recognitionRef.current) {
          try {
            recognitionRef.current.abort();
          } catch {}
        }

        accumulatedTranscriptRef.current = "";
        interimTranscriptRef.current = "";
        ignoredResultIndicesRef.current.clear();
        hasDeliveredResultRef.current = false;
        onResultCallbackRef.current = onResult;
        onBargeInCallbackRef.current = options?.onBargeIn || null;
        bargeInModeRef.current = wantsBargeIn && isSpeakingRef.current;

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        // en-IN transcribes both English & Hinglish accurately across browsers and mobile
        recognition.lang = "en-IN";

        recognition.onstart = () => {
          isRecognitionRunningRef.current = true;
          setIsListening(true);
        };

        recognition.onresult = (event: any) => {
          let finalPart = "";
          let interimPart = "";

          const currentlySpeaking = isSpeakingRef.current;
          const withinOnsetWindow = Date.now() - speechStartTsRef.current < 550;

          for (let i = 0; i < event.results.length; i++) {
            if (ignoredResultIndicesRef.current.has(i)) continue;
            const res = event.results[i];
            const txt = (res[0]?.transcript || "").trim();
            if (!txt) continue;

            // Filter Maya's own TTS speaker echo when listening concurrently while Maya speaks
            if (currentlySpeaking) {
              if (withinOnsetWindow || isEchoOfMayaSpeech(txt, currentlySpokenTextRef.current)) {
                if (res.isFinal) {
                  ignoredResultIndicesRef.current.add(i);
                }
                continue;
              } else {
                // Real human interruption detected mid-speech -> immediately silence Maya!
                stopSpeaking();
                bargeInModeRef.current = false;
                onBargeInCallbackRef.current?.();
              }
            }

            if (res.isFinal) {
              finalPart += " " + txt;
            } else {
              interimPart += " " + txt;
            }
          }

          accumulatedTranscriptRef.current = finalPart.trim();
          interimTranscriptRef.current = interimPart.trim();

          const currentFull = `${accumulatedTranscriptRef.current} ${interimTranscriptRef.current}`
            .replace(/\s+/g, " ")
            .trim();

          if (!currentFull) {
            return;
          }

          if (onInterim) {
            onInterim(currentFull);
          }

          // Fast 1250ms end-of-command debounce for snappy Voice Assistant response
          if (listenSilenceTimerRef.current) {
            clearTimeout(listenSilenceTimerRef.current);
          }
          listenSilenceTimerRef.current = setTimeout(() => {
            finalizeAndDeliverListening();
          }, 1250);
        };

        recognition.onerror = (event: any) => {
          isRecognitionRunningRef.current = false;
          if (event.error !== "canceled" && event.error !== "aborted" && event.error !== "no-speech") {
            console.warn("Speech recognition error:", event.error);
          }
          if (event.error === "no-speech" || event.error === "aborted") {
            finalizeAndDeliverListening();
          } else {
            setIsListening(false);
          }
        };

        recognition.onend = () => {
          isRecognitionRunningRef.current = false;
          const combined = `${accumulatedTranscriptRef.current} ${interimTranscriptRef.current}`
            .replace(/\s+/g, " ")
            .trim();
          if (combined && !hasDeliveredResultRef.current && onResultCallbackRef.current) {
            finalizeAndDeliverListening();
          } else {
            setIsListening(false);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err: any) {
        isRecognitionRunningRef.current = false;
        console.warn("Could not start voice recognition:", err);
        setIsListening(false);
      }
    },
    [finalizeAndDeliverListening, stopSpeaking]
  );

  const stopListening = useCallback(() => {
    const combined = `${accumulatedTranscriptRef.current} ${interimTranscriptRef.current}`
      .replace(/\s+/g, " ")
      .trim();
    if (combined && !hasDeliveredResultRef.current && onResultCallbackRef.current) {
      finalizeAndDeliverListening();
      return;
    }

    if (listenSilenceTimerRef.current) {
      clearTimeout(listenSilenceTimerRef.current);
      listenSilenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    isRecognitionRunningRef.current = false;
    setIsListening(false);
  }, [finalizeAndDeliverListening]);

  return {
    isSpeaking,
    isListening,
    availableVoices,
    speechError,
    isAiVoiceActive,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  };
}
