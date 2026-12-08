import React, { useState, useEffect } from "react";
import {
  BookOpen,
  Settings,
  Mic,
  MicOff,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Radio,
  MessageSquare,
  Video,
  Activity,
  Camera,
  Gem,
  Compass,
  Smartphone,
  CheckSquare,
  MessageCircle,
  Sparkles,
  Bot,
  Search,
  History,
  AudioLines,
  BrainCircuit,
  Smile,
  Droplets,
  Heart,
  CloudRain,
  Flame,
  Sun,
  Download,
  LayoutGrid,
  FolderOpen,
} from "lucide-react";
import { MayaState } from "./MayaAvatar";
import { HologramFigure } from "./HologramFigure";
import { GptVoiceOrb } from "./GptVoiceOrb";
import { CompanionIdentity, JarvisEmotion } from "../types";
import { JARVIS_EMOTION_CONFIGS, JARVIS_EMOTION_LIST } from "../utils/jarvisEmotions";
import {
  BrainSyncState,
  getBrainSyncPresentation,
} from "../utils/brainSyncState";

interface CyberNeuralHudProps {
  state: MayaState;
  isListening: boolean;
  isSpeaking: boolean;
  isInnocentNotice?: boolean;
  liveTranscript?: string;
  assistantReply?: string;
  currentVoiceStyle?: string;
  isHandsFreeLive: boolean;
  isProactiveMode: boolean;
  isWakeWordEnabled: boolean;
  onToggleVoice: () => void;
  onTerminate: () => void;
  onOpenMemory: () => void;
  onOpenSkills: () => void;
  onOpenCharacter: () => void;
  onOpenSettings: () => void;
  onQuickVoiceChange: () => void;
  onToggleHandsFreeLive: () => void;
  onToggleProactiveMode: () => void;
  onToggleWakeWord: () => void;
  onOpenChatHistory: () => void;
  onOpenMultiAgent: () => void;
  onOpenWebSearch: () => void;
  onOpenEvolutionCore: () => void;
  onOpenLiveVision: () => void;
  onOpenVideoPost: () => void;
  onOpenMriScanner: () => void;
  onOpenXrayHud: () => void;
  onOpenPriceScanner: () => void;
  onOpenWealthIntel: () => void;
  onOpenFutureOracle: () => void;
  onOpenWhatsApp: () => void;
  onOpenTasks: () => void;
  onOpenPwaInstall: () => void;
  onViewModeChange?: (mode: "new" | "classic") => void;
  brainSyncState?: BrainSyncState;
  onTriggerBrainSync?: () => void;
  activeEmotion?: JarvisEmotion;
  autoEmotionEnabled?: boolean;
  onSelectEmotion?: (emotion: JarvisEmotion) => void;
  onToggleAutoEmotion?: () => void;
  activeCompanion?: CompanionIdentity;
  companionActivityCount?: number;
  onSwitchCompanion?: (target: CompanionIdentity) => void;
  onOpenCompanionWatch?: () => void;
  onOpenAppDrawer?: () => void;
  onOpenFileManager?: () => void;
  onOpenAndroidLauncher?: () => void;
}

