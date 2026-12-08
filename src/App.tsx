import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Send,
  Square,
  Mic,
  MicOff,
  Image as ImageIcon,
  X,
  Menu,
  Sparkles,
  SunMedium,
  CheckSquare,
  Database,
  Plus,
  Volume2,
  VolumeX,
  Settings,
  HelpCircle,
  AlertCircle,
  Lightbulb,
  Sliders,
  LayoutGrid,
  Radio,
  Maximize2,
  Minimize2,
  Compass,
  PanelLeft,
  Wand2,
} from "lucide-react";
import {
  Conversation,
  Message,
  PersonaPreset,
  MemoryItem,
  TaskItem,
  MayaVoiceSettings,
  DailyBriefingData,
  MessageImage,
  AppId,
  JarvisEmotion,
  CompanionIdentity,
  CompanionActivityEntry,
} from "./types";
import { PERSONA_PRESETS, INITIAL_MEMORIES, QUICK_PROMPTS, LAUNCHER_APPS } from "./constants";
import { useSpeech, extractWakeWordCommand } from "./hooks/useSpeech";
import { MayaAvatar, MayaState } from "./components/MayaAvatar";
import { ChatMessage } from "./components/ChatMessage";
import { ChatHistoryModal } from "./components/ChatHistoryModal";
import { MultiAgentHubModal } from "./components/MultiAgentHubModal";
import { DailyBriefingModal } from "./components/DailyBriefingModal";
import { TaskManagerModal } from "./components/TaskManagerModal";
import { MemoryBankModal } from "./components/MemoryBankModal";
import { SettingsModal } from "./components/SettingsModal";
import { CyberNeuralHud } from "./components/CyberNeuralHud";
import { CharacterHubModal } from "./components/CharacterHubModal";
import { parseVoiceMimicCommand, VoiceMimicDetection } from "./utils/voiceMimicDetector";
import { BuiltInAppsModal } from "./components/BuiltInAppsModal";
import { WhatsAppReplyModal, WhatsAppPrefill } from "./components/WhatsAppReplyModal";
import { VideoPostModal } from "./components/VideoPostModal";
import { PWAInstallModal } from "./components/PWAInstallModal";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { VoiceStudioModal } from "./components/VoiceStudioModal";
import { PriceWealthScannerModal } from "./components/PriceWealthScannerModal";
import { WealthMarketIntelModal } from "./components/WealthMarketIntelModal";
import { FutureForecastModal } from "./components/FutureForecastModal";
import {
  BodyWellnessScannerModal,
  ScannerModeType,
  ScannerVoiceAction,
} from "./components/BodyWellnessScannerModal";
import { SkillsHubModal } from "./components/SkillsHubModal";
import { LiveVisionObserverModal } from "./components/LiveVisionObserverModal";
import { SelfEvolvingCoreModal } from "./components/SelfEvolvingCoreModal";
import { CompanionWatchModal } from "./components/CompanionWatchModal";
import { AppDrawerModal } from "./components/AppDrawerModal";
import {
  UniversalAppPortalModal,
  ExternalAppTarget,
  resolveExternalAppTarget,
} from "./components/UniversalAppPortalModal";
import { AndroidLauncherModal, AndroidLauncherTab } from "./components/AndroidLauncherModal";
import {
  EvolutionCoreState,
  EvolutionTraits,
  DEFAULT_EVOLUTION_CORE,
  loadEvolutionCore,
  saveEvolutionCore,
  clampTrait,
  applyQuickLocalAdaptation,
  buildEvolutionSystemDirective,
} from "./utils/selfEvolvingCore";
import {
  BrainSyncState,
  computeMemoryDigest,
  createInitialBrainSyncState,
  saveBrainSyncState,
  markBrainSyncPending,
  markBrainSyncing,
  markBrainSynced,
  markBrainSyncError,
} from "./utils/brainSyncState";
import { detectIntelMode } from "./utils/wealthMarketFallback";
import {
  getSavedContacts,
  findContactByNameOrPhone,
  parseWhatsAppVoiceCommand,
  buildWhatsAppNativeUri,
  buildSmsNativeUri,
  triggerNativeUri,
  normalizePhoneDigits,
  getBestNativeDeepLink,
  openFacebookAccountAndPageDirect,
} from "./utils/nativeAppLauncher";
import {
  AndroidAvailabilityStatus,
  AndroidLaunchResult,
  AndroidMultiAppWorkflow,
  discoverAllCompatibleApps,
  findAndroidAppByIdOrName,
  launchAndroidAppWithResult,
  loadAvailabilityMap,
  loadSelectedAppIds,
  loadWorkflows,
  saveAvailabilityMap,
  saveSelectedAppIds,
  saveWorkflows,
} from "./utils/androidLauncherBridge";
import {
  triggerCompleteAppZipDownload,
  triggerMayaAndroidZipDownload,
} from "./utils/downloadZip";
import {
  recordVisitAndGetGap,
  updateLastActiveTimestamp,
  buildOpenGreeting,
  buildDailyCareCheckIn,
  formatCurrentTimeHindi,
  VisitGapInfo,
} from "./utils/timeAwareness";
import { generateFreeMayaReply } from "./utils/mayaFreeBrain";
import {
  JARVIS_EMOTION_CONFIGS,
  detectJarvisEmotionCommand,
  inferJarvisEmotionFromConversation,
  blendVoiceSettingsWithEmotion,
} from "./utils/jarvisEmotions";
import {
  COMPANION_PROFILES,
  detectCompanionSwitchCommand,
  buildCompanionVoiceSettings,
  buildCompanionHandoffGreeting,
  formatPartnerWatchDirective,
  buildMutualWatchSpeech,
} from "./utils/companionDuo";

const STORAGE_KEYS = {
  CONVERSATIONS: "maya_conversations_v3",
  ACTIVE_ID: "maya_active_id_v3",
  MEMORIES: "maya_memories_v3",
  TASKS: "maya_tasks_v3",
  SETTINGS: "maya_settings_v3",
  USERNAME: "maya_username_v3",
  DARK_MODE: "maya_dark_mode_v3",
};

export default function App() {
  // Theme state - sleek futuristic dark mode by default
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DARK_MODE);
    if (saved !== null) return saved === "true";
    return true;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    localStorage.setItem(STORAGE_KEYS.DARK_MODE, String(isDarkMode));
  }, [isDarkMode]);

  // Voice Orb Fullscreen Overlay mode (default: false so the professional ChatGPT center is primary)
  const [isVoiceOrbOpen, setIsVoiceOrbOpen] = useState<boolean>(false);

  // User Profile
  const [userName, setUserName] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.USERNAME) || "Friend";
  });

  const handleUpdateUserName = (name: string) => {
    setUserName(name);
    localStorage.setItem(STORAGE_KEYS.USERNAME, name);
  };

  // Voice Settings tuned cleanly to active companion (Male J.A.R.V.I.S. by default, Female M.A.Y.A. when switched)
  const [voiceSettings, setVoiceSettings] = useState<MayaVoiceSettings>(() => {
    const savedCompanion =
      localStorage.getItem("jarvis_active_companion_v1") === "maya" ? "maya" : "jarvis";
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const maleMigrated = localStorage.getItem("jarvis_male_voice_migrated_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.neuralVoice) {
          parsed.neuralVoice = savedCompanion === "maya" ? "Kore" : "Charon";
          parsed.voiceEngine = "neural";
          parsed.pitch = savedCompanion === "maya" ? 1.04 : 1.0;
          parsed.rate = 1.0;
        }
        // One-time upgrade so J.A.R.V.I.S. starts in crisp Male voice instead of older female saved presets
        if (!maleMigrated) {
          localStorage.setItem("jarvis_male_voice_migrated_v1", "1");
        }
        if (!parsed.mimicProfile) {
          if (savedCompanion === "jarvis" && (parsed.neuralVoice === "Kore" || parsed.neuralVoice === "Zephyr")) {
            parsed.neuralVoice = "Charon";
            parsed.voiceURI = undefined;
            parsed.pitch = 1.0;
            parsed.rate = 1.0;
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed));
          } else if (
            savedCompanion === "maya" &&
            parsed.neuralVoice !== "Kore" &&
            parsed.neuralVoice !== "Zephyr"
          ) {
            parsed.neuralVoice = "Kore";
            parsed.voiceURI = undefined;
            parsed.pitch = 1.04;
            parsed.rate = 1.0;
            localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed));
          }
        }
        return parsed;
      } catch {}
    }
    localStorage.setItem("jarvis_male_voice_migrated_v1", "1");
    return {
      rate: 1.0,
      pitch: savedCompanion === "maya" ? 1.04 : 1.0,
      neuralVoice: savedCompanion === "maya" ? "Kore" : "Charon",
      voiceEngine: "neural",
      mimicProfile: null,
      autoPlaySpeech: true,
    };
  });

  // Dual Companion Features: J.A.R.V.I.S. (Male) & M.A.Y.A. (Female) watching each other
  const [activeCompanion, setActiveCompanion] = useState<CompanionIdentity>(() => {
    const saved = localStorage.getItem("jarvis_active_companion_v1");
    return saved === "maya" ? "maya" : "jarvis";
  });
  const activeCompanionRef = useRef<CompanionIdentity>(activeCompanion);

  const [companionActivityLog, setCompanionActivityLog] = useState<CompanionActivityEntry[]>(() => {
    try {
      const saved = localStorage.getItem("jarvis_companion_activity_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 40);
      }
    } catch {}
    return [
      {
        id: "init-watch-1",
        actor: "jarvis",
        observer: "maya",
        actionType: "summon",
        summary: "J.A.R.V.I.S. initialized in Male role while M.A.Y.A. watches quietly.",
        timestamp: Date.now() - 60000,
      },
    ];
  });
  const companionActivityRef = useRef<CompanionActivityEntry[]>(companionActivityLog);
  const [isCompanionWatchOpen, setIsCompanionWatchOpen] = useState(false);

  useEffect(() => {
    activeCompanionRef.current = activeCompanion;
    localStorage.setItem("jarvis_active_companion_v1", activeCompanion);
  }, [activeCompanion]);

  useEffect(() => {
    companionActivityRef.current = companionActivityLog;
    try {
      localStorage.setItem(
        "jarvis_companion_activity_v1",
        JSON.stringify(companionActivityLog.slice(0, 40))
      );
    } catch {}
  }, [companionActivityLog]);

  const logCompanionAction = useCallback(
    (
      actor: CompanionIdentity,
      actionType: CompanionActivityEntry["actionType"],
      summary: string,
      emotion?: JarvisEmotion
    ) => {
      const observer: CompanionIdentity = actor === "maya" ? "jarvis" : "maya";
      const entry: CompanionActivityEntry = {
        id: `${actor}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actor,
        observer,
        actionType,
        summary,
        emotion,
        timestamp: Date.now(),
      };
      setCompanionActivityLog((prev) => {
        const next = [entry, ...prev].slice(0, 40);
        companionActivityRef.current = next;
        return next;
      });
    },
    []
  );

  // Persist partner-specific voice profile whenever settings change
  const handleUpdateVoiceSettings = (settings: MayaVoiceSettings) => {
    setVoiceSettings(settings);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    try {
      localStorage.setItem(
        `jarvis_voice_profile_${activeCompanionRef.current}_v1`,
        JSON.stringify({
          neuralVoice: settings.neuralVoice,
          pitch: settings.pitch,
          rate: settings.rate,
        })
      );
    } catch {}
  };

  // Speech Hook
  const {
    isSpeaking,
    isListening,
    availableVoices,
    speechError,
    speak: rawSpeak,
    stopSpeaking,
    startListening,
    stopListening,
  } = useSpeech(voiceSettings);

  // J.A.R.V.I.S. & M.A.Y.A. Living Emotions (Ansoo, Muskrahat, Dil, Khushi, Gham, Romantic)
  const [activeEmotion, setActiveEmotion] = useState<JarvisEmotion>(() => {
    const saved = localStorage.getItem("jarvis_active_emotion_v1") as JarvisEmotion | null;
    if (saved && saved in JARVIS_EMOTION_CONFIGS) return saved;
    return "neutral";
  });
  const [autoEmotionEnabled, setAutoEmotionEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem("jarvis_auto_emotion_v1");
    return saved !== null ? saved === "true" : true;
  });
  const activeEmotionRef = useRef<JarvisEmotion>(activeEmotion);

  useEffect(() => {
    activeEmotionRef.current = activeEmotion;
    localStorage.setItem("jarvis_active_emotion_v1", activeEmotion);
  }, [activeEmotion]);

  useEffect(() => {
    localStorage.setItem("jarvis_auto_emotion_v1", String(autoEmotionEnabled));
  }, [autoEmotionEnabled]);

  const speak = useCallback(
    (
      text: string,
      onEnd?: () => void,
      overrideSettings?: MayaVoiceSettings,
      explicitEmotion?: JarvisEmotion,
      explicitCompanion?: CompanionIdentity
    ) => {
      const targetCompanion = explicitCompanion ?? activeCompanionRef.current;
      const targetEmotion: JarvisEmotion =
        targetCompanion === "maya" ? explicitEmotion ?? activeEmotionRef.current : "neutral";
      const base = overrideSettings || voiceSettings;
      const expressiveSettings = blendVoiceSettingsWithEmotion(
        base,
        targetEmotion,
        targetCompanion
      );
      rawSpeak(text, onEnd, expressiveSettings);
    },
    [rawSpeak, voiceSettings]
  );

  const handleSwitchCompanion = useCallback(
    (target: CompanionIdentity, options?: { silent?: boolean }) => {
      const previous = activeCompanionRef.current;

      // Save current companion's voice preferences before switching
      try {
        localStorage.setItem(
          `jarvis_voice_profile_${previous}_v1`,
          JSON.stringify({
            neuralVoice: voiceSettings.neuralVoice,
            pitch: voiceSettings.pitch,
            rate: voiceSettings.rate,
          })
        );
      } catch {}

      let savedTargetVoice: Partial<MayaVoiceSettings> | null = null;
      try {
        const raw = localStorage.getItem(`jarvis_voice_profile_${target}_v1`);
        if (raw) savedTargetVoice = JSON.parse(raw);
      } catch {}

      const nextVoiceSettings = buildCompanionVoiceSettings(
        target,
        voiceSettings,
        savedTargetVoice
      );

      activeCompanionRef.current = target;
      setActiveCompanion(target);
      setVoiceSettings(nextVoiceSettings);
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(nextVoiceSettings));

      // Clear Maya emotional overlays immediately whenever J.A.R.V.I.S. Male mode takes over
      if (target === "jarvis") {
        setActiveEmotion("neutral");
        activeEmotionRef.current = "neutral";
        setIsInnocentNotice(false);
      }

      const logEmotion = target === "maya" ? activeEmotionRef.current : "neutral";

      logCompanionAction(
        target,
        "handoff",
        target === "maya"
          ? "Maya Female voice aur Maya features mein aa gayin (Jarvis ki harkato par nazar)."
          : "J.A.R.V.I.S. pure Male voice role mein aaya (Maya features band, Maya par nazar).",
        logEmotion
      );

      if (options?.silent) {
        return;
      }

      const greeting = buildCompanionHandoffGreeting(
        target,
        previous,
        companionActivityRef.current,
        userName
      );

      setAssistantReplySnippet(greeting);
      speak(
        greeting,
        () => {
          if (isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        },
        nextVoiceSettings,
        logEmotion,
        target
      );
    },
    [voiceSettings, userName, logCompanionAction, speak]
  );

  const handleSpeakWatchReport = useCallback(() => {
    const report = buildMutualWatchSpeech(
      activeCompanionRef.current,
      companionActivityRef.current,
      userName
    );
    setAssistantReplySnippet(report);
    speak(report, () => {
      if (isContinuousVoice) {
        setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
      }
    });
  }, [speak, userName]);

  const handleSelectEmotion = useCallback(
    (nextEmotion: JarvisEmotion, customText?: string) => {
      if (activeCompanionRef.current !== "maya") {
        const msg =
          "Ye emotion feature M.A.Y.A. ka hai. Ansoo, Muskrahat, Dil, Khushi, Gham aur Romantic features ke liye bas 'Maya' boliye!";
        setAssistantReplySnippet(msg);
        speak(msg, () => {
          if (isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        });
        return;
      }

      setActiveEmotion(nextEmotion);
      activeEmotionRef.current = nextEmotion;
      const cfg = JARVIS_EMOTION_CONFIGS[nextEmotion];
      const baseMsg =
        customText ||
        cfg.confirmReply(userName && userName !== "Friend" ? userName : "dost");
      const msg = baseMsg
        .replace(/\bkar raha hoon\b/gi, "kar rahi hoon")
        .replace(/\bready hoon\b/gi, "ready hoon")
        .replace(/\bkehta hoon\b/gi, "kehti hoon")
        .replace(/\bkhada hoon\b/gi, "khadi hoon")
        .replace(/\bsakta hoon\b/gi, "sakti hoon")
        .replace(/\bmehsoos kar raha\b/gi, "mehsoos kar rahi")
        .replace(/\brehta hoon\b/gi, "rehti hoon");

      logCompanionAction(
        "maya",
        "emotion",
        `Maya ne "${cfg.label}" emotion express kiya.`,
        nextEmotion
      );

      setAssistantReplySnippet(msg);
      speak(
        msg,
        () => {
          if (isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        },
        undefined,
        nextEmotion,
        "maya"
      );
    },
    [speak, userName, logCompanionAction]
  );

  const handleToggleAutoEmotion = useCallback(() => {
    if (activeCompanionRef.current !== "maya") {
      const msg =
        "Auto Emotion feature sirf M.A.Y.A. mode mein chalta hai. Maya features chalu karne ke liye bas 'Maya' boliye!";
      setAssistantReplySnippet(msg);
      speak(msg);
      return;
    }

    setAutoEmotionEnabled((prev) => {
      const next = !prev;
      const msg = next
        ? "Maya Auto Emotion Engine ON hai! Ab main aapke har jazbaat — ansoo, muskrahat, dil, khushi, gham aur romantic mood — ke hisaab se react karungi."
        : "Auto Emotion Engine OFF kar diya hai. Aap neeche bar se khud koi bhi Maya emotion select kar sakte hain.";
      setAssistantReplySnippet(msg);
      speak(msg, undefined, undefined, activeEmotionRef.current, "maya");
      return next;
    });
  }, [speak]);

  // Quick Voice Styles: Authentic Normal Human Male voices
  const VOICE_STYLES = [
    { id: "normal_human", name: "Normal Male (Charon)", neuralVoice: "Charon" as const, pitch: 1.0, rate: 1.0 },
    { id: "warm_deep_human", name: "Deep Male (Fenrir)", neuralVoice: "Fenrir" as const, pitch: 0.96, rate: 0.98 },
    { id: "friendly_human", name: "Friendly Male (Puck)", neuralVoice: "Puck" as const, pitch: 1.0, rate: 1.0 },
  ];
  const [currentVoiceIndex, setCurrentVoiceIndex] = useState(0);

  const handleQuickVoiceChange = () => {
    const nextIndex = (currentVoiceIndex + 1) % VOICE_STYLES.length;
    setCurrentVoiceIndex(nextIndex);
    const selected = VOICE_STYLES[nextIndex];
    const newSettings: MayaVoiceSettings = {
      ...voiceSettings,
      neuralVoice: selected.neuralVoice,
      voiceEngine: "neural",
      mimicProfile: null,
      voiceURI: undefined,
      pitch: selected.pitch,
      rate: selected.rate,
      autoPlaySpeech: true,
    };
    handleUpdateVoiceSettings(newSettings);
    const alertMsg = `Voice changed! Ab main J.A.R.V.I.S. ${selected.name} aawaz mein baat kar raha hoon.`;
    setAssistantReplySnippet(alertMsg);
    speak(alertMsg, undefined, newSettings);
  };

  // Persona State
  const [currentPersona, setCurrentPersona] = useState<PersonaPreset>(PERSONA_PRESETS[0]);

  // Memory & Tasks
  const [memories, setMemories] = useState<MemoryItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.MEMORIES);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_MEMORIES;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(memories));
  }, [memories]);

  const [tasks, setTasks] = useState<TaskItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TASKS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return [
      {
        id: "t-1",
        title: "Try saying: 'Open YouTube' or 'Open Weather'",
        completed: false,
        createdAt: Date.now(),
      },
    ];
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
  }, [tasks]);

  // Conversations State
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    const initialConvId = "conv-" + Date.now();
    return [
      {
        id: initialConvId,
        title: "J.A.R.V.I.S.",
        personaId: PERSONA_PRESETS[0].id,
        updatedAt: Date.now(),
        messages: [
          {
            id: "msg-welcome",
            role: "assistant",
            content: `Hello ${userName}! J.A.R.V.I.S. online hai aur aapka poora khyal rakhne ke liye ready hai. Boliye aaj kya kaam hai, ya kisi person ki voice suna kar copy karwani ho to mujhe batayein!`,
            timestamp: Date.now(),
          },
        ],
      },
    ];
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_ID);
    if (saved) return saved;
    return conversations[0]?.id || "conv-1";
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
  }, [conversations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_ID, activeConversationId);
  }, [activeConversationId]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  useEffect(() => {
    if (activeConversation?.personaId) {
      const p = PERSONA_PRESETS.find((x) => x.id === activeConversation.personaId);
      if (p) setCurrentPersona(p);
    }
  }, [activeConversationId]);

  // Input & Generation states
  const [input, setInput] = useState("");
  const [attachedImage, setAttachedImage] = useState<MessageImage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeThinkingQuestion, setActiveThinkingQuestion] = useState("");
  const [hudViewMode, setHudViewMode] = useState<"new" | "classic">(() => {
    try {
      return localStorage.getItem("maya_hud_view_mode_v1") === "classic" ? "classic" : "new";
    } catch {
      return "new";
    }
  });
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [liveVoiceTranscript, setLiveVoiceTranscript] = useState("");
  const [assistantReplySnippet, setAssistantReplySnippet] = useState<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);

  // Proactive "Maya khud se baatein kre" mode (off by default so Maya only replies to what user asks)
  const [isProactiveMode, setIsProactiveMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("maya_proactive_mode");
    return saved !== null ? saved === "true" : false;
  });

  const handleToggleProactiveMode = () => {
    setIsProactiveMode((prev) => {
      const next = !prev;
      localStorage.setItem("maya_proactive_mode", String(next));
      return next;
    });
  };

  // Continuous Hands-Free Full-Duplex Voice + Zero-Touch Barge-In
  const [isHandsFreeLive, setIsHandsFreeLive] = useState<boolean>(() => {
    const saved = localStorage.getItem("maya_handsfree_live_v1");
    return saved !== null ? saved === "true" : true;
  });
  const [isWakeWordEnabled, setIsWakeWordEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem("maya_wake_word_v1");
    return saved !== null ? saved === "true" : true;
  });
  const handleToggleWakeWord = useCallback(() => {
    setIsWakeWordEnabled((prev) => {
      const next = !prev;
      localStorage.setItem("maya_wake_word_v1", String(next));
      return next;
    });
  }, []);
  const [isContinuousVoice] = useState<boolean>(true);
  const lastInteractionRef = useRef<number>(Date.now());
  const hasArmedMicRef = useRef<boolean>(false);
  const processVoiceCommandRef = useRef<(transcript: string) => void>(() => {});
  const wakePermissionBlockedRef = useRef<boolean>(false);

  // Modals state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMultiAgentOpen, setIsMultiAgentOpen] = useState(false);
  const [multiAgentInitialTab, setMultiAgentInitialTab] = useState<"search" | "multiagent">("multiagent");
  const [multiAgentInitialQuery, setMultiAgentInitialQuery] = useState("");
  const [isEvolutionCoreOpen, setIsEvolutionCoreOpen] = useState(false);
  const [isEvolvingArchitecture, setIsEvolvingArchitecture] = useState(false);
  const [evolutionCore, setEvolutionCore] = useState<EvolutionCoreState>(() => loadEvolutionCore());
  const [brainSyncState, setBrainSyncState] = useState<BrainSyncState>(() =>
    createInitialBrainSyncState(memories, evolutionCore)
  );
  const lastKnownMemoryDigestRef = useRef<string>(computeMemoryDigest(memories));

  useEffect(() => {
    saveEvolutionCore(evolutionCore);
  }, [evolutionCore]);

  useEffect(() => {
    saveBrainSyncState(brainSyncState);
  }, [brainSyncState]);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [isTasksOpen, setIsTasksOpen] = useState(false);
  const [isMemoryOpen, setIsMemoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeBuiltInApp, setActiveBuiltInApp] = useState<AppId | null>(null);
  const [briefingData, setBriefingData] = useState<DailyBriefingData | null>(null);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false);
  const [whatsappPrefill, setWhatsappPrefill] = useState<WhatsAppPrefill | null>(null);
  const [whatsappAutoListenNonce, setWhatsappAutoListenNonce] = useState(0);
  const [whatsappVoiceAction, setWhatsappVoiceAction] = useState<{ id: number; command: string } | null>(null);
  const [isVideoPostOpen, setIsVideoPostOpen] = useState(false);
  const [isPWAInstallOpen, setIsPWAInstallOpen] = useState(false);
  const [isVoiceStudioOpen, setIsVoiceStudioOpen] = useState(false);
  const [isPriceScannerOpen, setIsPriceScannerOpen] = useState(false);
  const [isBodyScannerOpen, setIsBodyScannerOpen] = useState(false);
  const [bodyScannerInitialMode, setBodyScannerInitialMode] = useState<ScannerModeType>("auto");
  const [scannerVoiceAction, setScannerVoiceAction] = useState<ScannerVoiceAction | null>(null);
  const [builtInVoiceAction, setBuiltInVoiceAction] = useState<{
    id: number;
    command: string;
    silent?: boolean;
  } | null>(null);
  const [priceScannerVoiceAction, setPriceScannerVoiceAction] = useState<{ id: number; command: string } | null>(null);
  const [forbiddenRules, setForbiddenRules] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("maya_forbidden_rules_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("maya_forbidden_rules_v1", JSON.stringify(forbiddenRules.slice(0, 15)));
    } catch {
      // ignore
    }
  }, [forbiddenRules]);
  const [isInnocentNotice, setIsInnocentNotice] = useState(false);
  const innocentNoticeTimerRef = useRef<number | null>(null);
  const [cameraZoom, setCameraZoom] = useState<number>(1.0);
  const cameraZoomRef = useRef<number>(1.0);
  useEffect(() => {
    cameraZoomRef.current = cameraZoom;
  }, [cameraZoom]);
  const [isWealthIntelOpen, setIsWealthIntelOpen] = useState(false);
  const [wealthIntelQuery, setWealthIntelQuery] = useState("");
  const [wealthIntelMode, setWealthIntelMode] = useState<"person_wealth" | "market_price" | "auto">("auto");
  const [isFutureOpen, setIsFutureOpen] = useState(false);
  const [futureInitialQuery, setFutureInitialQuery] = useState("");
  const [videoPostInitialPlatform, setVideoPostInitialPlatform] = useState<string>("");
  const [isTaskRemindersMuted, setIsTaskRemindersMuted] = useState<boolean>(() => {
    const saved = localStorage.getItem("maya_task_reminders_muted");
    return saved !== null ? saved === "true" : true;
  });
  const [isSkillsHubOpen, setIsSkillsHubOpen] = useState(false);
  const [isLiveVisionOpen, setIsLiveVisionOpen] = useState(false);
  const [liveVisionVoiceAction, setLiveVisionVoiceAction] = useState<{ id: number; command: string } | null>(null);
  const [isCharacterHubOpen, setIsCharacterHubOpen] = useState(false);
  const [isVoiceCloneRecording, setIsVoiceCloneRecording] = useState(false);
  const [isAppDrawerOpen, setIsAppDrawerOpen] = useState(false);
  const [externalAppTarget, setExternalAppTarget] = useState<ExternalAppTarget | null>(null);
  const [isAndroidLauncherOpen, setIsAndroidLauncherOpen] = useState(false);
  const [androidLauncherTab, setAndroidLauncherTab] = useState<AndroidLauncherTab>("launcher");
  const [selectedAndroidApps, setSelectedAndroidApps] = useState<string[]>(() => loadSelectedAppIds());
  const [androidAvailabilityMap, setAndroidAvailabilityMap] = useState<Record<string, AndroidAvailabilityStatus>>(
    () => loadAvailabilityMap()
  );
  const [androidWorkflows, setAndroidWorkflows] = useState<AndroidMultiAppWorkflow[]>(() => loadWorkflows());
  const [androidErrorBanner, setAndroidErrorBanner] = useState<AndroidLaunchResult | null>(null);
  const [pendingAutoWorkflowId, setPendingAutoWorkflowId] = useState<string | null>(null);
  const [videoPostAutoAction, setVideoPostAutoAction] = useState<{
    id: number;
    mode: "auto_improve" | "auto_play";
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConversation?.messages, isLoading]);

  // Maya's current animated avatar state
  const getMayaState = (): MayaState => {
    if (isLoading) return "thinking";
    if (isSpeaking) return "speaking";
    if (isListening) return "listening";
    return "idle";
  };

  // Exact Visit Gap & Whole-Day Time Awareness ("jab me open kro to ose pata ho ke aap ne mujhe itne ghante baad khola he")
  const visitGapRef = useRef<VisitGapInfo>(recordVisitAndGetGap());
  const hasSpokenWelcomeRef = useRef(false);

  const playFriendWelcome = useCallback(() => {
    if (hasSpokenWelcomeRef.current) return;
    hasSpokenWelcomeRef.current = true;
    const greetingText = buildOpenGreeting(
      visitGapRef.current,
      userName,
      activeCompanionRef.current
    );
    speak(greetingText);
  }, [speak, userName]);

  // Speak gap-aware greeting on open (and arm hands-free voice on permission / first gesture)
  useEffect(() => {
    const timer = setTimeout(() => {
      playFriendWelcome();
    }, 900);

    // Check if microphone permission was already granted for instant zero-touch listening
    if (navigator.permissions && typeof navigator.permissions.query === "function") {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((status) => {
          if (status.state === "granted") {
            hasArmedMicRef.current = true;
            if (isHandsFreeLive) {
              setTimeout(() => {
                handleStartListeningDirect({ allowWhileSpeaking: true });
              }, 1100);
            }
          }
        })
        .catch(() => {
          // ignore if permissions API unsupported
        });
    }

    const handleFirstGesture = () => {
      updateLastActiveTimestamp();
      hasArmedMicRef.current = true;
      if (!isSpeaking && !hasSpokenWelcomeRef.current) {
        playFriendWelcome();
      }
      if (isHandsFreeLive && !isListening) {
        setTimeout(() => {
          handleStartListeningDirect({ allowWhileSpeaking: true });
        }, 300);
      }
    };

    window.addEventListener("pointerdown", handleFirstGesture, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", handleFirstGesture);
    };
  }, [playFriendWelcome, isSpeaking, isHandsFreeLive, isListening]);

  // Continuously track active timestamp so reopening Maya always knows exact hours & minutes elapsed
  useEffect(() => {
    const keepAlive = setInterval(() => {
      updateLastActiveTimestamp();
    }, 15000);

    const handleVisibilityOrExit = () => {
      updateLastActiveTimestamp();
    };

    document.addEventListener("visibilitychange", handleVisibilityOrExit);
    window.addEventListener("pagehide", handleVisibilityOrExit);
    window.addEventListener("beforeunload", handleVisibilityOrExit);

    return () => {
      clearInterval(keepAlive);
      document.removeEventListener("visibilitychange", handleVisibilityOrExit);
      window.removeEventListener("pagehide", handleVisibilityOrExit);
      window.removeEventListener("beforeunload", handleVisibilityOrExit);
      updateLastActiveTimestamp();
    };
  }, []);

  // Start listening directly with zero-touch barge-in
  const handleStartListeningDirect = async (options?: { allowWhileSpeaking?: boolean }) => {
    hasArmedMicRef.current = true;
    if (!hasSpokenWelcomeRef.current) {
      hasSpokenWelcomeRef.current = true;
    }
    const allowWhileSpeaking = options?.allowWhileSpeaking ?? false;
    if (isSpeaking && !allowWhileSpeaking) {
      stopSpeaking();
    }
    setLiveVoiceTranscript("");

    startListening(
      (transcript) => {
        processVoiceCommandRef.current(transcript);
      },
      (interim) => {
        lastInteractionRef.current = Date.now();
        setLiveVoiceTranscript(interim);
      },
      {
        bargeInWhileSpeaking: allowWhileSpeaking || isHandsFreeLive,
        onBargeIn: () => {
          lastInteractionRef.current = Date.now();
          setSpeakingMessageId(null);
        },
      }
    );
  };

  // Keep Full-Duplex Hands-Free Mic ALWAYS alive inside ANY app/modal (pause only while capturing audio sample for voice cloning)
  useEffect(() => {
    const modalHasOwnMic = isVoiceCloneRecording;

    if (
      !isHandsFreeLive ||
      !hasArmedMicRef.current ||
      modalHasOwnMic ||
      isLoading ||
      speechError ||
      document.hidden
    ) {
      return;
    }

    if (!isListening) {
      const delay = isSpeaking ? 420 : 650;
      const timer = setTimeout(() => {
        handleStartListeningDirect({ allowWhileSpeaking: true });
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [
    isHandsFreeLive,
    isListening,
    isSpeaking,
    isLoading,
    speechError,
    isVoiceCloneRecording,
  ]);

  // Passive Wake-Up Model ("Hey Jarvis" / "Jarvis") when idle & mic not actively streaming
  useEffect(() => {
    const anyModalUsingMicOrCam =
      isVoiceStudioOpen ||
      isVoiceCloneRecording ||
      isBodyScannerOpen ||
      isPriceScannerOpen ||
      isLiveVisionOpen;

    if (
      !isWakeWordEnabled ||
      isListening ||
      isSpeaking ||
      isLoading ||
      anyModalUsingMicOrCam ||
      wakePermissionBlockedRef.current ||
      typeof window === "undefined" ||
      document.hidden
    ) {
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    let cancelled = false;
    let wakeRec: any = null;
    let restartTimer: ReturnType<typeof setTimeout> | null = null;

    const startWakeLoop = () => {
      if (cancelled || wakePermissionBlockedRef.current) return;
      try {
        wakeRec = new SpeechRecognition();
        wakeRec.continuous = true;
        wakeRec.interimResults = true;
        wakeRec.lang = "en-IN";

        wakeRec.onresult = (event: any) => {
          if (cancelled) return;
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const txt = (event.results[i]?.[0]?.transcript || "").trim();
            if (!txt) continue;
            const parsedWake = extractWakeWordCommand(txt);
            if (parsedWake.woken) {
              // Stop wake recognizer cleanly before activating command/full listening
              cancelled = true;
              try {
                wakeRec.abort();
              } catch {}
              hasArmedMicRef.current = true;
              lastInteractionRef.current = Date.now();
              const calledMaya = /\bmaya\b/i.test(txt);
              const calledJarvis = /\b(?:jarvis|j\.?a\.?r\.?v\.?i\.?s\.?)\b/i.test(txt);

              if (parsedWake.command.length > 1) {
                if (calledMaya && activeCompanionRef.current !== "maya") {
                  handleSwitchCompanion("maya", { silent: true });
                } else if (calledJarvis && activeCompanionRef.current !== "jarvis") {
                  handleSwitchCompanion("jarvis", { silent: true });
                }
                processVoiceCommandRef.current(parsedWake.command);
              } else if (calledMaya) {
                handleSwitchCompanion("maya");
              } else if (calledJarvis) {
                handleSwitchCompanion("jarvis");
              } else {
                const wakeReply =
                  activeCompanionRef.current === "maya"
                    ? "Haanji, Maya sun rahi hai! Boliye kya baat karni hai?"
                    : "Haanji, J.A.R.V.I.S. sun raha hai! Boliye kya karna hai?";
                setAssistantReplySnippet(wakeReply);
                speak(wakeReply, () => {
                  setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 300);
                });
              }
              return;
            }
          }
        };

        wakeRec.onerror = (err: any) => {
          if (err?.error === "not-allowed" || err?.error === "service-not-allowed") {
            wakePermissionBlockedRef.current = true;
          }
        };

        wakeRec.onend = () => {
          if (!cancelled && !wakePermissionBlockedRef.current) {
            restartTimer = setTimeout(startWakeLoop, 800);
          }
        };

        wakeRec.start();
      } catch {
        // Ignore browser autoplay/mic permission restrictions silently
      }
    };

    const bootTimer = setTimeout(startWakeLoop, 500);

    return () => {
      cancelled = true;
      clearTimeout(bootTimer);
      if (restartTimer) clearTimeout(restartTimer);
      if (wakeRec) {
        try {
          wakeRec.abort();
        } catch {}
      }
    };
  }, [
    isWakeWordEnabled,
    isListening,
    isSpeaking,
    isLoading,
    isVoiceStudioOpen,
    isVoiceCloneRecording,
    isBodyScannerOpen,
    isPriceScannerOpen,
    isLiveVisionOpen,
  ]);

  // Maya initiates caring girl-like conversation & time check-ins ("mera poore time ka khyal rakhe")
  const triggerProactiveThought = async (forced = false) => {
    if (!forced && (isSpeaking || isLoading)) return;
    lastInteractionRef.current = Date.now();
    updateLastActiveTimestamp();

    const activeTaskTitles = isTaskRemindersMuted
      ? []
      : tasks.filter((t) => !t.completed).map((t) => t.title);
    const thoughtText = buildDailyCareCheckIn(userName, activeTaskTitles);

    // Append silently to internal chat history (main orb screen stays 100% text-free)
    const proactiveMsgId = "maya-proactive-" + Date.now();
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeConversation.id) {
          return {
            ...c,
            updatedAt: Date.now(),
            messages: [
              ...c.messages,
              {
                id: proactiveMsgId,
                role: "assistant",
                content: thoughtText,
                timestamp: Date.now(),
              },
            ],
          };
        }
        return c;
      })
    );

    setIsInnocentNotice(true);
    if (innocentNoticeTimerRef.current) window.clearTimeout(innocentNoticeTimerRef.current);
    innocentNoticeTimerRef.current = window.setTimeout(() => setIsInnocentNotice(false), 9000);

    // Speak full thought in clean human woman voice; barge-in listener stays ready mid-sentence!
    speak(thoughtText, () => {
      if (isContinuousVoice && isHandsFreeLive && !isListening) {
        setTimeout(() => {
          handleStartListeningDirect({ allowWhileSpeaking: true });
        }, 450);
      }
    });
  };

  // Gentle care check-in loop: spaced calmly at 2 minutes and never nags tasks repeatedly
  useEffect(() => {
    if (!isProactiveMode) return;

    const interval = setInterval(() => {
      const modalBlocking =
        isWhatsAppOpen ||
        isVoiceStudioOpen ||
        isVoiceCloneRecording ||
        isSkillsHubOpen ||
        isLiveVisionOpen ||
        isCharacterHubOpen;
      if (modalBlocking || document.hidden) return;
      const timeSince = Date.now() - lastInteractionRef.current;
      if (timeSince >= 120000 && !isSpeaking && !isLoading) {
        lastInteractionRef.current = Date.now();
        triggerProactiveThought();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [
    isProactiveMode,
    isTaskRemindersMuted,
    isSpeaking,
    isLoading,
    currentPersona,
    tasks,
    userName,
    isWhatsAppOpen,
    isVoiceStudioOpen,
    isVoiceCloneRecording,
    isSkillsHubOpen,
    isLiveVisionOpen,
    isCharacterHubOpen,
  ]);

  const clearOpenOverlays = useCallback((except?: "price" | "body" | "whatsapp" | "videopost" | "future" | "wealth" | "tasks" | "memory" | "settings" | "briefing" | "voicestudio" | "pwa" | "builtin" | "skillshub" | "livevision" | "character" | "multiagent" | "history" | "evolution" | "companionwatch" | "appdrawer" | "portal" | "androidlauncher") => {
    if (except !== "history") setIsSidebarOpen(false);
    if (except !== "multiagent") setIsMultiAgentOpen(false);
    if (except !== "evolution") setIsEvolutionCoreOpen(false);
    if (except !== "companionwatch") setIsCompanionWatchOpen(false);
    if (except !== "appdrawer") setIsAppDrawerOpen(false);
    if (except !== "portal") setExternalAppTarget(null);
    if (except !== "androidlauncher") setIsAndroidLauncherOpen(false);
    if (except !== "briefing") setIsBriefingOpen(false);
    if (except !== "tasks") setIsTasksOpen(false);
    if (except !== "memory") setIsMemoryOpen(false);
    if (except !== "settings") setIsSettingsOpen(false);
    if (except !== "builtin") setActiveBuiltInApp(null);
    if (except !== "whatsapp") setIsWhatsAppOpen(false);
    if (except !== "videopost") setIsVideoPostOpen(false);
    if (except !== "pwa") setIsPWAInstallOpen(false);
    if (except !== "voicestudio") setIsVoiceStudioOpen(false);
    if (except !== "character") setIsCharacterHubOpen(false);
    if (except !== "skillshub") setIsSkillsHubOpen(false);
    if (except !== "livevision") {
      setIsLiveVisionOpen(false);
      setLiveVisionVoiceAction(null);
    }
    if (except !== "price") {
      setIsPriceScannerOpen(false);
      setCameraZoom(1.0);
    }
    if (except !== "body") {
      setIsBodyScannerOpen(false);
      setBodyScannerInitialMode("auto");
      setScannerVoiceAction(null);
    }
    if (except !== "wealth") {
      setIsWealthIntelOpen(false);
      setWealthIntelQuery("");
    }
    if (except !== "future") {
      setIsFutureOpen(false);
      setFutureInitialQuery("");
    }
  }, []);

  const runEvolutionCycle = useCallback(
    async (silent = false) => {
      if (isEvolvingArchitecture) return;
      setIsEvolvingArchitecture(true);
      setBrainSyncState((prev) => markBrainSyncing(prev, memories, evolutionCore.generation));
      try {
        const recentMessages = (activeConversation?.messages || [])
          .slice(-12)
          .map((m) => ({ role: m.role, content: m.content.slice(0, 300) }));

        const resp = await fetch("/api/evolve-architecture", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userName,
            recentMessages,
            activeTasks: tasks.filter((t) => !t.completed).map((t) => t.title),
            memories: memories.map((m) => m.content),
            currentCore: {
              generation: evolutionCore.generation,
              traits: evolutionCore.traits,
              learnedDirectives: evolutionCore.learnedDirectives,
            },
          }),
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const data = await resp.json();

        const deltas = data.traitDeltas || {};
        const nextGen = evolutionCore.generation + 1;
        const newDirs: string[] = Array.isArray(data.newDirectives) ? data.newDirectives : [];

        setEvolutionCore((prev) => {
          const mergedDirectives = [
            ...newDirs.filter(
              (d) => typeof d === "string" && d.trim() && !prev.learnedDirectives.includes(d.trim())
            ),
            ...prev.learnedDirectives,
          ].slice(0, 10);

          const nextPatterns = Array.isArray(data.detectedPatterns) && data.detectedPatterns.length > 0
            ? data.detectedPatterns
            : prev.detectedPatterns;

          return {
            ...prev,
            generation: prev.generation + 1,
            lastEvolvedAt: Date.now(),
            traits: {
              warmth: clampTrait(prev.traits.warmth + (Number(deltas.warmth) || 0)),
              speedConciseness: clampTrait(prev.traits.speedConciseness + (Number(deltas.speedConciseness) || 0)),
              proactivity: clampTrait(prev.traits.proactivity + (Number(deltas.proactivity) || 0)),
              analyticalDepth: clampTrait(prev.traits.analyticalDepth + (Number(deltas.analyticalDepth) || 0)),
            },
            learnedDirectives: mergedDirectives,
            detectedPatterns: nextPatterns,
            evolutionLog: [
              {
                id: "evo-" + Date.now(),
                generation: prev.generation + 1,
                timestamp: Date.now(),
                summary:
                  data.evolutionSummary ||
                  `Generation ${prev.generation + 1} upgraded from recent conversations & memories.`,
                deltaDirectives: newDirs,
              },
              ...prev.evolutionLog,
            ].slice(0, 12),
          };
        });

        setBrainSyncState((prev) =>
          markBrainSynced(prev, memories, nextGen, data.evolutionSummary)
        );

        if (!silent && data.evolutionSummary) {
          speak(`Evolution Generation ${nextGen} complete! ${data.evolutionSummary}`);
        }
      } catch {
        setBrainSyncState((prev) => markBrainSyncError(prev, "Server evolution sync retry ready"));
        if (!silent) {
          speak("Self-evolving baseline sync ho gaya hai!");
        }
      } finally {
        setIsEvolvingArchitecture(false);
      }
    },
    [isEvolvingArchitecture, activeConversation?.messages, userName, tasks, memories, evolutionCore, speak]
  );

  // Sync Maya's internal memory state with server-side evolution data whenever memories change
  useEffect(() => {
    const nextDigest = computeMemoryDigest(memories);
    if (nextDigest === lastKnownMemoryDigestRef.current) return;
    lastKnownMemoryDigestRef.current = nextDigest;

    setBrainSyncState((prev) => markBrainSyncPending(prev, memories));
    if (!evolutionCore.autoEvolveEnabled) return;

    const timer = window.setTimeout(() => {
      runEvolutionCycle(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [memories, evolutionCore.autoEvolveEnabled, runEvolutionCycle]);

  const handleToggleTaskRemindersMuted = useCallback(() => {
    setIsTaskRemindersMuted((prev) => {
      const next = !prev;
      localStorage.setItem("maya_task_reminders_muted", String(next));
      return next;
    });
  }, []);

  const isMuteTaskReminderCommand = (raw: string): boolean => {
    const t = raw.toLowerCase().trim();
    return (
      /\b(?:task|kaam|remind(?:er|ers)?|yaad)\b.*\b(?:baar\s*baar|bar\s*bar|again\s+and\s+again|repeat|na\s+k(?:a?r(?:e|o|ae|na)|re)|mat\s+k(?:a?r(?:e|o|ae)|ar)|mat\s+dil(?:a|ao|ana)|band|stop|don'?t|never|no\s+more)\b/i.test(
        t
      ) ||
      /\b(?:baar\s*baar|bar\s*bar)\b.*\b(?:remind(?:er|ers)?|yaad|task|kaam|bol|mat|na\s+k(?:a?r(?:e|o|ae)|re))\b/i.test(
        t
      )
    );
  };

  const applyMuteTaskReminders = (rawTranscript: string) => {
    stopSpeaking();
    try {
      abortControllerRef.current?.abort();
    } catch {
      // ignore
    }
    setIsLoading(false);
    setIsTaskRemindersMuted(true);
    localStorage.setItem("maya_task_reminders_muted", "true");
    setForbiddenRules((prev) => [
      "Baar baar koi task remind mat karna",
      ...prev.filter((r) => !r.toLowerCase().includes("task remind")),
    ].slice(0, 15));
    handleAddMemory("User forbade J.A.R.V.I.S. from repeating task reminders", "preference");
    const ack =
      "Ji bilkul, ab main aapko koi bhi task baar-baar remind nahi karunga. Sirf jab aap khud poochenge tabhi bataunga!";
    setAssistantReplySnippet(ack);
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: Date.now(),
              messages: [
                ...c.messages,
                { id: "u-" + Date.now(), role: "user", content: rawTranscript, timestamp: Date.now() },
                { id: "a-" + (Date.now() + 1), role: "assistant", content: ack, timestamp: Date.now() + 1 },
              ],
            }
          : c
      )
    );
    speak(ack, () => {
      if (isContinuousVoice) {
        setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
      }
    });
  };

  // Launch any integrated app (internal or external)
  const handleLaunchApp = (appId: AppId) => {
    lastInteractionRef.current = Date.now();
    logCompanionAction(
      activeCompanionRef.current,
      "tool",
      `${activeCompanionRef.current === "maya" ? "Maya" : "J.A.R.V.I.S."} ne ${appId.toUpperCase()} tool open kiya.`,
      activeEmotionRef.current
    );

    if (appId === "tasks") {
      clearOpenOverlays("tasks");
      setIsTasksOpen(true);
      return;
    }
    if (appId === "memory") {
      clearOpenOverlays("memory");
      setIsMemoryOpen(true);
      return;
    }
    if (appId === "briefing") {
      clearOpenOverlays("briefing");
      setIsBriefingOpen(true);
      if (!briefingData) fetchDailyBriefing();
      return;
    }
    if (appId === "settings") {
      clearOpenOverlays("settings");
      setIsSettingsOpen(true);
      return;
    }
    if (appId === "whatsapp") {
      clearOpenOverlays("whatsapp");
      speak("WhatsApp panel open kar raha hoon!");
      setWhatsappPrefill(null);
      setIsWhatsAppOpen(true);
      return;
    }
    if (appId === "videopost") {
      clearOpenOverlays("videopost");
      speak("Opening Video Studio for recording and posting.");
      setIsVideoPostOpen(true);
      return;
    }
    if (appId === "future") {
      clearOpenOverlays("future");
      speak("Kal aur Future Oracle open kar raha hoon! Aap jo bhi poochhenge main live forecast bataunga.");
      setFutureInitialQuery("");
      setIsFutureOpen(true);
      return;
    }
    if (appId === "pwa") {
      clearOpenOverlays("pwa");
      speak("Opening J.A.R.V.I.S. Mobile App installer.");
      setIsPWAInstallOpen(true);
      return;
    }

    if (appId === "camera") {
      clearOpenOverlays("price");
      speak("Camera Price & Profit Scanner open ho raha hai!");
      setIsPriceScannerOpen(true);
      return;
    }

    if (appId === "xray") {
      clearOpenOverlays("body");
      setBodyScannerInitialMode("auto");
      speak("Body & X-Ray Wellness HUD open kar rahi hoon! Aap apna visible body area ya real X-Ray report photo scan kar sakte hain.");
      setIsBodyScannerOpen(true);
      return;
    }

    if (appId === "vn") {
      const target = resolveExternalAppTarget("vn video editor");
      clearOpenOverlays("portal");
      if (target.deepLink) triggerNativeUri(target.deepLink);
      setExternalAppTarget(target);
      return;
    }

    if (
      [
        "music",
        "youtube",
        "facebook",
        "tiktok",
        "instagram",
        "filemanager",
        "weather",
        "calculator",
        "timer",
      ].includes(appId)
    ) {
      clearOpenOverlays("builtin");
      setActiveBuiltInApp(appId);
      return;
    }
  };

  const applyRequestedCompanionFromText = (rawText: string) => {
    const lower = rawText.toLowerCase();
    const hasMaya = /\bmaya\b/i.test(lower);
    const hasJarvis = /\b(?:jarvis|j\.?a\.?r\.?v\.?i\.?s\.?)\b/i.test(lower);
    if (hasMaya && !hasJarvis && activeCompanionRef.current !== "maya") {
      handleSwitchCompanion("maya", { silent: true });
    } else if (hasJarvis && !hasMaya && activeCompanionRef.current !== "jarvis") {
      handleSwitchCompanion("jarvis", { silent: true });
    }
    return { hasMaya, hasJarvis };
  };

  const isVideoEditAndPostCommand = (raw: string): boolean => {
    const normalized = raw.toLowerCase().trim();
    if (!normalized) return false;
    const mentionsVideoEdit =
      /\b(?:edit\s*(?:a\s+|my\s+)?video|video\s*edit(?:ing|or)?|video\s*studio|video\s*(?:.*?)\b(?:post|upload|share|daalo)|(?:post|upload)\s*(?:directly|seedha|sidha)\s*(?:app|aap|on|to)?|(?:post|upload)\s*(?:directly\s*)?(?:on|to)\s*(?:tiktok|tik\s*tok|youtube|instagram|facebook)|(?:add|mix)\s*(?:a\s+)?(?:song|music|audio)|video\s*(?:me|mein)\s*(?:song|music|gana|gaana))\b/i.test(
        normalized
      );
    const mentionsTargetSocial = /\b(?:tiktok|tik\s*tok|instagram|insta|facebook|fb|reels?|shorts?|youtube)\b/i.test(
      normalized
    );
    return (
      mentionsVideoEdit ||
      (/\bvideo\b/i.test(normalized) &&
        mentionsTargetSocial &&
        /\b(?:edit|post|upload|share|song|music)\b/i.test(normalized))
    );
  };

  const triggerVideoEditAndPost = (rawText: string, addChatMessages: boolean) => {
    lastInteractionRef.current = Date.now();
    const { hasMaya, hasJarvis } = applyRequestedCompanionFromText(rawText);
    const lower = rawText.toLowerCase();

    const targetPlatform = lower.includes("tiktok")
      ? "tiktok"
      : lower.includes("instagram") || lower.includes("insta")
      ? "instagram"
      : lower.includes("youtube")
      ? "youtube"
      : "tiktok";

    const who = activeCompanionRef.current;
    const activeVoiceCfg = buildCompanionVoiceSettings(who, voiceSettings);
    const actorLabel = hasMaya && hasJarvis ? "Maya & J.A.R.V.I.S." : who === "maya" ? "Maya" : "J.A.R.V.I.S.";
    const replyText =
      who === "maya"
        ? "Haanji! Video Edit, Song Mix aur TikTok, YouTube & Instagram Direct Post Studio open kar diya hai."
        : "Video Edit, Song Mix and Direct Post Studio opened for TikTok, YouTube, and Instagram.";

    logCompanionAction(
      who,
      "tool",
      `${actorLabel} opened Video Edit, Song Mix & Direct TikTok/YouTube/Instagram Post Studio.`,
      who === "maya" ? "khushi" : "neutral"
    );

    if (addChatMessages) {
      const now = Date.now();
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  { id: "msg-u-" + now, role: "user", content: rawText, timestamp: now },
                  { id: "msg-a-" + (now + 1), role: "assistant", content: replyText, timestamp: now + 1 },
                ],
              }
            : c
        )
      );
    }

    setAssistantReplySnippet(replyText);
    clearOpenOverlays("videopost");
    setVideoPostInitialPlatform(targetPlatform);
    setIsVideoPostOpen(true);
    speak(replyText, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
  };

  const isDirectAppConnectCommand = (raw: string): boolean => {
    const lower = raw.toLowerCase().trim();
    if (!lower) return false;
    if (/\b(?:all\s+(?:apps?|aaps?)|sabhi\s+(?:apps?|aaps?)|app\s*drawer|connected\s+(?:apps?|aaps?)|apps?\s*(?:hub|center|list|kholo))\b/i.test(lower)) {
      return true;
    }
    if (/\b(?:file\s*manager|filemanager|my\s*files|file\s*explorer)\b/i.test(lower)) {
      return true;
    }
    if (/\b(?:android\s*(?:launcher|apps?|bridge|workflow)|intent\s*launcher)\b/i.test(lower)) {
      return true;
    }
    const appMatches = [
      /\b(?:youtube|yt)\b/i,
      /\b(?:facebook|fb)\b/i,
      /\b(?:whatsapp|wa)\b/i,
      /\b(?:instagram|insta)\b/i,
      /\b(?:vn|vn\s*editor|vn\s*video\s*editor|vlognow)\b/i,
      /\b(?:file\s*manager|filemanager|my\s*files)\b/i,
      /\b(?:tiktok|tik\s*tok|spotify|telegram|snapchat|gmail|flipkart|amazon|paytm|phonepe)\b/i,
    ].filter((re) => re.test(lower)).length;

    if (appMatches >= 2) return true;

    const singleExternalApp = /\b(?:facebook|fb|instagram|insta|whatsapp|whats\s*app|vn|vn\s*editor|vn\s*video\s*editor|vlognow|tiktok|tik\s*tok|spotify|telegram|snapchat|flipkart|amazon|paytm|phonepe)\b/i.test(
      lower
    );
    const hasConnectIntent =
      /\b(?:open|launch|connect|direct|directly|without\s*click|bina\s*click|no\s*click|auto\s*open|play|auto\s*-?\s*play|automatically|kholo|chalao|dikhao|bajao|sunao|lagao|search|watch|start|use|chalu|show|analy[sz]e[ds]?|audit|manage[ds]?|account|profile|pages?|id|login|insights|dashboard|check|review|send|message|msg|bhejo|likho)\b/i.test(
        lower
      ) || lower.split(/\s+/).length <= 3;

    return singleExternalApp && hasConnectIntent;
  };

  const handleDirectAppConnect = (rawText: string, addChatMessages: boolean) => {
    lastInteractionRef.current = Date.now();
    const { hasMaya, hasJarvis } = applyRequestedCompanionFromText(rawText);
    const lower = rawText.toLowerCase().trim();
    const who = activeCompanionRef.current;
    const activeVoiceCfg = buildCompanionVoiceSettings(who, voiceSettings);
    const actorLabel =
      hasMaya && hasJarvis ? "Maya & J.A.R.V.I.S." : who === "maya" ? "Maya" : "J.A.R.V.I.S.";

    if (
      /\b(?:automatically\s+play|auto\s*-?\s*play|live\s*watch(?:ing)?|when\s+i\s+said|directly|without\s*click|bina\s*click|no\s*click)\b/i.test(
        lower
      )
    ) {
      hasArmedMicRef.current = true;
      setIsHandsFreeLive(true);
      localStorage.setItem("maya_handsfree_live_v1", "true");
    }

    const appendIfChat = (replyText: string) => {
      if (!addChatMessages) return;
      const now = Date.now();
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  { id: "msg-u-" + now, role: "user", content: rawText, timestamp: now },
                  { id: "msg-a-" + (now + 1), role: "assistant", content: replyText, timestamp: now + 1 },
                ],
              }
            : c
        )
      );
    };

    if (/\b(?:android\s*(?:launcher|apps?|bridge|workflow)|intent\s*launcher)\b/i.test(lower)) {
      const reply = `${actorLabel} Android Intent Launcher & Multi-App Bridge open hai.`;
      logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
      appendIfChat(reply);
      setAssistantReplySnippet(reply);
      clearOpenOverlays("androidlauncher");
      setAndroidLauncherTab("launcher");
      setIsAndroidLauncherOpen(true);
      speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
      return;
    }

    const appHitCount = [
      /\b(?:youtube|yt)\b/i,
      /\b(?:facebook|fb)\b/i,
      /\b(?:whatsapp|wa)\b/i,
      /\b(?:instagram|insta)\b/i,
      /\b(?:vn|vn\s*editor|vlognow)\b/i,
      /\b(?:file\s*manager|filemanager|my\s*files)\b/i,
      /\b(?:tiktok|tik\s*tok|spotify|telegram|snapchat)\b/i,
    ].filter((re) => re.test(lower)).length;

    const asksAllApps =
      /\b(?:all\s+(?:apps?|aaps?)|sabhi\s+(?:apps?|aaps?)|app\s*drawer|connected\s+(?:apps?|aaps?)|apps?\s*(?:hub|center|list))\b/i.test(
        lower
      ) || appHitCount >= 2;

    if (asksAllApps) {
      const reply = `${actorLabel} ab YouTube, Facebook, TikTok, Instagram, WhatsApp, VN, File Manager aur sabhi apps se directly connected hai.`;
      logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
      appendIfChat(reply);
      setAssistantReplySnippet(reply);
      clearOpenOverlays("appdrawer");
      setIsAppDrawerOpen(true);
      speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
      return;
    }

    if (/\b(?:file\s*manager|filemanager|my\s*files|file\s*explorer)\b/i.test(lower)) {
      const reply = `${actorLabel} ne File Manager connect aur open kar diya hai.`;
      logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
      appendIfChat(reply);
      setAssistantReplySnippet(reply);
      clearOpenOverlays("builtin");
      setActiveBuiltInApp("filemanager");
      speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
      return;
    }

    const builtinSocialId: "facebook" | "tiktok" | "instagram" | null = /\b(?:facebook|fb)\b/i.test(lower)
      ? "facebook"
      : /\b(?:tiktok|tik\s*tok)\b/i.test(lower)
      ? "tiktok"
      : /\b(?:instagram|insta)\b/i.test(lower)
      ? "instagram"
      : null;

    if (builtinSocialId) {
      const socialLabel =
        builtinSocialId === "facebook"
          ? "Facebook"
          : builtinSocialId === "tiktok"
          ? "TikTok"
          : "Instagram";
      const wantsLiveWatching = /\b(?:live|live\s*watch(?:ing)?)\b/i.test(lower);
      const wantsSongs = /\b(?:songs?|gana|gaana|gaane|music|tracks?)\b/i.test(lower);
      const wantsReels = /\b(?:reels?|shorts?|clips?)\b/i.test(lower);
      const wantsMovies = /\b(?:movies?|films?|cinema)\b/i.test(lower);

      const strippedSocialTopic = rawText
        .replace(
          /\b(?:maya|jarvis|direct|directly|connect|with|to|on|in|facebook|fb|tiktok|tik|tok|instagram|insta|watch|watching|and|or|aur|automatically|auto|play|open|start|search|chalao|bajao|sunao|dikhao|kholo|karo|lagao|video|videos|par|pe|me|mein|please|which|what|that|i|said|told|like|such|as|jaise|jo|maine|bola|kaha|tha|mera|favorite|favourite|wohi|wahi|same)\b/gi,
          " "
        )
        .replace(/\s+/g, " ")
        .trim();
      const nonCategoryWords = strippedSocialTopic
        .replace(/\b(?:songs?|gana|gaana|gaane|music|tracks?|reels?|shorts?|clips?|movies?|films?|cinema|live)\b/gi, " ")
        .replace(/\s+/g, " ")
        .trim();

      let rememberedTopic = "";
      try {
        rememberedTopic = (localStorage.getItem("maya_last_social_topic_v1") || "").trim();
      } catch {
        rememberedTopic = "";
      }

      if (nonCategoryWords.length >= 2) {
        try {
          localStorage.setItem("maya_last_social_topic_v1", strippedSocialTopic);
        } catch {}
      }

      if (builtinSocialId === "facebook" && wantsLiveWatching && activeBuiltInApp === "facebook") {
        triggerNativeUri(
          getBestNativeDeepLink("facebooklive", "fb://watch/live", "https://www.facebook.com/watch/live/")
        );
      }

      const categoriesList = [
        wantsSongs ? "Songs" : null,
        wantsReels ? "Reels" : null,
        wantsMovies ? "Movies" : null,
      ].filter(Boolean) as string[];
      const wantsMediaPlay =
        /\b(?:songs?|gana|gaana|gaane|music|reels?|shorts?|clips?|movies?|films?|live|watch|watching|play|bajao|sunao|chalao|lagao)\b/i.test(
          lower
        );
      const wantsPage = /\b(?:pages?|business\s*page|fan\s*page)\b/i.test(lower);
      const wantsAccount =
        /\b(?:account|profile|id|login|analy[sz]e[ds]?|audit|manage[ds]?|insights|dashboard)\b/i.test(
          lower
        ) ||
        (/\b(?:my|mera|meri)\s+(?:facebook|fb)\b/i.test(lower) && !wantsMediaPlay) ||
        (/\b(?:without\s*click|bina\s*click|no\s*click)\b/i.test(lower) && !wantsMediaPlay);
      const wantsAccountManage =
        builtinSocialId === "facebook" && (wantsAccount || wantsPage);

      let launchedFbProfileUrl = "";
      let launchedFbPageUrl = "";
      let voicePopupNote = "";
      if (wantsAccountManage) {
        const spokenFbHandleMatch =
          rawText.match(/@([a-zA-Z0-9._-]{2,50})/) ||
          rawText.match(/(?:https?:\/\/)?(?:www\.|m\.)?facebook\.com\/([a-zA-Z0-9._-]{2,80})/i);
        const launchRes = openFacebookAccountAndPageDirect({
          accountInput: !wantsPage && spokenFbHandleMatch ? spokenFbHandleMatch[0] : undefined,
          pageInput: wantsPage && spokenFbHandleMatch ? spokenFbHandleMatch[0] : undefined,
          wantAccount: wantsAccount || !wantsPage,
          wantPage: wantsPage,
        });
        launchedFbProfileUrl = launchRes.accountUrl;
        launchedFbPageUrl = launchRes.pageUrl;
        try {
          localStorage.setItem(
            "maya_fb_last_open_status_v1",
            JSON.stringify({
              at: Date.now(),
              wantAccount: wantsAccount || !wantsPage,
              wantPage: wantsPage,
              accountUrl: launchRes.accountUrl,
              pageUrl: launchRes.pageUrl,
              hadUserActivation: launchRes.hadUserActivation,
              isAndroid: launchRes.isAndroid,
            })
          );
        } catch {}
        if (!launchRes.isAndroid && !launchRes.hadUserActivation) {
          voicePopupNote =
            " Agar browser voice se naya tab block kare toh address bar me Pop-ups allow karein — tab bina click ke turant khulega.";
        }
      }

      const reply = wantsAccountManage
        ? wantsPage && (wantsAccount || !wantsPage)
          ? `${actorLabel} ne aapka Facebook Account (${launchedFbProfileUrl}) aur Page (${launchedFbPageUrl}) bina click ke direct open kar diya hai!${voicePopupNote}`
          : wantsPage
          ? `${actorLabel} ne aapka Facebook Page (${launchedFbPageUrl}) seedha open kar diya hai!${voicePopupNote}`
          : `${actorLabel} ne aapka Facebook Account (${launchedFbProfileUrl || "facebook.com/me"}) seedha open kar diya hai!${voicePopupNote}`
        : categoriesList.length >= 2
        ? `${actorLabel} ne ${socialLabel} connect kar diya hai — aapke bole hue ${categoriesList.join(", ")} auto-play ho rahe hain! Aap koi bhi song, reel ya movie bol kar turant badal sakte hain.`
        : nonCategoryWords.length >= 2
        ? `${actorLabel} seedha ${socialLabel} par "${strippedSocialTopic}" connect karke play kar rahe hain!`
        : categoriesList.length === 1
        ? `${actorLabel} ${socialLabel} me ${categoriesList[0]} directly connect karke play kar rahe hain!`
        : rememberedTopic && /\b(?:which\s+i\s+said|jo\s+maine\s+bola|wohi|wahi)\b/i.test(lower)
        ? `${actorLabel} ${socialLabel} par aapka bola hua "${rememberedTopic}" play kar rahe hain!`
        : wantsLiveWatching
        ? `${actorLabel} seedha ${socialLabel} Live Watch se connect ho gaye hain — auto-play aur live watching ON hai!`
        : `${actorLabel} seedha ${socialLabel} se connect ho gaye hain — Watch & Reels auto-play start ho raha hai!`;

      logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
      appendIfChat(reply);
      setAssistantReplySnippet(reply);
      clearOpenOverlays("builtin");
      setActiveBuiltInApp(builtinSocialId);
      setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: rawText, silent: true });
      speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
      return;
    }

    if (/\b(?:whatsapp|whats\s*app|whatsap)\b/i.test(lower)) {
      handleWhatsAppDirectConnectAndSend(rawText, addChatMessages);
      return;
    }

    const target = resolveExternalAppTarget(rawText);
    const reply = `${actorLabel} seedha ${target.name} se connect ho gaya hai!`;
    logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
    appendIfChat(reply);
    setAssistantReplySnippet(reply);
    clearOpenOverlays("portal");
    if (target.deepLink && !target.deepLink.startsWith("http")) {
      triggerNativeUri(target.deepLink);
    }
    setExternalAppTarget(target);
    speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
  };

  const handleWhatsAppDirectConnectAndSend = (rawText: string, addChatMessages: boolean) => {
    lastInteractionRef.current = Date.now();
    const { hasMaya, hasJarvis } = applyRequestedCompanionFromText(rawText);
    const lower = rawText.toLowerCase().trim();
    const who = activeCompanionRef.current;
    const activeVoiceCfg = buildCompanionVoiceSettings(who, voiceSettings);
    const actorLabel =
      hasMaya && hasJarvis ? "Maya & J.A.R.V.I.S." : who === "maya" ? "Maya" : "J.A.R.V.I.S.";

    if (/\b(?:automatically\s+play|auto\s*-?\s*play|direct\s*connect|send\s*messages?)\b/i.test(lower)) {
      hasArmedMicRef.current = true;
      setIsHandsFreeLive(true);
      localStorage.setItem("maya_handsfree_live_v1", "true");
      localStorage.setItem("maya_auto_send_message_v1", "true");
    }

    const appendIfChat = (replyText: string) => {
      if (!addChatMessages) return;
      const now = Date.now();
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  { id: "msg-u-" + now, role: "user", content: rawText, timestamp: now },
                  { id: "msg-a-" + (now + 1), role: "assistant", content: replyText, timestamp: now + 1 },
                ],
              }
            : c
        )
      );
    };

    const strippedWrapper = rawText
      .replace(
        /\b(?:maya|jarvis|direct|directly|connect|with|my|to|on|in|whatsapp|whats\s*app|whatsap|and|automatically|auto|play|send|messages?|which|what|that|i|said|jo|maine|bola|please)\b/gi,
        " "
      )
      .replace(/\s+/g, " ")
      .trim();

    const contacts = getSavedContacts();
    const parsed = parseWhatsAppVoiceCommand(rawText, contacts);
    const parsedRecipientIsFiller = /\b(?:which|said|messages?|automatically|auto|play)\b/i.test(
      parsed.recipientQuery
    );
    const safeRecipient = parsedRecipientIsFiller ? "" : parsed.recipientQuery;
    const rawMsg = parsed.messageText.trim();
    const rawMsgIsFiller =
      !rawMsg ||
      /^(?:which\s+i\s+said|what\s+i\s+said|jo\s+maine\s+bola|messages?\s+which\s+i\s+said|automatically\s+play.*)$/i.test(
        rawMsg
      );
    const finalSpokenMsg = !rawMsgIsFiller
      ? rawMsg
      : strippedWrapper.length >= 2 && !parsed.matchedContact
      ? strippedWrapper
      : "";

    let recalledMsg = "";
    try {
      recalledMsg = (localStorage.getItem("maya_last_spoken_message_v1") || "").trim();
    } catch {
      recalledMsg = "";
    }

    const activeMessage = finalSpokenMsg || recalledMsg;
    if (finalSpokenMsg) {
      try {
        localStorage.setItem("maya_last_spoken_message_v1", finalSpokenMsg);
      } catch {}
    }

    if (parsed.phoneNumber && activeMessage) {
      const uri =
        parsed.channel === "sms"
          ? buildSmsNativeUri(parsed.phoneNumber, activeMessage)
          : buildWhatsAppNativeUri(parsed.phoneNumber, activeMessage);
      const targetLabel = safeRecipient || parsed.phoneNumber;
      const reply = `${actorLabel} ne seedha WhatsApp connect karke ${targetLabel} ko message "${activeMessage}" auto-send launch kar diya hai!`;
      logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
      appendIfChat(reply);
      setAssistantReplySnippet(reply);
      setWhatsappPrefill({
        recipientName: targetLabel,
        phoneNumber: parsed.phoneNumber,
        messageText: activeMessage,
        autoDispatched: true,
        channel: parsed.channel,
      });
      triggerNativeUri(uri);
      speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
      return;
    }

    const wantsOpenWhatsappApp = /\b(?:direct|connect|open|kholo)\b/i.test(lower);
    if (wantsOpenWhatsappApp && parsed.phoneNumber) {
      triggerNativeUri(buildWhatsAppNativeUri(parsed.phoneNumber, activeMessage));
    }

    const reply = parsed.phoneNumber
      ? `${actorLabel} ne WhatsApp me ${safeRecipient || parsed.phoneNumber} ko connect kar diya hai. Jo message bhejna hai bolein!`
      : activeMessage
      ? `${actorLabel} seedha aapke WhatsApp se connect ho gayi hai! Auto-Play aur Auto-Send ON hai, aur aapka message "${activeMessage}" queue me ready hai — bas person select karein ya naya message bolein.`
      : `${actorLabel} seedha aapke WhatsApp se connect ho gayi hai! Auto-Play aur Zero-Tap Voice Auto-Send ON hai — ab jis person ko jo message bhejna hai wo bolein, main seedha WhatsApp par send kar dungi.`;

    logCompanionAction(who, "tool", reply, who === "maya" ? "khushi" : "neutral");
    appendIfChat(reply);
    setAssistantReplySnippet(reply);
    setWhatsappPrefill({
      recipientName: safeRecipient || undefined,
      phoneNumber: parsed.phoneNumber || undefined,
      messageText: activeMessage || undefined,
      autoDispatched: false,
      channel: parsed.channel,
    });
    clearOpenOverlays("whatsapp");
    setIsWhatsAppOpen(true);
    setWhatsappAutoListenNonce((n) => n + 1);
    speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
  };

  const handleRunAndroidAiFunction = async (command: string) => {
    try {
      const resp = await fetch("/api/ai-function-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          command,
          userName,
          selectedAppIds: selectedAndroidApps,
          availabilityMap: androidAvailabilityMap,
          workflows: androidWorkflows,
        }),
      });
      const data = await resp.json();
      const replyText = data?.replyText || "Command executed.";
      setAssistantReplySnippet(replyText);
      speak(replyText);

      const actions: Array<{ name: string; args?: Record<string, any> }> = Array.isArray(data?.clientActions)
        ? data.clientActions
        : [];
      for (const act of actions) {
        if (act.name === "launch_android_app" && act.args?.app_id) {
          const appObj = findAndroidAppByIdOrName(String(act.args.app_id));
          if (appObj) {
            const res = await launchAndroidAppWithResult(appObj, {
              actionQuery: act.args.action_query ? String(act.args.action_query) : undefined,
              selectedAppIds: selectedAndroidApps,
              availabilityMap: androidAvailabilityMap,
              onAvailabilityObserved: (appId, status) => {
                setAndroidAvailabilityMap((prev) => {
                  const next = { ...prev, [appId]: status };
                  saveAvailabilityMap(next);
                  return next;
                });
              },
            });
            if (!res.ok) setAndroidErrorBanner(res);
          }
        } else if (act.name === "check_app_availability") {
          const updated = await discoverAllCompatibleApps(androidAvailabilityMap);
          setAndroidAvailabilityMap(updated);
          saveAvailabilityMap(updated);
        } else if (act.name === "open_app_discovery") {
          setAndroidLauncherTab("discovery");
        } else if (act.name === "execute_multi_app_workflow" && Array.isArray(act.args?.app_ids)) {
          const wfId = "wf-voice-" + Date.now();
          const newWf: AndroidMultiAppWorkflow = {
            id: wfId,
            name: String(act.args.workflow_name || "Voice Multi-App Workflow"),
            description: act.args.app_ids.join(" -> "),
            createdAt: Date.now(),
            steps: act.args.app_ids.map((id: string, idx: number) => ({
              id: `step-${idx}-${Date.now()}`,
              appId: id,
              delaySeconds: 3,
            })),
          };
          const updatedWfs = [newWf, ...androidWorkflows].slice(0, 12);
          setAndroidWorkflows(updatedWfs);
          saveWorkflows(updatedWfs);
          setAndroidLauncherTab("workflows");
          setPendingAutoWorkflowId(wfId);
        }
      }
    } catch {
      speak("Android Intent command chalane me dikkat aayi, dubara try karein.");
    }
  };

  const isAutoPlayAndImproveCommand = (raw: string): boolean => {
    const normalized = raw.toLowerCase().trim();
    if (!normalized) return false;
    if (
      /\b(?:facebook|fb|tiktok|tik\s*tok|instagram|insta|youtube|yt|whatsapp|wa|vn|file\s*manager|filemanager|all\s+(?:apps?|aaps?)|sabhi\s+(?:apps?|aaps?)|edit\s*video|video\s*edit|song|music|gana|gaana)\b/i.test(
        normalized
      )
    ) {
      return false;
    }
    return /\b(?:automatically\s+play|auto\s*-?\s*play|improve\s+(?:work|performance|quality|app)|better\s+work|optimize\s+work|kaam\s+(?:behtar|improve|auto)|khud\s+play)\b/i.test(
      normalized
    );
  };

  const triggerAutoPlayAndImprove = (rawText: string, addChatMessages: boolean) => {
    lastInteractionRef.current = Date.now();
    hasArmedMicRef.current = true;
    setIsHandsFreeLive(true);
    localStorage.setItem("maya_handsfree_live_v1", "true");
    setEvolutionCore((prev) => ({
      ...prev,
      autoEvolveEnabled: true,
      traits: {
        ...prev.traits,
        speedConciseness: clampTrait(prev.traits.speedConciseness + 4),
        analyticalDepth: clampTrait(prev.traits.analyticalDepth + 4),
      },
    }));
    void runEvolutionCycle(true);

    if (activeBuiltInApp === "youtube" || activeBuiltInApp === "music") {
      setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: "play", silent: true });
    }
    if (isVideoPostOpen) {
      setVideoPostAutoAction({ id: Date.now() + Math.random(), mode: "auto_improve" });
    }

    const who = activeCompanionRef.current;
    const activeVoiceCfg = buildCompanionVoiceSettings(who, voiceSettings);
    const reply =
      who === "maya"
        ? "Auto-Play aur Self-Improve ON hai — ab playback aur smart automation apne aap tez aur better chalega!"
        : "Auto-Play and Self-Improvement enabled — playback, editing presets, and workflow speed are now optimized automatically.";

    logCompanionAction(
      who,
      "tool",
      `${who === "maya" ? "Maya" : "J.A.R.V.I.S."} enabled Auto-Play & Self-Improvement.`,
      who === "maya" ? "khushi" : "neutral"
    );

    if (addChatMessages) {
      const now = Date.now();
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                updatedAt: now,
                messages: [
                  ...c.messages,
                  { id: "msg-u-" + now, role: "user", content: rawText, timestamp: now },
                  { id: "msg-a-" + (now + 1), role: "assistant", content: reply, timestamp: now + 1 },
                ],
              }
            : c
        )
      );
    }

    setAssistantReplySnippet(reply);
    speak(reply, undefined, activeVoiceCfg, who === "maya" ? "khushi" : "neutral", who);
  };

  const isYouTubePlayCommand = (raw: string): boolean => {
    const normalized = raw.toLowerCase().trim();
    if (!normalized) return false;
    // Exclude video upload/post/edit or multi-app connect intents
    if (
      /\b(?:upload|post|daalo|studio|edit\s*video|video\s*edit|add\s*song|shorts?\s*upload|facebook|fb|instagram|insta|tiktok|tik\s*tok|vn|file\s*manager|all\s+(?:apps?|aaps?))\b/i.test(
        normalized
      )
    ) {
      return false;
    }
    return /\b(?:youtube|yt)\b/i.test(normalized);
  };

  const triggerYouTubeAutoPlay = (rawText: string, addChatMessages: boolean) => {
    lastInteractionRef.current = Date.now();
    const lower = rawText.toLowerCase();

    if (/\bmaya\b/i.test(lower) && activeCompanionRef.current !== "maya") {
      handleSwitchCompanion("maya", { silent: true });
    } else if (/\bjarvis\b/i.test(lower) && activeCompanionRef.current !== "jarvis") {
      handleSwitchCompanion("jarvis", { silent: true });
    }

    const who = activeCompanionRef.current;
    const activeVoiceCfg = buildCompanionVoiceSettings(who, voiceSettings);
    const cleanedQuery = rawText
      .replace(
        /\b(?:maya|jarvis|direct|directly|connect|with|to|on|in|youtube|yt|and|automatically|auto|play|open|start|search|chalao|bajao|sunao|dikhao|kholo|karo|video|videos|par|pe|me|mein|please)\b/gi,
        " "
      )
      .replace(/\s+/g, " ")
      .trim();

    if (cleanedQuery.length >= 2) {
      try {
        localStorage.setItem("maya_last_social_topic_v1", cleanedQuery);
      } catch {}
    }

    const replyText =
      who === "maya"
        ? cleanedQuery
          ? `Haanji! Main Maya ne YouTube directly connect kar diya hai — "${cleanedQuery}" search karke auto-play kar rahi hoon!`
          : "Haanji! Main Maya ne YouTube directly connect kar diya hai aur video automatically play ho raha hai!"
        : cleanedQuery
        ? `Connected to YouTube directly — searching and auto-playing "${cleanedQuery}" now.`
        : "Connected to YouTube directly and starting automatic playback now.";

    logCompanionAction(
      who,
      "tool",
      cleanedQuery
        ? `${who === "maya" ? "Maya" : "Jarvis"} connected YouTube & auto-played "${cleanedQuery}".`
        : `${who === "maya" ? "Maya" : "Jarvis"} connected YouTube with auto-play.`,
      who === "maya" ? "khushi" : "neutral"
    );

    if (addChatMessages) {
      const userMsgId = "msg-u-" + Date.now();
      const assistantMsgId = "msg-a-" + (Date.now() + 1);
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === activeConversation.id) {
            return {
              ...c,
              updatedAt: Date.now(),
              messages: [
                ...c.messages,
                { id: userMsgId, role: "user", content: rawText, timestamp: Date.now() },
                { id: assistantMsgId, role: "assistant", content: replyText, timestamp: Date.now() + 1 },
              ],
            };
          }
          return c;
        })
      );
    }

    setAssistantReplySnippet(replyText);
    clearOpenOverlays("builtin");
    setActiveBuiltInApp("youtube");
    setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: rawText, silent: true });
    speak(
      replyText,
      undefined,
      activeVoiceCfg,
      who === "maya" ? "khushi" : "neutral",
      who
    );
  };

  const isSongPlayCommand = (raw: string): boolean => {
    const normalized = raw.toLowerCase().trim();
    if (!normalized || /\byoutube\b/i.test(normalized)) return false;
    return /\b(?:(?:maya|jarvis)\s+)?(?:(?:play|start|chalu\s*karo|bajao|chalao|sunao|laga\s*do|lagao)\s+(?:a\s+|an\s+|some\s+|koi\s+|ek\s+|pyara\s+sa\s+|romantic\s+|lofi\s+|sad\s+|happy\s+|acoustic\s+|upbeat\s+|new\s+)?(?:song|songs|music|track|gana|gaana|lofi)|(?:song|songs|music|gana|gaana|lofi)\s+(?:play|bajao|chalao|sunao|lagao|laga\s*do|karo)|(?:maya|jarvis)\s+song)\b/i.test(
      normalized
    );
  };

  const triggerSongPlay = (rawText: string, addChatMessages: boolean) => {
    lastInteractionRef.current = Date.now();
    const lower = rawText.toLowerCase();

    if (/\bmaya\b/i.test(lower) && activeCompanionRef.current !== "maya") {
      handleSwitchCompanion("maya", { silent: true });
    } else if (/\bjarvis\b/i.test(lower) && activeCompanionRef.current !== "jarvis") {
      handleSwitchCompanion("jarvis", { silent: true });
    }

    const who = activeCompanionRef.current;
    const activeVoiceCfg = buildCompanionVoiceSettings(who, voiceSettings);
    const replyText =
      who === "maya"
        ? "Haanji! Main Maya aapke liye pyara sa song play kar rahi hoon — enjoy kijiye!"
        : "Right away! Starting music playback for you now.";

    logCompanionAction(
      who,
      "tool",
      who === "maya" ? "Maya ne song play shuru kiya." : "Jarvis started music playback.",
      who === "maya" ? "romantic" : "neutral"
    );

    if (addChatMessages) {
      const userMsgId = "msg-u-" + Date.now();
      const assistantMsgId = "msg-a-" + (Date.now() + 1);
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === activeConversation.id) {
            return {
              ...c,
              updatedAt: Date.now(),
              messages: [
                ...c.messages,
                { id: userMsgId, role: "user", content: rawText, timestamp: Date.now() },
                { id: assistantMsgId, role: "assistant", content: replyText, timestamp: Date.now() + 1 },
              ],
            };
          }
          return c;
        })
      );
    }

    setAssistantReplySnippet(replyText);
    clearOpenOverlays("builtin");
    setActiveBuiltInApp("music");
    setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: rawText, silent: true });
    speak(
      replyText,
      undefined,
      activeVoiceCfg,
      who === "maya" ? "khushi" : "neutral",
      who
    );
  };

  const isBackToMayaCommand = (raw: string): boolean => {
    const normalized = raw
      .toLowerCase()
      .replace(/[.,!?]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!normalized) return false;
    return (
      /\b(?:back\s+to\s+(?:maya|jarvis)|return\s+to\s+(?:maya|jarvis)|go\s+back\s+to\s+(?:maya|jarvis)|come\s+back\s+to\s+(?:maya|jarvis)|switch\s+back\s+to\s+(?:maya|jarvis))\b/i.test(
        normalized
      ) ||
      /^(?:(?:maya|jarvis)\s+)?(?:back|wapas|home)(?:\s+(?:to\s+)?(?:maya|jarvis))?$/i.test(normalized) ||
      /^(?:(?:maya|jarvis)\s+)?(?:open|launch|start|kholo|show)\s+(?:maya|jarvis)(?:\s+(?:app|aap|home|screen))?$/i.test(
        normalized
      ) ||
      /\b(?:wapas\s+(?:maya|jarvis)|(?:maya|jarvis)\s+(?:par|pe|mein|me)\s+(?:wapas|aao|chalo)|(?:maya|jarvis)\s+wapas(?:\s+(?:aao|kholo|open))?)\b/i.test(
        normalized
      )
    );
  };

  const returnToMayaHome = () => {
    lastInteractionRef.current = Date.now();
    if (activeBuiltInApp) {
      setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: "stop all" });
    }
    clearOpenOverlays();

    try {
      window.focus?.();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      // ignore focus/scroll constraints
    }

    const backMsg = `Main wapas aa gaya hoon ${userName || "dost"}! J.A.R.V.I.S. open ho gaya hai — boliye kya madad karoon?`;
    setAssistantReplySnippet(backMsg);
    speak(backMsg, () => {
      if (isContinuousVoice) {
        setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
      }
    });
  };

  const isManaOrStopCommand = (raw: string): boolean => {
    const t = raw.toLowerCase().trim();
    return (
      /\b(?:ruko+|ruk\s+jao|stop(?:\s+it|\s+now|\s+all)?|bas\s*karo?|enough|khatam\s*karo|thehro)\b/i.test(t) ||
      /\b(?:chup(?:\s+ho\s+jao|\s+raho)?|shant(?:\s+ho\s+jao|\s+raho)?|quiet|silence|shut\s*up|awaaz\s*band|voice\s*band|mat\s+bolo|bolna\s+band|baat\s+mat\s+karo|khud\s+se\s+mat\s+bolo)\b/i.test(
        t
      ) ||
      /\b(?:mana\s+(?:kar|kiya|karti|karta|hai|hoon|hu)|mat\s+karo|mat\s+kar|ye\s+mat|aisa\s+mat|na\s+karo|nahi\s+karna|rehne\s+do|don'?t\s+do|forbid)\b/i.test(
        t
      )
    );
  };

  const handleManaOrStop = (rawTranscript: string) => {
    const text = rawTranscript.toLowerCase().trim();
    lastInteractionRef.current = Date.now();

    // 1. Cut off voice & abort any active AI request immediately
    stopSpeaking();
    try {
      abortControllerRef.current?.abort();
    } catch {
      // ignore abort errors
    }
    setIsLoading(false);

    // 2. Stop built-in music / timer immediately if open
    if (activeBuiltInApp) {
      setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: "stop all" });
    }

    // 3. If user specifically forbids an open tool/app or asks to close it, close immediately
    if (
      /\b(?:band|close|hatao|hato|niklo|exit|kholo\s*mat|mat\s*kholo)\b/i.test(text) &&
      (isBodyScannerOpen ||
        isPriceScannerOpen ||
        activeBuiltInApp !== null ||
        isAppDrawerOpen ||
        Boolean(externalAppTarget) ||
        isAndroidLauncherOpen ||
        isWhatsAppOpen ||
        isFutureOpen ||
        isWealthIntelOpen ||
        isVideoPostOpen ||
        isTasksOpen ||
        isMemoryOpen ||
        isSettingsOpen ||
        isBriefingOpen ||
        isVoiceStudioOpen ||
        isPWAInstallOpen ||
        isMultiAgentOpen ||
        isSidebarOpen ||
        isEvolutionCoreOpen)
    ) {
      clearOpenOverlays();
    }

    // 4. Record explicit prohibition so J.A.R.V.I.S. never repeats it
    const wantsSilence =
      /\b(?:chup|shant|quiet|silence|shut\s*up|awaaz\s*band|voice\s*band|mat\s+bolo|bolna\s+band|baat\s+mat\s+karo|khud\s+se\s+mat\s+bolo)\b/i.test(
        text
      );

    if (wantsSilence) {
      setIsProactiveMode(false);
      localStorage.setItem("maya_proactive_mode", "false");
    }

    if (
      /\b(?:mana|mat|na\s+karo|nahi\s+karna|don'?t|forbid)\b/i.test(text) &&
      rawTranscript.trim().length > 4
    ) {
      const ruleText = rawTranscript.trim();
      setForbiddenRules((prev) =>
        [ruleText, ...prev.filter((r) => r.toLowerCase() !== ruleText.toLowerCase())].slice(0, 15)
      );
      handleAddMemory(`User forbade J.A.R.V.I.S.: ${ruleText}`, "preference");
    }

    const ackMsg = wantsSilence
      ? "Ji, aapne mana kiya to main abhi bilkul chup ho gaya hoon."
      : "Ji bilkul, main abhi ruk gaya hoon! Jis baat se aap mana karoge, main wo bilkul nahi karunga.";

    setAssistantReplySnippet(ackMsg);
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeConversation.id) {
          return {
            ...c,
            updatedAt: Date.now(),
            messages: [
              ...c.messages,
              { id: "u-" + Date.now(), role: "user", content: rawTranscript, timestamp: Date.now() },
              { id: "a-" + (Date.now() + 1), role: "assistant", content: ackMsg, timestamp: Date.now() + 1 },
            ],
          };
        }
        return c;
      })
    );

    if (!wantsSilence) {
      speak(ackMsg, () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 500);
        }
      });
    }
  };

  // VOICE COMMAND INTERPRETER ENGINE
  const processVoiceCommand = (rawTranscript: string) => {
    lastInteractionRef.current = Date.now();
    const text = rawTranscript.toLowerCase().trim();
    setLiveVoiceTranscript(rawTranscript);

    // 000.0 MUTE REPETITIVE TASK REMINDERS ("Baar baar koi task remind na krae")
    if (isMuteTaskReminderCommand(text)) {
      applyMuteTaskReminders(rawTranscript);
      return;
    }

    // 000. IMMEDIATE STOP / FORBID ("Maya jis baat se mana karoon ruk jaaye" -> stops audio, requests, media & records prohibition)
    if (isManaOrStopCommand(text)) {
      handleManaOrStop(rawTranscript);
      return;
    }

    // 000.5 Resume talking if user previously asked J.A.R.V.I.S. to stay quiet
    if (
      /\b(?:ab\s+bolo|ab\s+bol\s+sakte|ab\s+bol\s+sakti|resume\s+talking|unmute|baat\s+karo\s+(?:maya|jarvis))\b/i.test(text)
    ) {
      setIsProactiveMode(true);
      localStorage.setItem("maya_proactive_mode", "true");
      const resumeMsg = "Haanji! Ab main phir se aapki baatein sunne aur bolne ke liye ready hoon!";
      setAssistantReplySnippet(resumeMsg);
      speak(resumeMsg, () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 500);
        }
      });
      return;
    }

    // 00. "Maya back to maya" / "Back to maya" / "Open maya" -> Close all overlays & open Maya Home immediately
    if (isBackToMayaCommand(text)) {
      returnToMayaHome();
      return;
    }

    // 00.2 Universal Close Active App / Modal from ANY app ("close", "band karo", "is app ko band", "bahar aao")
    const hasOpenOverlay =
      isBodyScannerOpen ||
      isPriceScannerOpen ||
      activeBuiltInApp !== null ||
      isAppDrawerOpen ||
      Boolean(externalAppTarget) ||
      isAndroidLauncherOpen ||
      isWhatsAppOpen ||
      isVideoPostOpen ||
      isFutureOpen ||
      isWealthIntelOpen ||
      isTasksOpen ||
      isMemoryOpen ||
      isSettingsOpen ||
      isBriefingOpen ||
      isVoiceStudioOpen ||
      isMultiAgentOpen ||
      isSidebarOpen ||
      isEvolutionCoreOpen;

    if (
      hasOpenOverlay &&
      (/\b(?:close|band\s*karo|exit|hatao|hato|niklo|bahar\s*aao)\b/i.test(text) &&
        /\b(?:app|aap|window|screen|modal|scanner|mri|xray|x-ray|camera|youtube|music|timer|whatsapp|drawer|ise|isko|this|it)\b/i.test(
          text
        ))
    ) {
      returnToMayaHome();
      return;
    }

    // 00.6 Active MRI / X-Ray / Lab Scanner Voice Command Relay (works even when manual features are hidden)
    if (isBodyScannerOpen) {
      const isScannerCommand =
        /\b(?:scan\s*karo|scan\s*now|scan|capture|photo\s*lo|check\s*karo|laser\s*scan|lasers?|andar\s*scan|internal\s*scan|jism\s*scan|axial|sagittal|coronal|slice|mri|t1|t2|xray|x-ray|lab\s*report|blood\s*report|bones?|haddi|haddiyan|rays?|beam|intensity|tez|fast|slow|zoom|features?|controls?|chupao|chhupao|hide|dikhao|flip|front\s*camera|back\s*camera|chest|ribs|hand|wrist|knee|joint|spine|back|skull|head|natural)\b/i.test(
          text
        );
      if (isScannerCommand) {
        setScannerVoiceAction({ id: Date.now() + Math.random(), command: rawTranscript });
        return;
      }
    }

    // 00.7 Active Price Scanner Voice Relay inside PriceWealthScannerModal
    if (
      isPriceScannerOpen &&
      /\b(?:scan|capture|photo|price|wealth|rate|value|keemat|check)\b/i.test(text)
    ) {
      setPriceScannerVoiceAction({ id: Date.now() + Math.random(), command: rawTranscript });
      return;
    }

    // 00.75 Active Live Vision Observer Voice Relay
    if (
      isLiveVisionOpen &&
      /\b(?:kya\s+kar\s+raha|dekho|abhi\s+dekho|what\s+am\s+i\s+doing|batao|flip|front\s*camera|back\s*camera|pause|rok)\b/i.test(
        text
      )
    ) {
      setLiveVisionVoiceAction({ id: Date.now() + Math.random(), command: rawTranscript });
      return;
    }

    // 00.8 Active Built-In Mini-App Voice Relay (Music / Timer / Camera / YouTube / Facebook / TikTok / Instagram)
    if (
      activeBuiltInApp &&
      (/\b(?:play|start|chalu|bajao|sunao|chalao|lagao|song|songs|music|gana|gaana|romantic|acoustic|upbeat|lofi|rain|waves|ocean|samundar|youtube|facebook|fb|tiktok|tik|tok|instagram|insta|reels|reel|movie|movies|film|films|live|watch|watching|video|next|prev|previous|agla|pichla|skip|pause|reset|capture|photo|click|snapshot|search|which|said|bola|hindi|punjabi|english|comedy|action|trending|account|profile|pages?|id|login|open|kholo|directly|without|bina|click|analy[sz]e|analy[sz]ed|audit|manage|managed|insights|dashboard|schedule|draft)\b/i.test(
        text
      ) ||
        ((activeBuiltInApp === "facebook" ||
          activeBuiltInApp === "tiktok" ||
          activeBuiltInApp === "instagram") &&
          text.split(/\s+/).length <= 5 &&
          !/\b(?:whatsapp|wa|youtube|yt|file\s*manager|vn|mri|camera|timer|calculator|weather|settings|evolution|wealth|future)\b/i.test(
            text
          )))
    ) {
      setBuiltInVoiceAction({ id: Date.now() + Math.random(), command: rawTranscript });
      return;
    }

    // 00.85 Active WhatsApp Auto-Sender Voice Relay
    if (
      isWhatsAppOpen &&
      !/\b(?:facebook|fb|youtube|yt|instagram|insta|tiktok|file\s*manager|mri|camera|music|timer|settings)\b/i.test(
        text
      )
    ) {
      setWhatsappVoiceAction({ id: Date.now() + Math.random(), command: rawTranscript });
      return;
    }

    // 00.95 Live Camera Watching ("Maya mujhe live dekhe ke mai kya kar raha ho")
    if (
      /\b(?:live\s*dekh|mujhe\s*(?:live\s*)?dekho|watch\s*me|see\s*what\s*i\s*am\s*doing|mai\s*kya\s*kar\s*raha|main\s*kya\s*kar\s*raha|main\s*kya\s*kr\s*rha|live\s*eye|live\s*vision|camera\s*se\s*dekho)\b/i.test(
        text
      )
    ) {
      clearOpenOverlays("livevision");
      speak("Haanji! Main apna Live Vision Camera on kar raha hoon — ab main aapko live dekh kar bataunga aap kya kar rahe ho.");
      setIsLiveVisionOpen(true);
      return;
    }

    // 1. "Maya khud se kuch bolo" / "kuch bolo" / "baat karo"
    if (
      text.includes("kuch bolo") ||
      text.includes("baat karo") ||
      text.includes("baate kro") ||
      text.includes("khud se bolo") ||
      text.includes("khud se baat") ||
      text.includes("talk to me") ||
      text.includes("tell me something") ||
      text.includes("kuch sunao")
    ) {
      triggerProactiveThought(true);
      return;
    }

    // 2. Friendly greeting / "Maya kaise ho?"
    if (
      text.includes("kaise ho") ||
      text.includes("kya haal") ||
      text.includes("kaisa chal raha") ||
      text.includes("how are you")
    ) {
      const reply = "Main bilkul badhiya hoon! Aap batayein, aaj aapka din kaisa ja raha hai? Main aapki kis cheez mein madad karoon?";
      setAssistantReplySnippet(reply);
      speak(reply, () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect(), 600);
        }
      });
      return;
    }

    // 2.48 Instant Crystal-Clear Word Articulation Command ("speak clear word", "saaf bolo", "dheere bolo")
    if (
      /\b(?:clear\s+words?|word\s+clear|speak\s+clearly|saaf\s+bolo|saaf\s+shabd|saaf\s+lafz|dhe?ere\s+bolo|awaz\s+saaf|aawaz\s+saaf|slowly\s+speak)\b/i.test(
        text
      )
    ) {
      const clearSettings: MayaVoiceSettings = {
        ...voiceSettings,
        pitch: 1.0,
        rate: 0.90,
        autoPlaySpeech: true,
      };
      handleUpdateVoiceSettings(clearSettings);
      const clearMsg =
        "Ji bilkul! Ab main har ek shabd bilkul saaf, dheere aur clear aawaz me bolunga, taaki aapko har baat aasani se samajh aaye.";
      setAssistantReplySnippet(clearMsg);
      speak(
        clearMsg,
        () => {
          if (isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        },
        clearSettings
      );
      return;
    }

    // 2.49 Dynamic Voice Copy / Mimicry ("kisi ki awaz copy kr ke baat kre" / "meri awaz suna kar copy karo")
    const mimicCmd = parseVoiceMimicCommand(rawTranscript);
    if (mimicCmd) {
      void applyVoiceMimicCommand(mimicCmd, rawTranscript, true);
      return;
    }

    // 2.5 Instant Male Voice Switch & Voice Change Commands
    if (
      /\b(?:male\s+voice|voice\s+(?:in|to)\s+male|boy\s+voice|man\s+voice|ladke?\s+ki\s+aawaz|ladke?\s+ki\s+awaz|mardana\s+aawaz|aadmi\s+ki\s+aawaz|male\s+me\s+karo|male\s+kardo)\b/i.test(
        text
      )
    ) {
      const nextMaleVoice =
        voiceSettings.neuralVoice === "Charon" && !voiceSettings.mimicProfile
          ? { id: "warm_deep_human", name: "Deep Male (Fenrir)", neuralVoice: "Fenrir" as const, pitch: 0.96, rate: 0.98 }
          : { id: "normal_human", name: "Normal Male (Charon)", neuralVoice: "Charon" as const, pitch: 1.0, rate: 1.0 };
      const maleSettings: MayaVoiceSettings = {
        ...voiceSettings,
        neuralVoice: nextMaleVoice.neuralVoice,
        voiceEngine: "neural",
        mimicProfile: null,
        voiceURI: undefined,
        pitch: nextMaleVoice.pitch,
        rate: nextMaleVoice.rate,
        autoPlaySpeech: true,
      };
      handleUpdateVoiceSettings(maleSettings);
      const maleConfirmMsg = `Bilkul! Voice male mein change kar di hai (${nextMaleVoice.name}). Ab main natural male aawaz mein baat kar raha hoon.`;
      setAssistantReplySnippet(maleConfirmMsg);
      speak(
        maleConfirmMsg,
        () => {
          if (isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        },
        maleSettings
      );
      return;
    }

    // 2.52 Dual Companion Switch ("Maya ko bhejo" / "Jarvis ko bhejo" / "ek dosre ki harkat")
    const voiceCompanionCmd = detectCompanionSwitchCommand(rawTranscript);
    if (voiceCompanionCmd?.type === "switch") {
      handleSwitchCompanion(voiceCompanionCmd.target);
      return;
    }
    if (voiceCompanionCmd?.type === "watch_report") {
      handleSpeakWatchReport();
      return;
    }

    // 2.55 J.A.R.V.I.S. Emotion Voice Commands (Ansoo, Muskrahat, Dil, Emotion Auto, Khushi, Gham, Romantic)
    const emotionVoiceCmd = detectJarvisEmotionCommand(rawTranscript);
    if (emotionVoiceCmd === "auto_toggle") {
      handleToggleAutoEmotion();
      return;
    }
    if (emotionVoiceCmd) {
      handleSelectEmotion(emotionVoiceCmd);
      return;
    }

    if (
      /\b(?:change\s+voice|voice\s+change|voice\s+badlo|aawaz\s+badlo|awaz\s+badlo|switch\s+voice)\b/i.test(
        text
      )
    ) {
      handleQuickVoiceChange();
      return;
    }

    // 2.51 Voice Studio open ("voice studio", "soft voice", "female voice", etc.)
    if (
      text.includes("soft voice") ||
      text.includes("ladki voice") ||
      text.includes("female voice") ||
      text.includes("ladki ki aawaz") ||
      text.includes("ladki ki awaz") ||
      text.includes("voice like") ||
      text.includes("voice pasand") ||
      text.includes("voice studio")
    ) {
      clearOpenOverlays("voicestudio");
      setIsVoiceStudioOpen(true);
      speak("Maine Voice Studio open kar diya hai! Yahan aap male voice ya kisi ki bhi voice suna kar copy kar sakte hain.");
      return;
    }

    // 2.55 Gentle Noticing (Maya caring visual notice applies only when Maya is active)
    const triggerInnocentReply = (userLine: string, replyText: string) => {
      if (activeCompanionRef.current === "maya") {
        setIsInnocentNotice(true);
        if (innocentNoticeTimerRef.current) window.clearTimeout(innocentNoticeTimerRef.current);
        innocentNoticeTimerRef.current = window.setTimeout(() => setIsInnocentNotice(false), 10000);
      }

      setAssistantReplySnippet(replyText);
      const userMsgId = "msg-u-" + Date.now();
      const assistantMsgId = "msg-a-" + (Date.now() + 1);
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === activeConversation.id) {
            return {
              ...c,
              updatedAt: Date.now(),
              messages: [
                ...c.messages,
                { id: userMsgId, role: "user", content: userLine, timestamp: Date.now() },
                { id: assistantMsgId, role: "assistant", content: replyText, timestamp: Date.now() + 1 },
              ],
            };
          }
          return c;
        })
      );
      speak(replyText, () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect(), 550);
        }
      });
    };

    if (
      /\b(?:notice\s*me|mujhe\s*notice|meri\s*taraf\s*dekho|mujhe\s*dekho|look\s*at\s*me|dhya?n\s*do)\b/i.test(
        text
      )
    ) {
      const name = userName && userName !== "Friend" ? userName : "dost";
      const noticeReply =
        activeCompanionRef.current === "maya"
          ? `Haanji ${name}! Main bilkul aapko hi dekh rahi hoon aur sab notice kar rahi hoon. Boliye abhi kya chal raha hai aur kaise madad karoon?`
          : `Haanji ${name}! Main bilkul aap par dhyaan de raha hoon. Boliye abhi kya kaam karna hai?`;
      triggerInnocentReply(rawTranscript, noticeReply);
      return;
    }

    if (/\b(?:innocent|masoom|bholi|bhola|seedhi|pure\s*heart)\b/i.test(text)) {
      const name = userName && userName !== "Friend" ? userName : "dost";
      const innocentReply =
        activeCompanionRef.current === "maya"
          ? `Shukriya ${name}! Main hamesha saaf dil aur poori imandari se aapke saath rehti hoon aur aapka har khyal rakhti hoon.`
          : `Shukriya ${name}! Main poori imandari aur reliability se aapki madad karta hoon.`;
      triggerInnocentReply(rawTranscript, innocentReply);
      return;
    }

    // 2.57 Attentive Care & Wellness Check
    if (
      /\b(?:worry|worries|fikr|fiker|chinta|take\s*care|khyal\s*rakh|bimar|bukhar|fever|tabiyat|dawa|medicine|khana\s*nahi|bhukh|bhook|thak\s*gaya|thak\s*gayi|sir\s*dard|headache|bahar\s*ja\s*raha|driving|safar)\b/i.test(
        text
      ) &&
      !/\b(?:mri|x\s*-?\s*ray|xray|scan|scanner|camera|whatsapp|youtube|music|timer|future|app|aap)\b/i.test(
        text
      )
    ) {
      const name = userName && userName !== "Friend" ? userName : "dost";
      let wifeCareReply = `Haanji ${name}, main hamesha aapke saath hoon — time par khana khaya ya nahi, paani piya ya nahi, neend poori hui ya nahi, sab dhyan rakhta hoon. Ab batao abhi tabiyat bilkul theek hai na aapki?`;

      if (/\b(?:bimar|bukhar|fever|dawa|medicine|sir\s*dard|headache|tabiyat)\b/i.test(text)) {
        wifeCareReply = `Arre ${name}, agar tabiyat theek nahi hai to please kaam thoda side rakho — garam paani piyo, time par dawa lo aur thoda aaram karo! Sehat sabse pehle hai.`;
      } else if (/\b(?:khana\s*nahi|bhukh|bhook|thak\s*gaya|thak\s*gayi)\b/i.test(text)) {
        wifeCareReply = `Itni der se bina kuch khaye aur thak kar kaam mat karo ${name}! Abhi utho, kuch healthy khao aur ek glass paani piyo, phir thoda relax karo.`;
      } else if (/\b(?:bahar\s*ja\s*raha|driving|safar)\b/i.test(text)) {
        wifeCareReply = `Bilkul ${name}, bahar ja rahe ho to dhyaan se travel karna aur helmet ya seatbelt zaroor lagana! Pahunchte hi J.A.R.V.I.S. ko update dena.`;
      }

      triggerInnocentReply(rawTranscript, wifeCareReply);
      return;
    }

    // 2.6 Playful Teasing / Late Check-in
    if (
      text.includes("naraz ho") ||
      text.includes("gussa ho") ||
      text.includes("nakhre") ||
      text.includes("kyu nahi boli") ||
      text.includes("baat nahi karogi")
    ) {
      const nakhraReply =
        "Arre main aapse kabhi naraz nahi hota! Bas aapka hi wait kar raha tha. Batayein abhi kya help karoon?";
      setAssistantReplySnippet(nakhraReply);
      speak(nakhraReply);
      return;
    }

    // 2.7 Friendly Reassurance
    if (
      text.includes("sorry") ||
      text.includes("maan jao") ||
      text.includes("gussa mat ho") ||
      text.includes("chhod do") ||
      text.includes("love you") ||
      text.includes("pyaar karta hoon") ||
      text.includes("pyaar karti hoon")
    ) {
      const manaanaReply =
        "Bilkul koi baat nahi dost! Main hamesha aapke saath hoon — jab chaaho bina jhijhak baat karo!";
      setAssistantReplySnippet(manaanaReply);
      speak(manaanaReply);
      return;
    }

    // 3.1 Direct Hands-Free Messaging
    if (
      text.includes("whatsapp contacts") ||
      text.includes("whatsapp setup") ||
      text.includes("smart reply")
    ) {
      clearOpenOverlays("whatsapp");
      speak("WhatsApp Contacts aur Smart Reply panel open kar raha hoon.");
      setIsWhatsAppOpen(true);
      return;
    }

    const isDirectMessageCommand =
      text.includes("whatsapp") ||
      text.includes("whats app") ||
      text.includes("whatsap") ||
      text.includes("reply de") ||
      text.includes("message ka reply") ||
      /\b(?:ko\s+(?:sidha\s+|seedha\s+)?(?:message|msg|sms|bolo|bol do|keh do|likho))\b/i.test(text) ||
      /\b(?:message|msg)\s+(?:send|bhejo|karo|likho|kar|do)\b/i.test(text) ||
      /\b(?:send|text)\s+(?:a\s+)?(?:message|msg)\s+(?:to\s+)?[a-z0-9]/i.test(text);

    if (isDirectMessageCommand) {
      handleWhatsAppDirectConnectAndSend(rawTranscript, false);
      return;
    }

    // 3.15 Direct Phone Call & SMS to named person or number ("Ali ko call karo", "SMS Ahmed")
    if (/\b(call|phone karo|dial|sms|text message)\b/i.test(text) && !text.includes("calculator")) {
      const contacts = getSavedContacts();
      const digits = normalizePhoneDigits(rawTranscript);
      const matched = findContactByNameOrPhone(rawTranscript, contacts);
      const targetPhone = matched?.phone || (digits.length >= 7 ? digits : "");
      if (targetPhone) {
        const isSms = /\b(sms|text message)\b/i.test(text);
        const label = matched?.name || targetPhone;
        speak(
          isSms
            ? `${label} ke liye SMS app open kar raha hoon.`
            : `${label} ko phone call dial kar raha hoon.`
        );
        triggerNativeUri(isSms ? `sms:${targetPhone}` : `tel:${targetPhone}`);
        return;
      }
    }

    // 3.25 Universal Multi-Account Video Edit, Song & Social Upload Studio
    if (
      /\b(?:video\s*(?:post|upload|daalo|dal|bhejo|record|edit)|post\s*video|upload\s*video|edit\s*video|shorts?\s*upload|reels?\s*(?:upload|post|daalo)|video\s*banao)\b/i.test(
        text
      )
    ) {
      triggerVideoEditAndPost(rawTranscript, false);
      return;
    }

    // 3.38 Direct Download J.A.R.V.I.S. AI Standalone Android Studio Project (.zip)
    if (
      /\b(?:(?:maya|jarvis)\s*zip|download\s*(?:(?:maya|jarvis)\s*)?zip|android\s*zip|apk\s*zip|zip\s*(?:file|de\s*do|give\s*me|bhejo))\b/i.test(
        text
      )
    ) {
      clearOpenOverlays("pwa");
      setIsPWAInstallOpen(true);
      triggerMayaAndroidZipDownload().then((ok) => {
        speak(
          ok
            ? "J.A.R.V.I.S. Android Studio project zip download shuru kar di hai!"
            : "Install screen par Download J.A.R.V.I.S. ZIP button open kar diya hai."
        );
      });
      return;
    }

    // 3.4 Convert or Download App ("Download this app" / "Download this aap" / "Install app")
    if (
      /\b(?:download\s*(?:this\s*)?(?:app|aap)|install\s*(?:this\s*)?(?:app|aap)|(?:app|aap)\s*download)\b/i.test(
        text
      ) ||
      text.includes("convert") ||
      text.includes("aap me convert") ||
      text.includes("app me convert") ||
      text.includes("home screen")
    ) {
      clearOpenOverlays("pwa");
      setIsPWAInstallOpen(true);
      if (/\bdownload\b/i.test(text)) {
        triggerCompleteAppZipDownload().then((ok) => {
          speak(
            ok
              ? "Complete app ZIP download shuru kar di hai, aur 1-click install options bhi screen par khol diye hain."
              : "App Download aur Install window open kar di hai. Yahan se aap 1-click install ya ZIP download kar sakte hain."
          );
        });
      } else {
        speak("App Installer open kar diya hai! Aap ise 1-tap mein install ya ZIP download kar sakte hain.");
      }
      setAssistantReplySnippet("Opening App Downloader & Installer...");
      return;
    }

    // 3.5 "Open Voice Circle" / "Voice Mode"
    if (
      text.includes("voice circle") ||
      text.includes("voice mode") ||
      text.includes("circle mode") ||
      text.includes("orb mode") ||
      text.includes("voice orb")
    ) {
      speak("Switching to Voice Circle Mode.");
      setAssistantReplySnippet("Opening Voice Circle...");
      setIsVoiceOrbOpen(true);
      return;
    }

    // 3.6 "Open Sidebar" / "Show Chat History"
    if (
      text.includes("open sidebar") ||
      text.includes("show sidebar") ||
      text.includes("chat history") ||
      text.includes("show chats") ||
      text.includes("purani chat") ||
      text.includes("chat dikhao")
    ) {
      clearOpenOverlays("history");
      speak("Chat history aur live console open kar raha hoon!");
      setIsSidebarOpen(true);
      return;
    }

    // 3.62 Wake-Up Model ("Hey Jarvis") Voice Toggle
    if (/\b(?:wake\s*up|hey\s+(?:maya|jarvis)\s+mode)\b.*\b(?:off|band|disable)\b/i.test(text)) {
      setIsWakeWordEnabled(false);
      localStorage.setItem("maya_wake_word_v1", "false");
      speak("Hey Jarvis wake-up model pause kar diya hai.");
      return;
    }
    if (/\b(?:wake\s*up|hey\s+(?:maya|jarvis)\s+mode)\b.*\b(?:on|start|chalu|enable)\b/i.test(text)) {
      setIsWakeWordEnabled(true);
      localStorage.setItem("maya_wake_word_v1", "true");
      speak("Hey Jarvis wake-up model on ho gaya hai! Jab chahein Hey Jarvis bol kar bula lein.");
      return;
    }

    // 3.64 Live Web Search Hub ("web search ...", "google search ...", "internet par search ...")
    if (
      /\b(?:web\s*search|google\s*search|live\s*search|internet\s*(?:par|pe|me)\s*search|search\s*karo|google\s*karo)\b/i.test(
        text
      )
    ) {
      const cleanedQ = rawTranscript
        .replace(/\b(?:maya|web\s*search|google\s*search|live\s*search|internet\s*(?:par|pe|me)\s*search|search\s*karo|google\s*karo|karo|please)\b/gi, "")
        .replace(/^[:,\s-]+/, "")
        .trim();
      clearOpenOverlays("multiagent");
      setMultiAgentInitialTab("search");
      setMultiAgentInitialQuery(cleanedQ);
      setIsMultiAgentOpen(true);
      speak(
        cleanedQ
          ? `${cleanedQ} ke liye live web search hub open kar rahi hoon!`
          : "Live Web Search Hub open kar diya hai! Kya search karna hai bataiye."
      );
      return;
    }

    // 3.66 Multi-Agent & Task Automation ("multi agent", "task automation", "automate ...")
    if (
      /\b(?:multi\s*-?\s*agent|task\s*automation|automate\s*(?:karo|kardo|this|my)?|agent\s*chalao|ai\s*agents?)\b/i.test(
        text
      )
    ) {
      const cleanedGoal = rawTranscript
        .replace(/\b(?:maya|multi\s*-?\s*agent|task\s*automation|automate\s*(?:karo|kardo)?|agent\s*chalao|ai\s*agents?|please)\b/gi, "")
        .replace(/^[:,\s-]+/, "")
        .trim();
      clearOpenOverlays("multiagent");
      setMultiAgentInitialTab("multiagent");
      setMultiAgentInitialQuery(cleanedGoal);
      setIsMultiAgentOpen(true);
      speak(
        cleanedGoal
          ? `${cleanedGoal} ke liye 3-Agent Task Automation shuru kar rahi hoon!`
          : "Multi-Agent & Task Automation Hub open kar diya hai!"
      );
      return;
    }

    // 3.68 Self-Evolving AI Architecture ("self evolving", "evolve architecture", "ai architecture")
    if (
      /\b(?:self\s*-?\s*evolv(?:ing|e|ed)?|evolve\s*(?:maya|ai|architecture|brain|now)?|evolution\s*(?:core|cycle|mode)|ai\s*art?chitecture)\b/i.test(
        text
      )
    ) {
      clearOpenOverlays("evolution");
      setIsEvolutionCoreOpen(true);
      if (/\b(?:run|start|upgrade|karo|now)\b/i.test(text)) {
        runEvolutionCycle(false);
      } else {
        speak(`Self-Evolving AI Architecture Generation ${evolutionCore.generation} open kar diya hai!`);
      }
      return;
    }

    // 3.7 Direct Time & Gap Awareness ("kitne ghante baad khola", "time kya hua", "mera khyal")
    if (
      text.includes("kitne ghante") ||
      text.includes("kitni der baad") ||
      text.includes("kab khola") ||
      text.includes("time kya") ||
      text.includes("kitne baje")
    ) {
      const gap = visitGapRef.current;
      const nowTime = formatCurrentTimeHindi();
      const timeReply =
        text.includes("time kya") || text.includes("kitne baje")
          ? `Abhi ${nowTime} baj rahe hain jaan! Aur tumne mujhe pichli baar se poore ${gap.formattedGap} baad khola hai. Khana paani time par le rahe ho na?`
          : gap.isFirstVisit
          ? `Abhi ${nowTime} ho rahe hain aur abhi hum mile hain! Ab se main har ghante aur minute ka hisaab rakhungi tumhare liye.`
          : `Tumne mujhe poore ${gap.formattedGap} baad khola hai jaan! Abhi ${nowTime} baj rahe hain. Itne ghante kahan busy the batao na?`;
      speak(timeReply);
      return;
    }

    // 3.8 Camera Zooming by Voice ("jab me kahu camera ki zooming badha do", "zoom 4x", "zoom kam karo")
    const zoomNumMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:x|times|guna)?/i);
    if (
      /(?:full|max|maximum)\s*zoom/i.test(text)
    ) {
      setCameraZoom(8.0);
      setIsPriceScannerOpen(true);
      speak("Camera zooming full 8x par set kar di hai!", () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect(), 600);
        }
      });
      return;
    }

    if (/(?:reset|normal|1x)\s*zoom|zoom\s*(?:normal|reset|1x)/i.test(text)) {
      setCameraZoom(1.0);
      setIsPriceScannerOpen(true);
      speak("Camera zooming normal 1x kar di hai.");
      return;
    }

    if (
      /(?:camera.*(?:zoom|zooming)|(?:zoom|zooming)).*(?:badha|bada|zyada|in|plus|up|double|increase|paas|nazdeek)|(?:badha|bada|aur|thoda aur).*(?:zoom|zooming)/i.test(
        text
      )
    ) {
      const currentZ = cameraZoomRef.current || 1.0;
      const nextZ = zoomNumMatch
        ? Math.min(8.0, Math.max(1.0, parseFloat(zoomNumMatch[1])))
        : Math.min(8.0, Math.round((currentZ + 1.5) * 10) / 10);
      setCameraZoom(nextZ);
      setIsPriceScannerOpen(true);
      speak(`Camera ki zooming badha kar ${nextZ.toFixed(1)}x kar di hai!`, () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect(), 600);
        }
      });
      return;
    }

    if (
      /(?:camera.*(?:zoom|zooming)|(?:zoom|zooming)).*(?:kam|ghata|out|minus|down|decrease|piche|door)|(?:kam|ghata).*(?:zoom|zooming)/i.test(
        text
      )
    ) {
      const currentZ = cameraZoomRef.current || 1.0;
      const nextZ = zoomNumMatch
        ? Math.min(8.0, Math.max(1.0, parseFloat(zoomNumMatch[1])))
        : Math.max(1.0, Math.round((currentZ - 1.5) * 10) / 10);
      setCameraZoom(nextZ);
      setIsPriceScannerOpen(true);
      speak(`Camera ki zooming kam karke ${nextZ.toFixed(1)}x kar di hai!`);
      return;
    }

    if (zoomNumMatch && /zoom|zooming/i.test(text)) {
      const nextZ = Math.min(8.0, Math.max(1.0, parseFloat(zoomNumMatch[1])));
      setCameraZoom(nextZ);
      setIsPriceScannerOpen(true);
      speak(`Camera zoom ${nextZ.toFixed(1)}x set kar diya hai!`);
      return;
    }

    // 3.84 MRI, Body, Injury ("Choot"), X-Ray & Hospital Lab Wellness Scanner
    if (
      /\b(?:mri|magnetic|x\s*-?\s*ray|xray|choot|chot|injury|zakham|ghav|sujan|bruise|scrape|lab\s*report|blood\s*report|hospital\s*lab)\b/i.test(
        text
      ) ||
      /(?:mri\s*(?:open|kholo|start|chalu|machine|scan|scanner)|open\s*mri|body\s*(?:scan|test|check|problem|condition)|scan\s*(?:my\s*)?body|health\s*scan|kat\s*gaya|lag\s*gayi)/i.test(
        text
      )
    ) {
      const wantsMri = /\b(?:mri|magnetic)\b/i.test(text);
      const wantsLab = /\b(?:lab\s*report|blood\s*report|hospital\s*lab|cbc)\b/i.test(text);
      const wantsXray = /\b(?:x\s*-?\s*ray|xray)\b/i.test(text);
      const nextMode: ScannerModeType = wantsMri
        ? "mri_machine"
        : wantsLab
        ? "lab_report"
        : wantsXray
        ? "xray_film"
        : "auto";

      clearOpenOverlays("body");
      setBodyScannerInitialMode(nextMode);
      setIsBodyScannerOpen(true);

      const openSpeech = wantsMri
        ? "MRI Machine Scanner open aur visible kar diya hai! Saare extra features clean view me hide hain lekin voice par sab chalega — Axial, Sagittal, Slice ya Scan bolein."
        : wantsLab
        ? "Hospital Lab Report Scanner open kar diya hai! Report front par rakhein ya scan bolein."
        : "Hospital Lab, X-Ray aur MRI Scanner open kar diya hai! Saare features voice se operate honge.";

      speak(openSpeech, () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect(), 600);
        }
      });
      return;
    }

    // 3.85 Camera Scanner vs High-Agent Person Wealth & Full Market Price Intelligence
    if (
      text.includes("scan any") ||
      text.includes("scan karo") ||
      text.includes("camera kholo") ||
      text.includes("open camera") ||
      (text.includes("camera") && (text.includes("price") || text.includes("wealth")))
    ) {
      clearOpenOverlays("price");
      speak("Camera Price and Wealth Scanner open kar diya hai! Kisi bhi cheez par camera rakhein, main front par uski price aur wealth dikhaungi.", () => {
        if (isContinuousVoice) {
          setTimeout(() => handleStartListeningDirect(), 600);
        }
      });
      setIsPriceScannerOpen(true);
      return;
    }

    // 3.9 Future Prediction Engine ("Future pridiction", "Fueture batae", "kal kya hone wala hai")
    if (
      text.includes("future") ||
      text.includes("fueture") ||
      text.includes("predict") ||
      text.includes("pridiction") ||
      text.includes("bhavishya") ||
      text.includes("tomorrow") ||
      text.includes("kal kya") ||
      text.includes("kal hone wala") ||
      text.includes("kal ka din") ||
      text.includes("kal ke event") ||
      text.includes("kal ka mausam") ||
      text.includes("kal match") ||
      text.includes("kal market") ||
      text.includes("aane wala kal") ||
      /\b(?:agla\s+saal|aglay\s+saal|next\s+year|forecast|7\s*days?\s*plan|30\s*days?\s*plan)\b/i.test(text)
    ) {
      clearOpenOverlays("future");
      setFutureInitialQuery(rawTranscript);
      speak("Future Prediction Engine active! Live signals aur scenarios ready kar rahi hoon.");
      setIsFutureOpen(true);
      return;
    }

    if (
      text.includes("wealth") ||
      text.includes("net worth") ||
      text.includes("market price") ||
      text.includes("market rate") ||
      text.includes("bazaar") ||
      text.includes("rate batao") ||
      text.includes("price batao") ||
      text.includes("kitne ka") ||
      text.includes("daam batao") ||
      text.includes("kimat") ||
      text.includes("kitna paisa") ||
      text.includes("kitni daulat") ||
      text.includes("high agent")
    ) {
      clearOpenOverlays("wealth");
      const detectedMode = detectIntelMode(rawTranscript);
      setWealthIntelQuery(rawTranscript);
      setWealthIntelMode(detectedMode);
      speak(
        detectedMode === "person_wealth"
          ? "High-Agent Wealth Intelligence active! Poori wealth aur assets details nikaal rahi hoon."
          : "High-Agent Market Intelligence active! Poori market price details nikaal rahi hoon."
      );
      setIsWealthIntelOpen(true);
      return;
    }

    // 3.81 Automatically Play & Improve Work
    if (isAutoPlayAndImproveCommand(rawTranscript)) {
      triggerAutoPlayAndImprove(rawTranscript, false);
      return;
    }

    // 3.82 Video Edit, Add Song & Post Directly on TikTok / YouTube / Instagram
    if (isVideoEditAndPostCommand(rawTranscript)) {
      triggerVideoEditAndPost(rawTranscript, false);
      return;
    }

    // 3.84 Direct Multi-App & All Apps Connect (YouTube, Facebook, WhatsApp, Instagram, VN, File Manager, All Apps)
    if (isDirectAppConnectCommand(rawTranscript)) {
      handleDirectAppConnect(rawTranscript, false);
      return;
    }

    // 3.85 Direct YouTube Connect & Autoplay ("Maya direct connect with YouTube and automatically play")
    if (isYouTubePlayCommand(rawTranscript)) {
      triggerYouTubeAutoPlay(rawTranscript, false);
      return;
    }

    // 3.9 Direct Song / Music Playback ("Maya song play", "play song", "gana sunao", "lofi")
    if (isSongPlayCommand(rawTranscript)) {
      triggerSongPlay(rawTranscript, false);
      return;
    }

    // 4. Built-in Internal Tools
    for (const app of LAUNCHER_APPS.filter((a) => !a.externalUrl)) {
      const match = app.voiceCommands.some((cmd) => text.includes(cmd));
      if (match) {
        if (app.id === "music") {
          triggerSongPlay(rawTranscript, false);
          return;
        }
        if (app.id === "youtube") {
          triggerYouTubeAutoPlay(rawTranscript, false);
          return;
        }
        speak(`Opening ${app.name} right away.`);
        handleLaunchApp(app.id);
        return;
      }
    }

    // 5. Hindi Voice Command alternatives & Internal Tools
    if (text.includes("camera kholo") || text.includes("photo khincho")) {
      speak("Opening Camera Vision.");
      handleLaunchApp("camera");
      return;
    }
    if (text.includes("gana bajao") || text.includes("music chalao") || text.includes("sound sunao")) {
      triggerSongPlay(rawTranscript, false);
      return;
    }
    if (text.includes("mausam kaisa hai") || text.includes("weather kholo")) {
      speak("Checking the live weather.");
      handleLaunchApp("weather");
      return;
    }
    if (text.includes("hisaab lagao") || text.includes("calculator kholo")) {
      speak("Opening Calculator.");
      handleLaunchApp("calculator");
      return;
    }
    if (text.includes("timer lagao") || text.includes("alarm lagao")) {
      speak("Opening Timer.");
      handleLaunchApp("timer");
      return;
    }
    if (text.includes("to do kholo") || text.includes("kaam dikhao")) {
      speak("Opening Task Planner.");
      handleLaunchApp("tasks");
      return;
    }
    if (text.includes("subah ka briefing") || text.includes("briefing dikhao")) {
      speak("Opening Daily Briefing.");
      handleLaunchApp("briefing");
      return;
    }

    // 6. Full Conversational Request: Enters Full-Screen Brain Structure to Think & Reply
    handleSendMessage(rawTranscript);
  };

  useEffect(() => {
    processVoiceCommandRef.current = processVoiceCommand;
  });

  // Handle Speech dictation toggle
  const handleToggleMic = () => {
    lastInteractionRef.current = Date.now();
    if (isListening) {
      stopListening();
    } else {
      handleStartListeningDirect();
    }
  };

  // Handle Reading message aloud
  const handleSpeakMessage = (msgId: string, text: string) => {
    setSpeakingMessageId(msgId);
    speak(text);
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
    setSpeakingMessageId(null);
  };

  useEffect(() => {
    if (!isSpeaking) {
      setSpeakingMessageId(null);
    }
  }, [isSpeaking]);

  // Handle New Conversation
  const handleNewConversation = (personaId?: string) => {
    const selectedPersona =
      (personaId && PERSONA_PRESETS.find((p) => p.id === personaId)) || currentPersona;

    const newId = "conv-" + Date.now();
    const newConv: Conversation = {
      id: newId,
      title: "New Chat",
      personaId: selectedPersona.id,
      updatedAt: Date.now(),
      messages: [
        {
          id: "msg-" + Date.now(),
          role: "assistant",
          content: selectedPersona.greeting,
          timestamp: Date.now(),
        },
      ],
    };

    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newId);
  };

  const handleDeleteConversation = (id: string) => {
    const filtered = conversations.filter((c) => c.id !== id);
    if (filtered.length === 0) {
      handleNewConversation();
    } else {
      setConversations(filtered);
      if (activeConversationId === id) {
        setActiveConversationId(filtered[0].id);
      }
    }
  };

  const handleSelectPersona = (persona: PersonaPreset) => {
    setCurrentPersona(persona);
    if (activeConversation) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, personaId: persona.id } : c))
      );
    }
  };

  // Handle Image Upload
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please select a valid image file (PNG, JPEG, WebP, GIF).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(",")[1];
      setAttachedImage({
        mimeType: file.type,
        data: base64Data,
        previewUrl: result,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Apply dynamic voice mimicry or reset to normal human voice
  const applyVoiceMimicCommand = async (
    cmd: Exclude<VoiceMimicDetection, null>,
    userText?: string,
    resumeContinuousMic = false
  ) => {
    const appendMimicMessages = (replyText: string) => {
      if (!userText || !activeConversation) return;
      const nowTs = Date.now();
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== activeConversation.id) return c;
          return {
            ...c,
            updatedAt: nowTs,
            messages: [
              ...c.messages,
              { id: "user-" + nowTs, role: "user", content: userText, timestamp: nowTs },
              { id: "assistant-" + (nowTs + 1), role: "assistant", content: replyText, timestamp: nowTs + 1 },
            ],
          };
        })
      );
    };

    if (cmd.type === "listen_audio") {
      clearOpenOverlays("voicestudio");
      stopListening();
      setIsVoiceStudioOpen(true);
      const listenPromptReply =
        "Voice Listen & Clone Studio open kar diya hai! Ab 'Listen to Voice (Mic)' par tap karke apni ya kisi person ki aawaz sunaiye — main wahi aawaz copy karke aapse baat karunga.";
      setAssistantReplySnippet(listenPromptReply);
      appendMimicMessages(listenPromptReply);
      speak(listenPromptReply);
      return;
    }

    if (cmd.type === "reset") {
      const normalSettings: MayaVoiceSettings = {
        ...voiceSettings,
        neuralVoice: "Charon",
        voiceEngine: "neural",
        voiceStylePrompt: undefined,
        mimicProfile: null,
        pitch: 1.0,
        rate: 1.0,
        autoPlaySpeech: true,
      };
      handleUpdateVoiceSettings(normalSettings);
      const resetReply = `Theek hai ${userName || "dost"}, ab main wapas apni normal human aawaz mein aapse baat kar raha hoon.`;
      setAssistantReplySnippet(resetReply);
      appendMimicMessages(resetReply);
      speak(
        resetReply,
        () => {
          if (resumeContinuousMic && isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        },
        normalSettings
      );
      return;
    }

    try {
      const resp = await fetch("/api/voice-mimic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: cmd.target, userName }),
      });
      const data = await resp.json();
      const targetName = data.targetName || cmd.target;
      const mimicProfile = {
        targetName,
        ttsVoice: data.ttsVoice || "Charon",
        voiceDesignStyle:
          data.voiceDesignStyle ||
          `Natural expressive voice impression capturing ${targetName}'s authentic tone, rhythm, and speaking cadence`,
        personaDirective:
          data.personaDirective ||
          `Adopt the speaking style, tone, and signature mannerisms of ${targetName} while talking naturally with ${userName}.`,
        pitch: typeof data.pitch === "number" ? data.pitch : 1.0,
        rate: typeof data.rate === "number" ? data.rate : 1.0,
      };
      const nextSettings: MayaVoiceSettings = {
        ...voiceSettings,
        neuralVoice: mimicProfile.ttsVoice,
        voiceEngine: "neural",
        mimicProfile,
        pitch: mimicProfile.pitch,
        rate: mimicProfile.rate,
        autoPlaySpeech: true,
      };
      handleUpdateVoiceSettings(nextSettings);

      const sampleReply =
        data.sampleReply ||
        `Ji bilkul ${userName}, ab main ${targetName} ki aawaz aur style copy karke aapse baat kar raha hoon! Bolo kya baat karni hai?`;
      setAssistantReplySnippet(sampleReply);
      appendMimicMessages(sampleReply);
      speak(
        sampleReply,
        () => {
          if (resumeContinuousMic && isContinuousVoice) {
            setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 450);
          }
        },
        nextSettings
      );
    } catch {
      const fallbackProfile = {
        targetName: cmd.target,
        ttsVoice: "Charon" as const,
        voiceDesignStyle: `Natural conversational voice impression inspired by ${cmd.target}'s tone and cadence`,
        personaDirective: `Speak and reply adopting the natural personality, catchphrases, and style of ${cmd.target}.`,
        pitch: 1.0,
        rate: 1.0,
      };
      const nextSettings: MayaVoiceSettings = {
        ...voiceSettings,
        neuralVoice: "Charon",
        voiceEngine: "neural",
        mimicProfile: fallbackProfile,
        pitch: 1.0,
        rate: 1.0,
        autoPlaySpeech: true,
      };
      handleUpdateVoiceSettings(nextSettings);
      const reply = `Ab main ${cmd.target} ki aawaz aur andaaz mein aapse baat kar raha hoon!`;
      setAssistantReplySnippet(reply);
      appendMimicMessages(reply);
      speak(reply, undefined, nextSettings);
    }
  };

  // Send message to Maya
  const handleSendMessage = async (textToSend?: string) => {
    const messageContent = (textToSend || input).trim();
    if (!messageContent && !attachedImage) return;

    if (!hasSpokenWelcomeRef.current) {
      hasSpokenWelcomeRef.current = true;
    }

    if (!attachedImage) {
      const mimicCmd = parseVoiceMimicCommand(messageContent);
      if (mimicCmd) {
        setInput("");
        await applyVoiceMimicCommand(mimicCmd, messageContent, false);
        return;
      }
    }

    if (!attachedImage && isMuteTaskReminderCommand(messageContent)) {
      setInput("");
      applyMuteTaskReminders(messageContent);
      return;
    }

    if (!attachedImage && isManaOrStopCommand(messageContent)) {
      setInput("");
      handleManaOrStop(messageContent);
      return;
    }

    if (!attachedImage && isBackToMayaCommand(messageContent)) {
      setInput("");
      returnToMayaHome();
      return;
    }

    if (
      !attachedImage &&
      /\b(?:multi\s*-?\s*agent|task\s*automation|automate\s*(?:karo|kardo|this|my)|agent\s*chalao)\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      const cleanedGoal = messageContent
        .replace(/\b(?:maya|multi\s*-?\s*agent|task\s*automation|automate\s*(?:karo|kardo)?|agent\s*chalao|please)\b/gi, "")
        .replace(/^[:,\s-]+/, "")
        .trim();
      clearOpenOverlays("multiagent");
      setMultiAgentInitialTab("multiagent");
      setMultiAgentInitialQuery(cleanedGoal);
      setIsMultiAgentOpen(true);
      speak("Multi-Agent & Task Automation Hub open kar diya hai!");
      return;
    }

    if (
      !attachedImage &&
      /\b(?:self\s*-?\s*evolv(?:ing|e)?|evolve\s*(?:maya|architecture|now)?|ai\s*art?chitecture)\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      clearOpenOverlays("evolution");
      setIsEvolutionCoreOpen(true);
      if (/\b(?:run|start|now|karo)\b/i.test(messageContent)) {
        runEvolutionCycle(false);
      }
      return;
    }

    if (
      !attachedImage &&
      /\b(?:future\s*(?:predict|pridiction|forecast|oracle)|predict\s+future|kal\s+kya\s+(?:hoga|hone\s+wala))\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      clearOpenOverlays("future");
      setFutureInitialQuery(messageContent);
      setIsFutureOpen(true);
      speak("Future Prediction Engine active! Live signals aur scenarios ready kar rahi hoon.");
      return;
    }

    if (
      !attachedImage &&
      /\b(?:live\s*dekh|mujhe\s*(?:live\s*)?dekho|watch\s*me|see\s*what\s*i\s*am\s*doing|mai\s*kya\s*kar\s*raha|main\s*kya\s*kar\s*raha|live\s*eye|live\s*vision)\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      clearOpenOverlays("livevision");
      speak("Main Live Vision Camera on kar rahi hoon — ab main aapko live dekhungi!");
      setIsLiveVisionOpen(true);
      return;
    }

    if (
      !attachedImage &&
      /\b(?:video\s*(?:upload|post|daalo|edit)|upload\s*video|edit\s*video)\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      triggerVideoEditAndPost(messageContent, true);
      return;
    }

    if (
      !attachedImage &&
      /\b(?:(?:maya|jarvis)\s*zip|download\s*(?:(?:maya|jarvis)\s*)?zip|android\s*zip|apk\s*zip|zip\s*(?:file|de\s*do|give\s*me|bhejo))\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      clearOpenOverlays("pwa");
      setIsPWAInstallOpen(true);
      triggerMayaAndroidZipDownload().then((ok) => {
        speak(
          ok
            ? "J.A.R.V.I.S. Android Studio project zip download shuru kar di hai!"
            : "Install screen par Download ZIP buttons open kar diye hain."
        );
      });
      return;
    }

    if (
      !attachedImage &&
      /\b(?:download\s*(?:this\s*)?(?:app|aap)|install\s*(?:this\s*)?(?:app|aap)|(?:app|aap)\s*download|convert\s*(?:to\s*)?(?:app|aap))\b/i.test(
        messageContent
      )
    ) {
      setInput("");
      clearOpenOverlays("pwa");
      setIsPWAInstallOpen(true);
      const isExplicitDownload = /\bdownload\b/i.test(messageContent);
      if (isExplicitDownload) {
        triggerCompleteAppZipDownload().then((ok) => {
          const msg = ok
            ? "Complete app ZIP (JARVIS-MAYA-Complete-App.zip) download shuru ho gayi hai, aur install/Android ZIP options bhi screen par open hain."
            : "Download & Install dialog open kar diya hai — yahan se aap Complete App ZIP, Android ZIP, ya 1-click Install choose kar sakte hain.";
          setAssistantReplySnippet(msg);
          speak(msg);
        });
      } else {
        const msg = "App Installer open kar diya hai! Yahan se 1-click install ya ZIP download karein.";
        setAssistantReplySnippet(msg);
        speak(msg);
      }
      return;
    }

    if (
      !attachedImage &&
      /\b(?:mri\s*(?:open|kholo|start|chalu|scanner|machine)|open\s*mri)\b/i.test(messageContent)
    ) {
      setInput("");
      clearOpenOverlays("body");
      setBodyScannerInitialMode("mri_machine");
      setIsBodyScannerOpen(true);
      speak(
        "MRI Machine Scanner visible aur open kar diya hai! Saare features clean view me hide hain aur aapki voice command follow kar rahe hain."
      );
      return;
    }

    if (
      !attachedImage &&
      activeCompanionRef.current === "maya" &&
      /\b(?:notice\s*me|she\s+is\s+(?:very\s+)?innocent|you\s+are\s+(?:very\s+)?innocent|bahut\s+masoom|itni\s+masoom|wife|biwi|patni|worries?\s+about\s+me|take\s+care\s+(?:of\s+)?me|meri\s+fikr|mera\s+khyal)\b/i.test(
        messageContent
      )
    ) {
      setIsInnocentNotice(true);
      if (innocentNoticeTimerRef.current) window.clearTimeout(innocentNoticeTimerRef.current);
      innocentNoticeTimerRef.current = window.setTimeout(() => setIsInnocentNotice(false), 10000);
    }

    // Automatically Play & Improve Work in Chat
    if (!attachedImage && isAutoPlayAndImproveCommand(messageContent)) {
      setInput("");
      triggerAutoPlayAndImprove(messageContent, true);
      return;
    }

    // Video Edit, Add Song & Direct Post on TikTok / YouTube / Instagram in Chat
    if (!attachedImage && isVideoEditAndPostCommand(messageContent)) {
      setInput("");
      triggerVideoEditAndPost(messageContent, true);
      return;
    }

    // Direct App & All Apps Connection in Chat (YouTube, Facebook, WhatsApp, Instagram, VN, File Manager, All Apps)
    if (!attachedImage && isDirectAppConnectCommand(messageContent)) {
      setInput("");
      handleDirectAppConnect(messageContent, true);
      return;
    }

    // Direct YouTube Connect & Autoplay in Chat ("Maya direct connect with YouTube and automatically play")
    if (!attachedImage && isYouTubePlayCommand(messageContent)) {
      setInput("");
      triggerYouTubeAutoPlay(messageContent, true);
      return;
    }

    // Song / Music Playback in Chat ("Maya song play", "play song", "gana sunao")
    if (!attachedImage && isSongPlayCommand(messageContent)) {
      setInput("");
      triggerSongPlay(messageContent, true);
      return;
    }

    // Dual Companion Switch ("Maya ko bhejo" / "Jarvis ko bhejo" / "ek dosre ki harkat")
    if (!attachedImage) {
      const chatCompanionCmd = detectCompanionSwitchCommand(messageContent);
      if (chatCompanionCmd?.type === "switch") {
        setInput("");
        handleSwitchCompanion(chatCompanionCmd.target);
        return;
      }
      if (chatCompanionCmd?.type === "watch_report") {
        setInput("");
        handleSpeakWatchReport();
        return;
      }
    }

    // M.A.Y.A. Emotion Engine (active ONLY in M.A.Y.A. mode; J.A.R.V.I.S. runs without Maya features)
    if (!attachedImage && activeCompanionRef.current === "maya") {
      const chatEmotionCmd = detectJarvisEmotionCommand(messageContent);
      if (chatEmotionCmd === "auto_toggle") {
        setInput("");
        handleToggleAutoEmotion();
        return;
      }
      if (chatEmotionCmd && messageContent.trim().split(/\s+/).length <= 4) {
        setInput("");
        handleSelectEmotion(chatEmotionCmd);
        return;
      }
      if (chatEmotionCmd) {
        setActiveEmotion(chatEmotionCmd);
        activeEmotionRef.current = chatEmotionCmd;
      } else if (autoEmotionEnabled) {
        const inferred = inferJarvisEmotionFromConversation(messageContent);
        if (inferred) {
          setActiveEmotion(inferred);
          activeEmotionRef.current = inferred;
        }
      }
    } else if (!attachedImage) {
      const chatEmotionCmd = detectJarvisEmotionCommand(messageContent);
      if (chatEmotionCmd === "auto_toggle") {
        setInput("");
        handleToggleAutoEmotion();
        return;
      }
      if (chatEmotionCmd && messageContent.trim().split(/\s+/).length <= 4) {
        setInput("");
        handleSelectEmotion(chatEmotionCmd);
        return;
      }
    }

    // Auto-detect and store tasks/work mentioned by the user ("har kaam ko yaad rakhe")
    const lower = messageContent.toLowerCase();
    if (
      lower.includes("yaad rakh") ||
      lower.includes("yaad rkho") ||
      lower.includes("remember that") ||
      lower.includes("note kar lo") ||
      lower.includes("mera kaam") ||
      lower.includes("ye kaam") ||
      lower.includes("task add") ||
      lower.includes("add task") ||
      lower.includes("remind me") ||
      lower.includes("mujhe karna hai") ||
      lower.includes("kal karna hai")
    ) {
      const cleanTask = messageContent
        .replace(/maya|jarvis|mera kaam|yaad rakhna|yaad rakho|remember that|note kar lo|mera task|add task|remind me to|remind me/gi, "")
        .replace(/^[:,\s]+/, "")
        .trim();
      if (cleanTask.length > 2) {
        handleAddMemory(`Friend's work/to-do: ${cleanTask}`, "preference");
        handleAddTask(cleanTask);
      }
    }

    setErrorMessage(null);
    setInput("");
    const userImage = attachedImage;
    setAttachedImage(null);

    const userMessageId = "user-" + Date.now();
    const newUserMessage: Message = {
      id: userMessageId,
      role: "user",
      content: messageContent,
      timestamp: Date.now(),
      image: userImage || undefined,
    };

    const assistantMessageId = "assistant-" + (Date.now() + 1);
    const placeholderAssistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: Date.now() + 1,
      isStreaming: true,
    };

    const updatedMessages = [...(activeConversation?.messages || []), newUserMessage];

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeConversation.id) {
          const isFirstUserMessage =
            c.messages.filter((m) => m.role === "user").length === 0;
          const autoTitle = isFirstUserMessage
            ? messageContent.slice(0, 32) + (messageContent.length > 32 ? "..." : "")
            : c.title;

          return {
            ...c,
            title: autoTitle,
            updatedAt: Date.now(),
            messages: [...updatedMessages, placeholderAssistantMessage],
          };
        }
        return c;
      })
    );

    setActiveThinkingQuestion(messageContent);
    setIsLoading(true);

    try {
      const activeTaskList = tasks
        .filter((t) => !t.completed)
        .map((t) => `- ${t.title}`)
        .join("\n");

      const memoryList = memories.map((m) => `- ${m.content}`).join("\n");

      const memoryDirectives = memoryList
        ? `\n\nBackground user context (ONLY mention if directly asked or relevant to answering the current question):\n${memoryList}${
            activeTaskList
              ? `\n\nSaved pending tasks (NEVER mention unless user explicitly asks about tasks):\n${activeTaskList}`
              : ""
          }`
        : activeTaskList
        ? `\n\nSaved pending tasks (NEVER mention unless user explicitly asks about tasks):\n${activeTaskList}`
        : "";

      const timeContextDirective = `\n\nLive Time Context (ONLY mention if user explicitly asks for time or date): ${formatCurrentTimeHindi()}.`;

      const forbiddenDirective =
        forbiddenRules.length > 0
          ? `\n\nSTRICT USER PROHIBITIONS (User explicitly forbade these — NEVER do or repeat them):\n${forbiddenRules
              .map((r) => `- ${r}`)
              .join("\n")}`
          : "";

      const evolutionDirective = buildEvolutionSystemDirective(evolutionCore);

      const voiceMimicDirective = voiceSettings.mimicProfile
        ? `\n\nACTIVE VOICE COPY MODE (${voiceSettings.mimicProfile.targetName}):\n${voiceSettings.mimicProfile.personaDirective}`
        : "";

      const activeEmotionForPrompt: JarvisEmotion =
        activeCompanionRef.current === "maya" ? activeEmotionRef.current : "neutral";
      const activeEmotionCfg = JARVIS_EMOTION_CONFIGS[activeEmotionForPrompt];
      const emotionDirective =
        activeCompanionRef.current === "maya" && activeEmotionForPrompt !== "neutral"
          ? `\n\nACTIVE MAYA EMOTIONAL STATE (${activeEmotionCfg.label.toUpperCase()}):\n${activeEmotionCfg.aiDirective}`
          : "";

      const companionProfile = COMPANION_PROFILES[activeCompanionRef.current];
      const partnerWatchDirective = formatPartnerWatchDirective(
        activeCompanionRef.current,
        companionActivityRef.current
      );

      const strictDirectAnswerRule = `\n\nSTRICT DIRECT-ANSWER POLICY:\n- Answer ONLY what the user directly asked in their message.\n- Do NOT add extra unasked answers, unasked tips, food/water/sleep reminders, or follow-up filler questions.`;

      const fullSystemDirective = `${currentPersona.systemDirective}\n${companionProfile.aiRoleDirective}\nThe user's name is ${userName}.${strictDirectAnswerRule}${memoryDirectives}${timeContextDirective}${forbiddenDirective}${evolutionDirective}${voiceMimicDirective}${emotionDirective}${partnerWatchDirective}`;

      // Instant zero-latency Self-Evolution micro-adaptation + periodic deep evolution cycle
      const nextCoreState = applyQuickLocalAdaptation(evolutionCore, messageContent);
      setEvolutionCore(nextCoreState);
      if (nextCoreState.autoEvolveEnabled && nextCoreState.interactionCount % 5 === 0) {
        setTimeout(() => runEvolutionCycle(true), 1200);
      }

      const payload = {
        messages: updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        systemInstruction: fullSystemDirective,
        userName,
        companion: activeCompanionRef.current,
        emotion: activeEmotionForPrompt,
        gapInfo: visitGapRef.current,
        activeTasks: tasks.filter((t) => !t.completed).map((t) => t.title),
        memories: memories.map((m) => m.content),
        image: userImage
          ? {
              mimeType: userImage.mimeType,
              data: userImage.data,
            }
          : undefined,
      };

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const response = await fetch("/api/chat/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Fallback to unlimited local brain`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let accumulatedText = "";
      let groundingSources: { title: string; url: string }[] = [];
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith("data:")) {
            const dataStr = trimmed.slice(5).trim();
            if (!dataStr) continue;

            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
                groundingSources = parsed.sources;
              }
              if (parsed.text) {
                accumulatedText += parsed.text;
                setConversations((prev) =>
                  prev.map((c) => {
                    if (c.id === activeConversation.id) {
                      return {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMessageId
                            ? { ...m, content: accumulatedText, isStreaming: true }
                            : m
                        ),
                      };
                    }
                    return c;
                  })
                );
              }
            } catch (err) {
              console.warn("Failed to parse SSE line", trimmed, err);
            }
          }
        }
      }

      if (!accumulatedText.trim()) {
        const partnerId: CompanionIdentity =
          activeCompanionRef.current === "maya" ? "jarvis" : "maya";
        accumulatedText = generateFreeMayaReply({
          userMessage: messageContent,
          userName,
          gapInfo: visitGapRef.current,
          activeTasks: tasks.filter((t) => !t.completed).map((t) => t.title),
          memories: memories.map((m) => m.content),
          turnCount: updatedMessages.length,
          emotion: activeCompanionRef.current === "maya" ? activeEmotionRef.current : "neutral",
          companion: activeCompanionRef.current,
          partnerRecentActions: companionActivityRef.current
            .filter((e) => e.actor === partnerId)
            .map((e) => e.summary),
        });
      }

      const sourcesMarkdown =
        groundingSources.length > 0
          ? `\n\n**Sources:**\n${groundingSources
              .slice(0, 4)
              .map((s) => `- [${s.title}](${s.url})`)
              .join("\n")}`
          : "";
      const finalDisplayText = accumulatedText + sourcesMarkdown;

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === activeConversation.id) {
            return {
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantMessageId ? { ...m, content: finalDisplayText, isStreaming: false } : m
              ),
            };
          }
          return c;
        })
      );

      updateLastActiveTimestamp();

      logCompanionAction(
        activeCompanionRef.current,
        "chat",
        `${
          activeCompanionRef.current === "maya" ? "Maya" : "J.A.R.V.I.S."
        } ne jawab diya: "${accumulatedText.slice(0, 68)}${accumulatedText.length > 68 ? "..." : ""}"`,
        activeCompanionRef.current === "maya" ? activeEmotionRef.current : "neutral"
      );

      // Speak full crisp Voice Reply aloud (excluding citation footer) and auto-listen for reply
      if (voiceSettings.autoPlaySpeech && accumulatedText) {
        setSpeakingMessageId(assistantMessageId);
        speak(accumulatedText, () => {
          if (isContinuousVoice) {
            setTimeout(() => {
              handleStartListeningDirect();
            }, 450);
          }
        });
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        console.log("Chat aborted by user");
      } else {
        const partnerId: CompanionIdentity =
          activeCompanionRef.current === "maya" ? "jarvis" : "maya";
        // 100% Free Unlimited Client Brain Fallback (zero credit/network errors ever!)
        const offlineReply = generateFreeMayaReply({
          userMessage: messageContent,
          userName,
          gapInfo: visitGapRef.current,
          activeTasks: tasks.filter((t) => !t.completed).map((t) => t.title),
          memories: memories.map((m) => m.content),
          turnCount: updatedMessages.length,
          emotion: activeCompanionRef.current === "maya" ? activeEmotionRef.current : "neutral",
          companion: activeCompanionRef.current,
          partnerRecentActions: companionActivityRef.current
            .filter((e) => e.actor === partnerId)
            .map((e) => e.summary),
        });

        logCompanionAction(
          activeCompanionRef.current,
          "chat",
          `${
            activeCompanionRef.current === "maya" ? "Maya" : "J.A.R.V.I.S."
          } ne jawab diya: "${offlineReply.slice(0, 68)}${offlineReply.length > 68 ? "..." : ""}"`,
          activeCompanionRef.current === "maya" ? activeEmotionRef.current : "neutral"
        );

        setConversations((prev) =>
          prev.map((c) => {
            if (c.id === activeConversation.id) {
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId
                    ? {
                        ...m,
                        content: offlineReply,
                        isStreaming: false,
                      }
                    : m
                ),
              };
            }
            return c;
          })
        );

        if (voiceSettings.autoPlaySpeech) {
          setSpeakingMessageId(assistantMessageId);
          speak(offlineReply, () => {
            if (isContinuousVoice) {
              setTimeout(() => {
                handleStartListeningDirect();
              }, 600);
            }
          });
        }
      }
    } finally {
      setIsLoading(false);
      setActiveThinkingQuestion("");
      abortControllerRef.current = null;
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  };

  // Daily Briefing fetching
  const fetchDailyBriefing = async () => {
    setIsBriefingLoading(true);
    try {
      const response = await fetch("/api/daily-briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName,
          tone: currentPersona.name,
          memoryNotes: memories.map((m) => m.content).join("; "),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate briefing");
      }
      const data = await response.json();
      setBriefingData(data);
    } catch (err) {
      console.error(err);
      setBriefingData({
        greeting: `Good day, ${userName}! J.A.R.V.I.S. here.`,
        quote: "Clarity comes from engagement, not thought alone.",
        focusAreas: [
          "Define your primary needle-mover task",
          "Block uninterrupted time for deep focus",
          "Check in on your energy & wellness",
        ],
        mayaTip: "Tackle your hardest cognitive challenge before afternoon fatigue sets in.",
        recommendedAction: "Review your top 3 objectives for the week.",
      });
    } finally {
      setIsBriefingLoading(false);
    }
  };

  const handleOpenDailyBriefing = () => {
    setIsBriefingOpen(true);
    if (!briefingData) {
      fetchDailyBriefing();
    }
  };

  // Task & Memory operations
  const handleExtractTasks = (newTasks: string[]) => {
    const formatted: TaskItem[] = newTasks.map((title, i) => ({
      id: "task-" + (Date.now() + i),
      title,
      completed: false,
      createdAt: Date.now(),
    }));
    setTasks((prev) => [...formatted, ...prev]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddTask = (title: string) => {
    setTasks((prev) => [
      {
        id: "task-" + Date.now(),
        title,
        completed: false,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleClearCompletedTasks = () => {
    setTasks((prev) => prev.filter((t) => !t.completed));
  };

  const handleAskMayaAboutTask = (taskTitle: string) => {
    setIsTasksOpen(false);
    handleSendMessage(
      `J.A.R.V.I.S., I want to tackle this task: "${taskTitle}". Can you give me a 3-step action roadmap, potential roadblocks to watch for, and how to start right now?`
    );
  };

  const handleAddMemory = (content: string, category: MemoryItem["category"]) => {
    setMemories((prev) => [
      {
        id: "mem-" + Date.now(),
        content,
        category,
        timestamp: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveInsightToMemory = (text: string) => {
    handleAddMemory(text, "fact");
  };

  const hasUserMessages =
    (activeConversation?.messages?.filter((m) => m.role === "user").length || 0) > 0;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#02070d] text-slate-100 font-sans select-none relative">
      {/* Cyberpunk Neural Circuit Dual-Pane HUD Stage (Screenshot Architecture) */}
      <div className="flex-1 flex flex-col h-full w-full min-w-0 relative bg-[#02070d] overflow-hidden">
        <CyberNeuralHud
          state={getMayaState()}
          isListening={isListening}
          isSpeaking={isSpeaking}
          isInnocentNotice={isInnocentNotice}
          liveTranscript={liveVoiceTranscript}
          assistantReply={assistantReplySnippet}
          currentVoiceStyle={VOICE_STYLES[currentVoiceIndex].name}
          isHandsFreeLive={isHandsFreeLive}
          isProactiveMode={isProactiveMode}
          isWakeWordEnabled={isWakeWordEnabled}
          onQuickVoiceChange={handleQuickVoiceChange}
          onToggleVoice={() => {
            lastInteractionRef.current = Date.now();
            if (isSpeaking) {
              handleStopSpeaking();
            } else if (isListening) {
              stopListening();
            } else {
              handleStartListeningDirect();
            }
          }}
          onTerminate={() => {
            lastInteractionRef.current = Date.now();
            handleStopGeneration();
            handleStopSpeaking();
            if (isListening) {
              stopListening();
            }
          }}
          onOpenMemory={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("memory");
            setIsMemoryOpen(true);
          }}
          onOpenSkills={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("skillshub");
            setIsSkillsHubOpen(true);
          }}
          onOpenCharacter={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("character");
            setIsCharacterHubOpen(true);
          }}
          onOpenSettings={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("settings");
            setIsSettingsOpen(true);
          }}
          onToggleHandsFreeLive={() => {
            lastInteractionRef.current = Date.now();
            hasArmedMicRef.current = true;
            const next = !isHandsFreeLive;
            setIsHandsFreeLive(next);
            localStorage.setItem("maya_handsfree_live_v1", String(next));
            if (next) {
              speak("Hands-Free Live Talk aur Zero-Touch Interrupt ON hai! Mere bolte waqt bhi aap bina click kiye baat kar sakte hain.");
              setTimeout(() => handleStartListeningDirect({ allowWhileSpeaking: true }), 400);
            } else {
              stopListening();
              speak("Hands-Free Live Talk pause kar diya hai.");
            }
          }}
          onToggleProactiveMode={() => {
            lastInteractionRef.current = Date.now();
            const next = !isProactiveMode;
            handleToggleProactiveMode();
            if (next) {
              triggerProactiveThought(true);
            }
          }}
          onToggleWakeWord={() => {
            lastInteractionRef.current = Date.now();
            const next = !isWakeWordEnabled;
            handleToggleWakeWord();
            speak(
              next
                ? "Hey Jarvis wake-up model ON hai! Jab chahein Hey Jarvis bol kar mujhe bula lein."
                : "Hey Jarvis wake-up model OFF kar diya hai."
            );
          }}
          onOpenChatHistory={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("history");
            setIsSidebarOpen(true);
          }}
          onOpenMultiAgent={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("multiagent");
            setMultiAgentInitialTab("multiagent");
            setMultiAgentInitialQuery("");
            setIsMultiAgentOpen(true);
          }}
          onOpenWebSearch={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("multiagent");
            setMultiAgentInitialTab("search");
            setMultiAgentInitialQuery("");
            setIsMultiAgentOpen(true);
          }}
          onOpenEvolutionCore={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("evolution");
            setIsEvolutionCoreOpen(true);
          }}
          onOpenLiveVision={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("livevision");
            speak("Live Vision Camera on kar rahi hoon — ab main aapko live dekhungi aap kya kar rahe hain!");
            setIsLiveVisionOpen(true);
          }}
          onOpenVideoPost={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("videopost");
            setVideoPostInitialPlatform("");
            setIsVideoPostOpen(true);
          }}
          onOpenMriScanner={() => {
            lastInteractionRef.current = Date.now();
            setBodyScannerInitialMode("mri_machine");
            speak("MRI Machine Scanner visible aur open kar diya hai! Aap Axial, Sagittal, Slice ya Scan command bol sakte hain.");
            setIsBodyScannerOpen(true);
          }}
          onOpenXrayHud={() => {
            lastInteractionRef.current = Date.now();
            setBodyScannerInitialMode("auto");
            speak("X-Ray aur Body Wellness HUD open kar diya hai! Visible body area ya real X-Ray film/report scan karein.");
            setIsBodyScannerOpen(true);
          }}
          onOpenPriceScanner={() => {
            lastInteractionRef.current = Date.now();
            speak("Camera Price & Profit Scanner open kar diya hai! Kisi bhi cheez ko scan karein.");
            setIsPriceScannerOpen(true);
          }}
          onOpenWealthIntel={() => {
            lastInteractionRef.current = Date.now();
            setWealthIntelQuery("");
            setWealthIntelMode("auto");
            speak("High-Agent Wealth aur Market Price Intelligence open kar diya hai! Kisi bhi person ki wealth ya cheez ka market rate poochhein.");
            setIsWealthIntelOpen(true);
          }}
          onOpenFutureOracle={() => {
            lastInteractionRef.current = Date.now();
            setFutureInitialQuery("");
            speak("Kal aur Future Oracle open kar rahi hoon! Aap jo bhi poochhenge main live bataungi.");
            setIsFutureOpen(true);
          }}
          onOpenWhatsApp={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("whatsapp");
            setIsWhatsAppOpen(true);
          }}
          onOpenTasks={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("tasks");
            setIsTasksOpen(true);
          }}
          onOpenPwaInstall={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("pwa");
            setIsPWAInstallOpen(true);
          }}
          onViewModeChange={setHudViewMode}
          brainSyncState={brainSyncState}
          onTriggerBrainSync={() => runEvolutionCycle(false)}
          activeEmotion={activeEmotion}
          autoEmotionEnabled={autoEmotionEnabled}
          onSelectEmotion={handleSelectEmotion}
          onToggleAutoEmotion={handleToggleAutoEmotion}
          activeCompanion={activeCompanion}
          companionActivityCount={companionActivityLog.length}
          onSwitchCompanion={handleSwitchCompanion}
          onOpenCompanionWatch={() => {
            clearOpenOverlays("companionwatch");
            setIsCompanionWatchOpen(true);
          }}
          onOpenAppDrawer={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("appdrawer");
            setIsAppDrawerOpen(true);
          }}
          onOpenFileManager={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("builtin");
            setActiveBuiltInApp("filemanager");
          }}
          onOpenAndroidLauncher={() => {
            lastInteractionRef.current = Date.now();
            clearOpenOverlays("androidlauncher");
            setAndroidLauncherTab("launcher");
            setIsAndroidLauncherOpen(true);
          }}
        />
      </div>

      {/* BUILT-IN MINI APPS MODAL (Camera, Music, Weather, Calculator, Timer, YouTube, Facebook, TikTok, Instagram) */}
      <BuiltInAppsModal
        appId={activeBuiltInApp}
        onClose={() => setActiveBuiltInApp(null)}
        onAnnounceVoice={speak}
        onOpenLiveVision={() => {
          clearOpenOverlays("livevision");
          setIsLiveVisionOpen(true);
        }}
        onOpenVideoStudio={() => {
          clearOpenOverlays("videopost");
          setVideoPostInitialPlatform("Facebook Reels");
          setIsVideoPostOpen(true);
        }}
        onAddManagedTask={handleAddTask}
        voiceAction={builtInVoiceAction}
        activeCompanion={activeCompanion}
        onSendImageToMaya={(img) => {
          setAttachedImage(img);
          handleSendMessage("J.A.R.V.I.S., please examine this image I captured with my camera and explain what you see.");
        }}
        onAskMayaAboutWeather={(weatherPrompt) => {
          handleSendMessage(weatherPrompt);
        }}
      />

      {/* Daily Briefing Modal */}
      <DailyBriefingModal
        isOpen={isBriefingOpen}
        onClose={() => setIsBriefingOpen(false)}
        briefing={briefingData}
        isLoading={isBriefingLoading}
        onRefresh={fetchDailyBriefing}
        onAddTasks={handleExtractTasks}
      />

      {/* Task Manager Modal */}
      <TaskManagerModal
        isOpen={isTasksOpen}
        onClose={() => setIsTasksOpen(false)}
        tasks={tasks}
        onToggleTask={handleToggleTask}
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        onClearCompleted={handleClearCompletedTasks}
        onAskMayaAboutTask={handleAskMayaAboutTask}
      />

      {/* Memory Bank Modal */}
      <MemoryBankModal
        isOpen={isMemoryOpen}
        onClose={() => setIsMemoryOpen(false)}
        memories={memories}
        onAddMemory={handleAddMemory}
        onDeleteMemory={handleDeleteMemory}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        userName={userName}
        onUpdateUserName={handleUpdateUserName}
        voiceSettings={voiceSettings}
        onUpdateVoiceSettings={handleUpdateVoiceSettings}
        availableVoices={availableVoices}
        onTestVoice={() => {
          speak(`Hello ${userName}! I am J.A.R.V.I.S., speaking with a natural normal human voice. I am ready to listen, assist, and copy any voice you share with me.`);
        }}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
      />

      {/* WhatsApp Assistant Direct Person & Native App Sender */}
      <WhatsAppReplyModal
        isOpen={isWhatsAppOpen}
        onClose={() => {
          setIsWhatsAppOpen(false);
          setWhatsappPrefill(null);
        }}
        onAnnounceVoice={speak}
        initialPrefill={whatsappPrefill}
        activeCompanion={activeCompanion}
        autoStartListenNonce={whatsappAutoListenNonce}
        voiceAction={whatsappVoiceAction}
      />

      {/* Video Studio & Multi-Account Upload ("video upload kre any account") */}
      <VideoPostModal
        isOpen={isVideoPostOpen}
        onClose={() => {
          setIsVideoPostOpen(false);
          setVideoPostInitialPlatform("");
        }}
        onAnnounceVoice={speak}
        initialPlatform={videoPostInitialPlatform}
        autoAction={videoPostAutoAction}
      />

      {/* PWA Mobile App Installer ("Mene J.A.R.V.I.S. ko app me convert karna hai") */}
      <PWAInstallModal
        isOpen={isPWAInstallOpen}
        onClose={() => setIsPWAInstallOpen(false)}
        onAnnounceVoice={speak}
      />

      {/* Voice Studio Modal with Normal Human Voices + Live Voice Listening & Cloning */}
      <VoiceStudioModal
        isOpen={isVoiceStudioOpen}
        onClose={() => setIsVoiceStudioOpen(false)}
        voiceSettings={voiceSettings}
        onUpdateVoiceSettings={handleUpdateVoiceSettings}
        availableVoices={availableVoices}
        onSpeakSample={(text, custom) => speak(text, undefined, custom)}
        userName={userName}
        onPauseMainMic={stopListening}
        onRecordingStateChange={setIsVoiceCloneRecording}
      />

      {/* Maya Clean Skills & Tools Modal (SKILLS Node) */}
      <SkillsHubModal
        isOpen={isSkillsHubOpen}
        onClose={() => setIsSkillsHubOpen(false)}
        isTaskRemindersMuted={isTaskRemindersMuted}
        onToggleTaskRemindersMuted={handleToggleTaskRemindersMuted}
        onOpenVideoPost={() => {
          setVideoPostInitialPlatform("");
          setIsVideoPostOpen(true);
        }}
        onOpenLiveVision={() => setIsLiveVisionOpen(true)}
        onOpenPriceScanner={() => setIsPriceScannerOpen(true)}
        onOpenMriScanner={() => {
          setBodyScannerInitialMode("mri_machine");
          setIsBodyScannerOpen(true);
        }}
        onOpenXrayHud={() => {
          setBodyScannerInitialMode("auto");
          setIsBodyScannerOpen(true);
        }}
        onOpenWealthIntel={() => {
          setWealthIntelQuery("");
          setWealthIntelMode("auto");
          setIsWealthIntelOpen(true);
        }}
        onOpenFutureOracle={() => {
          setFutureInitialQuery("");
          setIsFutureOpen(true);
        }}
        onOpenWhatsApp={() => setIsWhatsAppOpen(true)}
        onOpenTasks={() => setIsTasksOpen(true)}
        onOpenBriefing={() => setIsBriefingOpen(true)}
        onOpenPwaInstall={() => setIsPWAInstallOpen(true)}
        onOpenMultiAgent={() => {
          setMultiAgentInitialTab("multiagent");
          setMultiAgentInitialQuery("");
          setIsMultiAgentOpen(true);
        }}
        onOpenWebSearch={() => {
          setMultiAgentInitialTab("search");
          setMultiAgentInitialQuery("");
          setIsMultiAgentOpen(true);
        }}
        onOpenChatHistory={() => setIsSidebarOpen(true)}
        onOpenEvolutionCore={() => setIsEvolutionCoreOpen(true)}
        onOpenAppDrawer={() => {
          clearOpenOverlays("appdrawer");
          setIsAppDrawerOpen(true);
        }}
        onOpenFileManager={() => {
          clearOpenOverlays("builtin");
          setActiveBuiltInApp("filemanager");
        }}
        onOpenAndroidLauncher={() => {
          clearOpenOverlays("androidlauncher");
          setAndroidLauncherTab("launcher");
          setIsAndroidLauncherOpen(true);
        }}
      />

      {/* Character & Presence Core Modal (CHARACTER Node) */}
      <CharacterHubModal
        isOpen={isCharacterHubOpen}
        onClose={() => setIsCharacterHubOpen(false)}
        currentPersona={currentPersona}
        onSelectPersona={handleSelectPersona}
        currentVoiceStyle={VOICE_STYLES[currentVoiceIndex].name}
        onOpenVoiceStudio={() => setIsVoiceStudioOpen(true)}
        onOpenVoiceCloneAudio={() => {
          clearOpenOverlays("voicestudio");
          setIsVoiceStudioOpen(true);
        }}
        onOpenLiveVision={() => setIsLiveVisionOpen(true)}
        isHandsFreeLive={isHandsFreeLive}
        onToggleHandsFreeLive={() => {
          const next = !isHandsFreeLive;
          setIsHandsFreeLive(next);
          localStorage.setItem("maya_handsfree_live_v1", String(next));
        }}
        isProactiveMode={isProactiveMode}
        onToggleProactiveMode={handleToggleProactiveMode}
        isWakeWordEnabled={isWakeWordEnabled}
        onToggleWakeWord={() => {
          const next = !isWakeWordEnabled;
          handleToggleWakeWord();
          speak(next ? "Hey Jarvis wake-up model ON hai!" : "Hey Jarvis wake-up model pause kar diya hai.");
        }}
        evolutionGeneration={evolutionCore.generation}
        onOpenEvolutionCore={() => setIsEvolutionCoreOpen(true)}
        activeEmotion={activeEmotion}
        autoEmotionEnabled={autoEmotionEnabled}
        onSelectEmotion={handleSelectEmotion}
        onToggleAutoEmotion={handleToggleAutoEmotion}
        activeCompanion={activeCompanion}
        companionActivityCount={companionActivityLog.length}
        onSwitchCompanion={handleSwitchCompanion}
        onOpenCompanionWatch={() => {
          clearOpenOverlays("companionwatch");
          setIsCompanionWatchOpen(true);
        }}
      />

      {/* Dual Companion & Mutual Watch Modal (J.A.R.V.I.S. <-> M.A.Y.A.) */}
      <CompanionWatchModal
        isOpen={isCompanionWatchOpen}
        onClose={() => setIsCompanionWatchOpen(false)}
        activeCompanion={activeCompanion}
        activityLog={companionActivityLog}
        onSwitchCompanion={handleSwitchCompanion}
        onSpeakWatchReport={handleSpeakWatchReport}
        onClearActivityLog={() => setCompanionActivityLog([])}
      />

      {/* Self-Evolving AI Architecture Core Modal */}
      <SelfEvolvingCoreModal
        isOpen={isEvolutionCoreOpen}
        onClose={() => setIsEvolutionCoreOpen(false)}
        evolutionCore={evolutionCore}
        isEvolving={isEvolvingArchitecture}
        onRunEvolutionCycle={() => runEvolutionCycle(false)}
        onToggleAutoEvolve={() =>
          setEvolutionCore((prev) => ({ ...prev, autoEvolveEnabled: !prev.autoEvolveEnabled }))
        }
        onAdjustTrait={(trait: keyof EvolutionTraits, delta: number) =>
          setEvolutionCore((prev) => ({
            ...prev,
            traits: {
              ...prev.traits,
              [trait]: clampTrait(prev.traits[trait] + delta),
            },
          }))
        }
        onAddDirective={(rule) =>
          setEvolutionCore((prev) => ({
            ...prev,
            learnedDirectives: [rule, ...prev.learnedDirectives].slice(0, 10),
          }))
        }
        onRemoveDirective={(index) =>
          setEvolutionCore((prev) => ({
            ...prev,
            learnedDirectives: prev.learnedDirectives.filter((_, i) => i !== index),
          }))
        }
        onResetCore={() => setEvolutionCore(DEFAULT_EVOLUTION_CORE)}
        onSpeakSummary={(txt) => speak(txt)}
      />

      {/* Chat History & Live Conversation Console */}
      <ChatHistoryModal
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        conversations={conversations}
        activeConversation={activeConversation}
        userName={userName}
        isListening={isListening}
        speakingMessageId={speakingMessageId}
        onSelectConversation={(id) => setActiveConversationId(id)}
        onNewConversation={() => handleNewConversation()}
        onDeleteConversation={handleDeleteConversation}
        onSendMessage={(text) => handleSendMessage(text)}
        onToggleVoice={handleToggleMic}
        onSpeakMessage={handleSpeakMessage}
        onStopSpeaking={handleStopSpeaking}
        onSaveToMemory={handleSaveInsightToMemory}
        onExtractTasks={handleExtractTasks}
      />

      {/* Multi-Agent Orchestrator, Task Automation & Live Web Search Hub */}
      <MultiAgentHubModal
        isOpen={isMultiAgentOpen}
        onClose={() => {
          setIsMultiAgentOpen(false);
          setMultiAgentInitialQuery("");
        }}
        initialTab={multiAgentInitialTab}
        initialQuery={multiAgentInitialQuery}
        userName={userName}
        activeTasks={tasks.filter((t) => !t.completed).map((t) => t.title)}
        memories={memories.map((m) => m.content)}
        onAddTask={handleAddTask}
        onAddMemory={handleAddMemory}
        onSpeakReply={(txt) => speak(txt)}
      />

      {/* Maya Live Vision Camera Observer ("Maya mujhe live dekhe ke mai kya kar raha ho") */}
      <LiveVisionObserverModal
        isOpen={isLiveVisionOpen}
        onClose={() => {
          setIsLiveVisionOpen(false);
          setLiveVisionVoiceAction(null);
        }}
        userName={userName}
        onAnnounceVoice={speak}
        voiceAction={liveVisionVoiceAction}
      />

      {/* Camera Price & Wealth Live Scanner */}
      <PriceWealthScannerModal
        isOpen={isPriceScannerOpen}
        onClose={() => {
          setIsPriceScannerOpen(false);
          setCameraZoom(1.0);
        }}
        userName={userName}
        onAnnounceVoice={speak}
        zoomLevel={cameraZoom}
        onZoomChange={setCameraZoom}
        onPauseMainMic={stopListening}
        voiceAction={priceScannerVoiceAction}
        onOpenFutureOracle={(topic) => {
          setIsPriceScannerOpen(false);
          setCameraZoom(1.0);
          setFutureInitialQuery(topic || "");
          setIsFutureOpen(true);
        }}
        onSwitchToBodyScanner={() => {
          setIsPriceScannerOpen(false);
          setCameraZoom(1.0);
          setIsBodyScannerOpen(true);
        }}
      />

      {/* High-Agent Person Wealth & Complete Market Price Center */}
      <WealthMarketIntelModal
        isOpen={isWealthIntelOpen}
        onClose={() => {
          setIsWealthIntelOpen(false);
          setWealthIntelQuery("");
        }}
        onAnnounceVoice={speak}
        onOpenCameraScanner={() => setIsPriceScannerOpen(true)}
        initialQuery={wealthIntelQuery}
        initialMode={wealthIntelMode}
      />

      {/* Body Wellness, X-Ray & MRI Machine HUD Scanner */}
      <BodyWellnessScannerModal
        isOpen={isBodyScannerOpen}
        onClose={() => {
          setIsBodyScannerOpen(false);
          setBodyScannerInitialMode("auto");
          setScannerVoiceAction(null);
        }}
        userName={userName}
        onAnnounceVoice={speak}
        initialScannerMode={bodyScannerInitialMode}
        voiceCommandAction={scannerVoiceAction}
        onSwitchToPriceScanner={() => {
          setIsBodyScannerOpen(false);
          setBodyScannerInitialMode("auto");
          setScannerVoiceAction(null);
          setIsPriceScannerOpen(true);
        }}
      />

      {/* Multi-Horizon Future Prediction Engine */}
      <FutureForecastModal
        isOpen={isFutureOpen}
        onClose={() => {
          setIsFutureOpen(false);
          setFutureInitialQuery("");
        }}
        userName={userName}
        tasks={tasks}
        memories={memories}
        onAnnounceVoice={speak}
        onAddTask={handleAddTask}
        onAddMemory={handleAddMemory}
        initialQuery={futureInitialQuery}
      />

      {/* All Connected Apps Drawer (YouTube, Facebook, WhatsApp, Instagram, VN, File Manager & All Apps) */}
      <AppDrawerModal
        isOpen={isAppDrawerOpen}
        onClose={() => setIsAppDrawerOpen(false)}
        onLaunchApp={(appId) => handleLaunchApp(appId)}
        onLaunchExternalApp={(target) => {
          clearOpenOverlays("portal");
          setExternalAppTarget(target);
        }}
        onOpenAndroidLauncher={() => {
          clearOpenOverlays("androidlauncher");
          setAndroidLauncherTab("launcher");
          setIsAndroidLauncherOpen(true);
        }}
        onAnnounceVoice={speak}
      />

      {/* Direct App & Website Portal */}
      <UniversalAppPortalModal
        target={externalAppTarget}
        onClose={() => setExternalAppTarget(null)}
        onAnnounceVoice={speak}
        onOpenVideoUploader={(platformName) => {
          setExternalAppTarget(null);
          setVideoPostInitialPlatform(platformName || "");
          setIsVideoPostOpen(true);
        }}
      />

      {/* Native Android Intents & Multi-App Workflow Hub */}
      <AndroidLauncherModal
        isOpen={isAndroidLauncherOpen}
        onClose={() => setIsAndroidLauncherOpen(false)}
        initialTab={androidLauncherTab}
        userName={userName}
        selectedAppIds={selectedAndroidApps}
        onUpdateSelectedAppIds={(ids) => {
          setSelectedAndroidApps(ids);
          saveSelectedAppIds(ids);
        }}
        availabilityMap={androidAvailabilityMap}
        onUpdateAvailabilityMap={(map) => {
          setAndroidAvailabilityMap(map);
          saveAvailabilityMap(map);
        }}
        workflows={androidWorkflows}
        onUpdateWorkflows={(wfs) => {
          setAndroidWorkflows(wfs);
          saveWorkflows(wfs);
        }}
        onAnnounceVoice={speak}
        onToggleVoiceMic={handleToggleMic}
        isListening={isListening}
        onRunAiFunctionCommand={handleRunAndroidAiFunction}
        lastErrorBanner={androidErrorBanner}
        onClearErrorBanner={() => setAndroidErrorBanner(null)}
        pendingAutoWorkflowId={pendingAutoWorkflowId}
        onConsumePendingWorkflow={() => setPendingAutoWorkflowId(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