export const CyberNeuralHud: React.FC<CyberNeuralHudProps> = ({
  state,
  isListening,
  isSpeaking,
  isInnocentNotice = false,
  liveTranscript = "",
  assistantReply = "",
  currentVoiceStyle = "Normal Human (Charon)",
  isHandsFreeLive,
  isProactiveMode,
  isWakeWordEnabled,
  onToggleVoice,
  onTerminate,
  onOpenMemory,
  onOpenSkills,
  onOpenCharacter,
  onOpenSettings,
  onQuickVoiceChange,
  onToggleHandsFreeLive,
  onToggleProactiveMode,
  onToggleWakeWord,
  onOpenChatHistory,
  onOpenMultiAgent,
  onOpenWebSearch,
  onOpenEvolutionCore,
  onOpenLiveVision,
  onOpenVideoPost,
  onOpenMriScanner,
  onOpenXrayHud,
  onOpenPriceScanner,
  onOpenWealthIntel,
  onOpenFutureOracle,
  onOpenWhatsApp,
  onOpenTasks,
  onOpenPwaInstall,
  onViewModeChange,
  brainSyncState,
  onTriggerBrainSync,
  activeEmotion = "neutral",
  autoEmotionEnabled = true,
  onSelectEmotion,
  onToggleAutoEmotion,
  activeCompanion = "jarvis",
  companionActivityCount = 0,
  onSwitchCompanion,
  onOpenCompanionWatch,
  onOpenAppDrawer,
  onOpenFileManager,
  onOpenAndroidLauncher,
}) => {
  const [viewMode, setViewMode] = useState<"new" | "classic">(() => {
    try {
      const saved = localStorage.getItem("maya_hud_view_mode_v1");
      return saved === "classic" ? "classic" : "new";
    } catch {
      return "new";
    }
  });

  const [isQuickDockOpen, setIsQuickDockOpen] = useState(false);
  const [isPostSyncFlashActive, setIsPostSyncFlashActive] = useState(false);

  useEffect(() => {
    if (brainSyncState?.phase === "synced" && brainSyncState.lastSyncedAt) {
      setIsPostSyncFlashActive(true);
      const timer = window.setTimeout(() => {
        setIsPostSyncFlashActive(false);
      }, 2400);
      return () => window.clearTimeout(timer);
    }
    if (brainSyncState?.phase === "syncing") {
      setIsPostSyncFlashActive(false);
    }
  }, [brainSyncState?.phase, brainSyncState?.lastSyncedAt]);

  const effectiveBrainSync: BrainSyncState = brainSyncState ?? {
    phase: "idle",
    generation: 1,
    memoryCount: 0,
    memoryDigest: "0",
    lastSyncedAt: null,
    lastSummary: "",
    syncCount: 0,
  };
  const syncPresentation = getBrainSyncPresentation(
    effectiveBrainSync,
    isPostSyncFlashActive
  );

  const handleSetViewMode = (mode: "new" | "classic") => {
    setViewMode(mode);
    onViewModeChange?.(mode);
    try {
      localStorage.setItem("maya_hud_view_mode_v1", mode);
    } catch {
      // ignore storage failure
    }
  };

  const isMayaActive = activeCompanion === "maya";
  const effectiveHudEmotion: JarvisEmotion = isMayaActive ? activeEmotion : "neutral";
  const showHudInnocentNotice = isMayaActive && isInnocentNotice;
  const emotionConfig = JARVIS_EMOTION_CONFIGS[effectiveHudEmotion] || JARVIS_EMOTION_CONFIGS.neutral;
  const companionLower = isMayaActive ? "maya" : "jarvis";
  const emotionSuffix = emotionConfig.hudStatus.replace(/^jarvis\b/i, companionLower);

  const statusText =
    state === "thinking"
      ? `${companionLower} is thinking`
      : isSpeaking
      ? effectiveHudEmotion !== "neutral"
        ? `${emotionSuffix} · speaking`
        : `${companionLower} is speaking`
      : isListening
      ? `${companionLower} is listening`
      : effectiveHudEmotion !== "neutral"
      ? emotionSuffix
      : showHudInnocentNotice
      ? `${companionLower} is caring`
      : `${companionLower} is online`;

  const statusDotClass =
    state === "thinking"
      ? "bg-amber-400 shadow-[0_0_8px_#fbbf24]"
      : effectiveHudEmotion !== "neutral"
      ? emotionConfig.dotClass
      : showHudInnocentNotice
      ? "bg-rose-400 shadow-[0_0_8px_#fb7185]"
      : isMayaActive
      ? "bg-fuchsia-400 shadow-[0_0_8px_#e879f9]"
      : "bg-cyan-400 shadow-[0_0_8px_#22d3ee]";

  const getEmotionIcon = (id: JarvisEmotion) => {
    switch (id) {
      case "muskrahat":
        return Smile;
      case "ansoo":
        return Droplets;
      case "dil":
        return Heart;
      case "khushi":
        return Sun;
      case "gham":
        return CloudRain;
      case "romantic":
        return Flame;
      default:
        return Sparkles;
    }
  };

  const quickTools = [
    ...(onOpenAppDrawer ? [{ id: "all-apps", label: "All Apps", icon: LayoutGrid, active: false, onClick: onOpenAppDrawer }] : []),
    ...(onOpenFileManager ? [{ id: "file-manager", label: "File Manager", icon: FolderOpen, active: false, onClick: onOpenFileManager }] : []),
    ...(onOpenAndroidLauncher ? [{ id: "android-bridge", label: "Android Apps", icon: Smartphone, active: false, onClick: onOpenAndroidLauncher }] : []),
    { id: "chat-history", label: "Chat History", icon: History, active: false, onClick: onOpenChatHistory },
    { id: "multi-agent", label: "Multi-Agent", icon: Bot, active: false, onClick: onOpenMultiAgent },
    { id: "web-search", label: "Web Search", icon: Search, active: false, onClick: onOpenWebSearch },
    { id: "evolution-core", label: "Self-Evolving AI", icon: BrainCircuit, active: false, onClick: onOpenEvolutionCore },
    { id: "wake-word", label: isWakeWordEnabled ? "Hey Jarvis ON" : "Hey Jarvis OFF", icon: AudioLines, active: isWakeWordEnabled, onClick: onToggleWakeWord },
    { id: "live-eye", label: "Live Eye", icon: Eye, active: false, onClick: onOpenLiveVision },
    { id: "live-talk", label: isHandsFreeLive ? "Live Talk ON" : "Live Talk", icon: Radio, active: isHandsFreeLive, onClick: onToggleHandsFreeLive },
    { id: "auto-talk", label: isProactiveMode ? "Auto-Talk ON" : "Auto-Talk", icon: MessageSquare, active: isProactiveMode, onClick: onToggleProactiveMode },
    { id: "video-post", label: "Video Edit & Post", icon: Video, active: false, onClick: onOpenVideoPost },
    { id: "whatsapp", label: "WhatsApp", icon: MessageCircle, active: false, onClick: onOpenWhatsApp },
    { id: "mri-scan", label: "MRI Scanner", icon: Activity, active: false, onClick: onOpenMriScanner },
    { id: "xray-hud", label: "X-Ray HUD", icon: Activity, active: false, onClick: onOpenXrayHud },
    { id: "price-scan", label: "Price Scan", icon: Camera, active: false, onClick: onOpenPriceScanner },
    { id: "wealth", label: "Wealth Hub", icon: Gem, active: false, onClick: onOpenWealthIntel },
    { id: "future", label: "Future Predict", icon: Compass, active: false, onClick: onOpenFutureOracle },
    { id: "tasks", label: "Tasks", icon: CheckSquare, active: false, onClick: onOpenTasks },
    { id: "install", label: "Install App", icon: Smartphone, active: false, onClick: onOpenPwaInstall },
  ];

  return (
    <div className="relative w-full h-full bg-[#02060b] text-slate-100 overflow-hidden flex items-center justify-center p-3 sm:p-6 md:p-10 select-none">
      {/* Clean Smooth Ambient Volumetric Backdrop (Exact Dark Tone from Reference Picture) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 68% 50%, rgba(6, 140, 175, 0.14) 0%, rgba(2, 11, 20, 0.86) 52%, #02060b 100%)",
        }}
      />

      {/* Expandable Quick-Tools Drawer (Only shown when circular « button is clicked) */}
      {isQuickDockOpen && (
        <div className="absolute top-3 left-3 right-14 sm:top-5 sm:left-6 sm:right-20 z-40 rounded-xl bg-[#04101b]/95 border border-cyan-400/40 shadow-[0_0_28px_rgba(6,182,212,0.28)] backdrop-blur-xl p-2.5 sm:p-3 animate-fade-in">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {quickTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  onClick={() => {
                    tool.onClick();
                    setIsQuickDockOpen(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide flex items-center gap-1.5 border transition-all cursor-pointer active:scale-95 ${
                    tool.active
                      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/55"
                      : "bg-slate-900/90 hover:bg-cyan-500/15 text-slate-200 border-cyan-500/20 hover:border-cyan-400/55"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Dual-Pane HUD Layout matching Reference Screenshot */}
      <div className="relative z-10 w-full max-w-[1160px] h-full max-h-[640px] flex items-center justify-between gap-0">
        {/* LEFT RAIL: 4 Clean Chamfered Module Cards */}
        <div className="relative z-20 flex flex-col justify-center gap-4 sm:gap-5 md:gap-6 w-[128px] sm:w-[205px] md:w-[240px] shrink-0">
          {/* 1. MEMORY (Cyan) */}
          <button
            onClick={onOpenMemory}
            className="group relative flex items-center cursor-pointer active:scale-[0.98] transition-transform focus:outline-none"
            title="Memory"
          >
            <div className="relative w-full cyber-chamfer-node p-px bg-gradient-to-r from-cyan-400/90 via-cyan-500/50 to-cyan-400/15 shadow-[0_0_14px_rgba(34,211,238,0.18)] group-hover:shadow-[0_0_22px_rgba(34,211,238,0.45)] transition-shadow">
              <div className="cyber-chamfer-node bg-gradient-to-r from-[#061824] via-[#04111b] to-[#030b12] group-hover:from-[#082233] px-2 sm:px-3.5 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3 transition-colors">
                <div className="w-6 h-6 sm:w-8 sm:h-8 cyber-chamfer-badge bg-cyan-500/10 border border-cyan-400/65 flex items-center justify-center shrink-0 text-cyan-300">
                  <span className="font-mono text-[10px] sm:text-[11px] font-bold tracking-tighter">
                    {"{ }"}
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs md:text-[13px] font-bold tracking-[0.14em] text-slate-100 group-hover:text-cyan-200 uppercase truncate">
                  MEMORY
                </span>
              </div>
            </div>
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee] -ml-1 z-30 shrink-0" />
          </button>

          {/* 2. SKILLS (Emerald) */}
          <button
            onClick={onOpenSkills}
            className="group relative flex items-center cursor-pointer active:scale-[0.98] transition-transform focus:outline-none"
            title="Skills & Tools"
          >
            <div className="relative w-full cyber-chamfer-node p-px bg-gradient-to-r from-emerald-400/90 via-emerald-500/50 to-emerald-400/15 shadow-[0_0_14px_rgba(16,185,129,0.18)] group-hover:shadow-[0_0_22px_rgba(16,185,129,0.45)] transition-shadow">
              <div className="cyber-chamfer-node bg-gradient-to-r from-[#051a18] via-[#041211] to-[#030b0d] group-hover:from-[#072622] px-2 sm:px-3.5 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3 transition-colors">
                <div className="w-6 h-6 sm:w-8 sm:h-8 cyber-chamfer-badge bg-emerald-500/10 border border-emerald-400/65 flex items-center justify-center shrink-0 text-emerald-300">
                  <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span className="text-[10px] sm:text-xs md:text-[13px] font-bold tracking-[0.14em] text-slate-100 group-hover:text-emerald-200 uppercase truncate">
                  SKILLS
                </span>
              </div>
            </div>
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#10b981] -ml-1 z-30 shrink-0" />
          </button>

          {/* 3. CHARACTER (Crimson) */}
          <button
            onClick={onOpenCharacter}
            className="group relative flex items-center cursor-pointer active:scale-[0.98] transition-transform focus:outline-none"
            title="Character & Voice"
          >
            <div className="relative w-full cyber-chamfer-node p-px bg-gradient-to-r from-red-500/90 via-red-500/50 to-red-500/15 shadow-[0_0_14px_rgba(239,68,68,0.18)] group-hover:shadow-[0_0_22px_rgba(239,68,68,0.45)] transition-shadow">
              <div className="cyber-chamfer-node bg-gradient-to-r from-[#1a080c] via-[#120609] to-[#0b0508] group-hover:from-[#260b11] px-2 sm:px-3.5 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3 transition-colors">
                <div className="w-6 h-6 sm:w-8 sm:h-8 cyber-chamfer-badge bg-red-500/10 border border-red-400/65 flex items-center justify-center shrink-0 text-red-300">
                  <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span className="text-[10px] sm:text-xs md:text-[13px] font-bold tracking-[0.12em] text-slate-100 group-hover:text-red-200 uppercase truncate">
                  CHARACTER
                </span>
              </div>
            </div>
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-red-400 shadow-[0_0_8px_#ef4444] -ml-1 z-30 shrink-0" />
          </button>

          {/* 4. SETTING (Steel Ice-Blue) */}
          <button
            onClick={onOpenSettings}
            className="group relative flex items-center cursor-pointer active:scale-[0.98] transition-transform focus:outline-none"
            title="Settings"
          >
            <div className="relative w-full cyber-chamfer-node p-px bg-gradient-to-r from-sky-300/85 via-sky-400/45 to-sky-300/15 shadow-[0_0_14px_rgba(56,189,248,0.16)] group-hover:shadow-[0_0_22px_rgba(56,189,248,0.42)] transition-shadow">
              <div className="cyber-chamfer-node bg-gradient-to-r from-[#071521] via-[#05101a] to-[#030a11] group-hover:from-[#0a1e30] px-2 sm:px-3.5 py-2 sm:py-2.5 flex items-center gap-2 sm:gap-3 transition-colors">
                <div className="w-6 h-6 sm:w-8 sm:h-8 cyber-chamfer-badge bg-sky-500/10 border border-sky-300/65 flex items-center justify-center shrink-0 text-sky-200">
                  <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <span className="text-[10px] sm:text-xs md:text-[13px] font-bold tracking-[0.14em] text-slate-100 group-hover:text-sky-200 uppercase truncate">
                  SETTING
                </span>
              </div>
            </div>
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-sky-200 shadow-[0_0_8px_#bae6fd] -ml-1 z-30 shrink-0" />
          </button>
        </div>

        {/* CLEAN PCB CIRCUIT TRACE CONNECTOR BUS (Crisp Lines, Zero Noise) */}
        <div className="relative w-8 sm:w-20 md:w-32 h-[290px] sm:h-[340px] shrink-0 pointer-events-none -mx-1">
          <svg
            viewBox="0 0 140 340"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
            fill="none"
          >
            {/* Trace 1: MEMORY (Cyan + Live Server Evolution Sync Pulse) */}
            <path
              d="M 0 56 L 44 56 L 96 136 L 140 136"
              stroke="rgba(34, 211, 238, 0.72)"
              strokeWidth="1.6"
            />
            {syncPresentation.isAnimating && (
              <path
                d="M 0 56 L 44 56 L 96 136 L 140 136"
                stroke={syncPresentation.ringColor}
                strokeWidth="2.8"
                strokeDasharray="18 22"
                strokeLinecap="round"
                className="animate-wire-surge-fast"
              />
            )}
            <circle cx="140" cy="136" r="2.2" fill={syncPresentation.isAnimating ? syncPresentation.ringColor : "#67e8f9"} />

            {/* Trace 2: SKILLS (Emerald) */}
            <path
              d="M 0 132 L 54 132 L 82 158 L 140 158"
              stroke="rgba(16, 185, 129, 0.75)"
              strokeWidth="1.6"
            />
            <circle cx="140" cy="158" r="2.2" fill="#34d399" />

            {/* Trace 3: CHARACTER (Crimson) */}
            <path
              d="M 0 208 L 54 208 L 82 184 L 140 184"
              stroke="rgba(239, 68, 68, 0.75)"
              strokeWidth="1.6"
            />
            <circle cx="140" cy="184" r="2.2" fill="#f87171" />

            {/* Trace 4: SETTING (Ice Blue) */}
            <path
              d="M 0 284 L 44 284 L 96 206 L 140 206"
              stroke="rgba(186, 230, 253, 0.72)"
              strokeWidth="1.6"
            />
            <circle cx="140" cy="206" r="2.2" fill="#bae6fd" />
          </svg>
        </div>

        {/* RIGHT STAGE: Open Free-Floating Maya Presence (No Box Around Maya) */}
        <div className="relative flex-1 h-[84vh] max-h-[620px] min-h-[360px] min-w-0 flex flex-col justify-between py-2 sm:py-4 pl-2 sm:pl-4">
          {/* Subtle Open Ambient Aura Behind Maya (Unboxed) */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(6, 120, 165, 0.22) 0%, rgba(3, 24, 42, 0.08) 44%, transparent 72%)",
            }}
          />

          {/* Animated Top Rail Sweep when Memory Syncs with Server Evolution */}
          {syncPresentation.isAnimating && (
            <div
              className="pointer-events-none absolute top-0 left-0 h-[2px] w-1/2 animate-brain-sync-sweep"
              style={{
                background: `linear-gradient(90deg, transparent, ${syncPresentation.ringColor}, transparent)`,
              }}
            />
          )}

          {/* TOP HEADER BAR: [ BrainSyncState ] <--- ---> [ new | classic ] [ ⚙ ] [ « ] */}
          <div className="relative z-30 flex items-center justify-between gap-2">
            <button
              onClick={onTriggerBrainSync ?? onOpenEvolutionCore}
              aria-live="polite"
              title={
                effectiveBrainSync.lastSummary
                  ? `${syncPresentation.label} — ${effectiveBrainSync.lastSummary}`
                  : "Sync J.A.R.V.I.S. internal memory with server evolution core"
              }
              className={`relative overflow-hidden px-2.5 sm:px-3 py-1 rounded-md border text-[10px] sm:text-xs font-mono tracking-wide flex items-center gap-2 transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 ${syncPresentation.toneClass}`}
            >
              <svg
                viewBox="0 0 24 24"
                className={`w-3.5 h-3.5 shrink-0 ${
                  effectiveBrainSync.phase === "syncing"
                    ? "animate-mech-gear-cw"
                    : isPostSyncFlashActive
                    ? "animate-synapse-ping"
                    : ""
                }`}
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke={syncPresentation.ringColor}
                  strokeWidth="1.6"
                  strokeDasharray="10 4 4 4"
                />
                <path
                  d="M7 12h10"
                  stroke={syncPresentation.ringColor}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeDasharray={syncPresentation.isAnimating ? "4 3" : undefined}
                  className={syncPresentation.isAnimating ? "animate-wire-surge-fast" : ""}
                />
                <circle cx="7" cy="12" r="2" fill={syncPresentation.ringColor} />
                <circle cx="17" cy="12" r="2" fill="#e0f2fe" />
              </svg>
              <span className="font-semibold">{syncPresentation.label}</span>
              <span className="hidden sm:inline opacity-65" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline tabular-nums opacity-85">
                {syncPresentation.metrics}
              </span>
            </button>

            <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 flex-wrap">
              {/* Dual Feature Switcher: J.A.R.V.I.S. (Male) vs M.A.Y.A. (Female) + Mutual Watch */}
              {onSwitchCompanion && (
                <div className="inline-flex items-center rounded-md border border-cyan-400/35 bg-[#03101c]/90 p-0.5">
                  <button
                    type="button"
                    onClick={() => onSwitchCompanion("jarvis")}
                    aria-pressed={activeCompanion === "jarvis"}
                    title="Send J.A.R.V.I.S. (Male Role)"
                    className={`px-2 py-1 rounded text-[10px] sm:text-xs font-mono tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                      activeCompanion === "jarvis"
                        ? "bg-cyan-500/25 text-cyan-100"
                        : "text-slate-400 hover:text-cyan-200"
                    }`}
                  >
                    <span>Jarvis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchCompanion("maya")}
                    aria-pressed={activeCompanion === "maya"}
                    title="Maya ko Bhejo (Female Voice Role)"
                    className={`px-2 py-1 rounded text-[10px] sm:text-xs font-mono tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                      activeCompanion === "maya"
                        ? "bg-fuchsia-500/25 text-fuchsia-100"
                        : "text-slate-400 hover:text-fuchsia-200"
                    }`}
                  >
                    <span>Maya</span>
                  </button>
                  {onOpenCompanionWatch && (
                    <button
                      type="button"
                      onClick={onOpenCompanionWatch}
                      title="Dono ek dosre ki harkato par nazar rakhe (Mutual Watch Log)"
                      className="px-1.5 py-1 rounded text-[10px] font-mono text-slate-300 hover:text-white hover:bg-white/10 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3 h-3 text-emerald-300" />
                      {companionActivityCount > 0 && (
                        <span className="tabular-nums text-[9px] text-emerald-300">
                          {companionActivityCount}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              )}

              <div className="inline-flex items-center rounded-md border border-cyan-400/35 bg-[#03101c]/90 p-0.5">
                <button
                  onClick={() => handleSetViewMode("new")}
                  className={`px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-xs font-mono tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === "new"
                      ? "bg-cyan-500/20 text-cyan-100"
                      : "text-slate-400 hover:text-cyan-200"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      viewMode === "new"
                        ? "bg-cyan-300 shadow-[0_0_6px_#22d3ee]"
                        : "bg-slate-600"
                    }`}
                  />
                  <span>new</span>
                </button>

                <button
                  onClick={() => handleSetViewMode("classic")}
                  className={`px-2 sm:px-2.5 py-1 rounded text-[10px] sm:text-xs font-mono tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                    viewMode === "classic"
                      ? "bg-cyan-500/20 text-cyan-100"
                      : "text-slate-400 hover:text-cyan-200"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      viewMode === "classic"
                        ? "bg-cyan-300 shadow-[0_0_6px_#22d3ee]"
                        : "bg-slate-600"
                    }`}
                  />
                  <span>classic</span>
                </button>
              </div>

              {onOpenAppDrawer && (
                <button
                  onClick={onOpenAppDrawer}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-md border border-cyan-400/35 bg-[#03101c]/90 hover:bg-cyan-500/15 hover:border-cyan-300/70 text-cyan-200 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  title="All Connected Apps (YouTube, Facebook, WhatsApp, Instagram, VN, File Manager)"
                >
                  <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              )}

              <button
                onClick={onOpenPwaInstall}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md border border-emerald-400/35 bg-[#03101c]/90 hover:bg-emerald-500/15 hover:border-emerald-300/70 text-emerald-300 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                title="Download or Install App"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                onClick={onOpenSettings}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-md border border-cyan-400/30 bg-[#03101c]/90 hover:bg-cyan-500/15 hover:border-cyan-300/65 text-cyan-300 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                title="Settings"
              >
                <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                onClick={() => setIsQuickDockOpen((prev) => !prev)}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                  isQuickDockOpen
                    ? "bg-cyan-500/25 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.45)]"
                    : "bg-[#062033]/85 border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/20"
                }`}
                title={isQuickDockOpen ? "Close Quick Tools" : "Quick Tools"}
              >
                {isQuickDockOpen ? (
                  <ChevronsRight className="w-4 h-4" />
                ) : (
                  <ChevronsLeft className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* CENTER FREE-FLOATING HOLOGRAM FIGURE (Zero Box / Unclipped Aura) */}
          <div className="relative z-20 flex-1 flex items-center justify-center min-h-0">
            {viewMode === "new" ? (
              <HologramFigure
                state={state}
                isListening={isListening}
                isSpeaking={isSpeaking}
                isInnocentNotice={isInnocentNotice}
                emotion={activeEmotion}
                companion={activeCompanion}
                onClick={onToggleVoice}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center scale-[0.78] sm:scale-[0.9] md:scale-100">
                <GptVoiceOrb
                  state={state}
                  isListening={isListening}
                  isSpeaking={isSpeaking}
                  isInnocentNotice={isInnocentNotice}
                  emotion={activeEmotion}
                  companion={activeCompanion}
                  liveTranscript={liveTranscript}
                  assistantReply={assistantReply}
                  currentVoiceStyle={currentVoiceStyle}
                  onQuickVoiceChange={onQuickVoiceChange}
                  onToggleVoice={onToggleVoice}
                />
              </div>
            )}
          </div>

          {/* CLEAN BOTTOM CONTROLS: Maya Emotion Bar (Maya only) + status + TERMINATE + Mic */}
          <div className="relative z-30 flex flex-col items-center gap-2 pb-1">
            {/* Single-Row Interactive Emotion & Dil Controls (M.A.Y.A. features only) */}
            {isMayaActive && onSelectEmotion && (
              <div
                className="flex items-center gap-1 max-w-full overflow-x-auto px-2 py-1 rounded-lg bg-[#030e19]/85 border border-fuchsia-400/25 backdrop-blur-md"
                role="toolbar"
                aria-label="M.A.Y.A. Emotion Controls"
              >
                {onToggleAutoEmotion && (
                  <button
                    type="button"
                    onClick={onToggleAutoEmotion}
                    aria-pressed={autoEmotionEnabled}
                    title="Auto-detect emotion from conversation"
                    className={`min-h-[32px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-mono tracking-wide flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      autoEmotionEnabled
                        ? "bg-cyan-500/20 border-cyan-400/55 text-cyan-100"
                        : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Emotion {autoEmotionEnabled ? "Auto" : "Off"}</span>
                  </button>
                )}

                <span className="h-4 w-px bg-white/10 mx-0.5 shrink-0" aria-hidden="true" />

                {JARVIS_EMOTION_LIST.map((em) => {
                  const Icon = getEmotionIcon(em.id);
                  const isActive = activeEmotion === em.id;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => onSelectEmotion(em.id)}
                      aria-pressed={isActive}
                      title={`${em.label} — ${em.hinglishSubtitle}`}
                      style={
                        isActive
                          ? {
                              borderColor: em.accentHex,
                              boxShadow: `0 0 12px ${em.glowRgba}`,
                              color: em.coreHex,
                            }
                          : undefined
                      }
                      className={`min-h-[32px] px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-medium flex items-center gap-1.5 border transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        isActive
                          ? "bg-white/10 font-semibold"
                          : "bg-slate-900/60 border-white/10 text-slate-300 hover:text-white hover:border-white/25"
                      }`}
                    >
                      <Icon
                        className="w-3 h-3 shrink-0"
                        style={{ color: isActive ? em.accentHex : undefined }}
                      />
                      <span>{em.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2 text-xs sm:text-sm font-mono tracking-wide text-slate-200">
              <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${statusDotClass}`} />
              <span className="lowercase">{statusText}</span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={onTerminate}
                className="group cyber-chamfer-btn p-px bg-gradient-to-r from-red-500/85 via-rose-500/80 to-red-500/85 shadow-[0_0_16px_rgba(239,68,68,0.24)] hover:shadow-[0_0_24px_rgba(239,68,68,0.52)] transition-all cursor-pointer active:scale-95"
                title="Stop speaking / pause active voice session"
              >
                <div className="cyber-chamfer-btn bg-[#16060a]/95 group-hover:bg-[#260a10] px-6 sm:px-9 py-2 flex items-center justify-center transition-colors">
                  <span className="text-[11px] sm:text-xs font-bold tracking-[0.2em] text-red-100 uppercase">
                    TERMINATE
                  </span>
                </div>
              </button>

              <button
                onClick={onToggleVoice}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border-[1.5px] flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                  isListening
                    ? "bg-cyan-500/25 border-cyan-300 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.6)] animate-pulse"
                    : "bg-[#041524]/95 border-cyan-400/60 text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.22)]"
                }`}
                title={
                  isListening
                    ? "Pause Microphone"
                    : `Talk with ${isMayaActive ? "M.A.Y.A." : "J.A.R.V.I.S."}`
                }
              >
                {isListening ? (
                  <Mic className="w-4 h-4" />
                ) : (
                  <MicOff className="w-4 h-4 opacity-85" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Bottom-Left HUD Mark */}
      <div className="absolute bottom-3 left-4 sm:bottom-5 sm:left-8 z-20 flex items-center gap-2 text-[11px] font-mono tracking-[0.22em] text-slate-400/75 pointer-events-none">
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            activeCompanion === "maya"
              ? "bg-fuchsia-400 shadow-[0_0_6px_#e879f9]"
              : "bg-cyan-400 shadow-[0_0_6px_#22d3ee]"
          }`}
        />
        <span className="font-bold text-slate-300/85">
          {activeCompanion === "maya"
            ? "M.A.Y.A. · WATCHING JARVIS"
            : "J.A.R.V.I.S. · WATCHING MAYA"}
        </span>
      </div>
    </div>
  );
};
