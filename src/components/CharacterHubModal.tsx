import React from "react";
import {
  X,
  Sparkles,
  Mic,
  Eye,
  Heart,
  Radio,
  MessageSquare,
  AudioLines,
  BrainCircuit,
  Smile,
  Droplets,
  Sun,
  CloudRain,
  Flame,
  UserCheck,
} from "lucide-react";
import { CompanionIdentity, JarvisEmotion, PersonaPreset } from "../types";
import { PERSONA_PRESETS } from "../constants";
import { JARVIS_EMOTION_LIST } from "../utils/jarvisEmotions";

interface CharacterHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPersona: PersonaPreset;
  onSelectPersona: (persona: PersonaPreset) => void;
  currentVoiceStyle: string;
  onOpenVoiceStudio: () => void;
  onOpenVoiceCloneAudio: () => void;
  onOpenLiveVision: () => void;
  isHandsFreeLive: boolean;
  onToggleHandsFreeLive: () => void;
  isProactiveMode: boolean;
  onToggleProactiveMode: () => void;
  isWakeWordEnabled: boolean;
  onToggleWakeWord: () => void;
  evolutionGeneration: number;
  onOpenEvolutionCore: () => void;
  activeEmotion: JarvisEmotion;
  autoEmotionEnabled: boolean;
  onSelectEmotion: (emotion: JarvisEmotion) => void;
  onToggleAutoEmotion: () => void;
  activeCompanion: CompanionIdentity;
  companionActivityCount: number;
  onSwitchCompanion: (target: CompanionIdentity) => void;
  onOpenCompanionWatch: () => void;
}

export const CharacterHubModal: React.FC<CharacterHubModalProps> = ({
  isOpen,
  onClose,
  currentPersona,
  onSelectPersona,
  currentVoiceStyle,
  onOpenVoiceStudio,
  onOpenVoiceCloneAudio,
  onOpenLiveVision,
  isHandsFreeLive,
  onToggleHandsFreeLive,
  isProactiveMode,
  onToggleProactiveMode,
  isWakeWordEnabled,
  onToggleWakeWord,
  evolutionGeneration,
  onOpenEvolutionCore,
  activeEmotion,
  autoEmotionEnabled,
  onSelectEmotion,
  onToggleAutoEmotion,
  activeCompanion,
  companionActivityCount,
  onSwitchCompanion,
  onOpenCompanionWatch,
}) => {
  if (!isOpen) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-red-500/40 bg-[#040b12]/95 text-slate-100 shadow-[0_0_50px_rgba(239,68,68,0.22)] overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-red-500/25 flex items-center justify-between bg-gradient-to-r from-red-500/12 via-slate-900/80 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 cyber-chamfer-badge bg-red-500/20 border border-red-400/50 flex items-center justify-center text-red-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wider uppercase text-red-100">
                {activeCompanion === "maya"
                  ? "M.A.Y.A. Character & Features"
                  : "J.A.R.V.I.S. Character & Presence"}
              </h2>
              <p className="text-xs text-slate-400">
                {activeCompanion === "maya"
                  ? "Maya female voice, emotions (Ansoo, Muskrahat, Dil, Khushi, Gham, Romantic) & live presence"
                  : "Jarvis male voice, tactical persona, live voice copy & live eye"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Dual Companion Features: J.A.R.V.I.S. (Male) & M.A.Y.A. (Female) */}
          <div className="p-3.5 rounded-xl bg-slate-900/85 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-cyan-300" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Dual Companion Switch (2 Separate Features)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCompanionWatch();
                }}
                className="px-2.5 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-[11px] font-mono text-emerald-200 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Watch Log ({companionActivityCount})</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onSwitchCompanion("jarvis");
                  onClose();
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  activeCompanion === "jarvis"
                    ? "bg-cyan-500/15 border-cyan-400/70 text-cyan-100"
                    : "bg-slate-950/70 border-white/10 hover:border-cyan-400/40 text-slate-300"
                }`}
              >
                <div className="text-xs font-bold">J.A.R.V.I.S. (Male Role)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Say &quot;Jarvis ko bhejo&quot; · Male voice · Watches Maya
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchCompanion("maya");
                  onClose();
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  activeCompanion === "maya"
                    ? "bg-fuchsia-500/15 border-fuchsia-400/70 text-fuchsia-100"
                    : "bg-slate-950/70 border-white/10 hover:border-fuchsia-400/40 text-slate-300"
                }`}
              >
                <div className="text-xs font-bold">M.A.Y.A. (Female Role)</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Say &quot;Maya ko bhejo&quot; · Female voice · Watches Jarvis
                </div>
              </button>
            </div>
          </div>

          {/* Quick Hardware & Voice Presence Modules */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => {
                onClose();
                onOpenVoiceStudio();
              }}
              className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-400/35 hover:border-cyan-400/75 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between text-cyan-300 mb-1.5">
                <Mic className="w-4 h-4" />
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/15">
                  Voice
                </span>
              </div>
              <div className="text-xs font-bold text-white">Human Voice Studio</div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">{currentVoiceStyle}</div>
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenVoiceCloneAudio();
              }}
              className="p-3.5 rounded-xl bg-slate-900/90 border border-sky-400/35 hover:border-sky-400/75 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-sky-300 mb-1.5">
                <AudioLines className="w-4 h-4" />
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-sky-500/15">
                  Clone
                </span>
              </div>
              <div className="text-xs font-bold text-white">Listen & Copy Voice</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Kisi ki bhi aawaz sunakar copy karein</div>
            </button>

            <button
              onClick={() => {
                onClose();
                onOpenLiveVision();
              }}
              className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-400/35 hover:border-emerald-400/75 text-left transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between text-emerald-300 mb-1.5">
                <Eye className="w-4 h-4" />
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15">
                  Camera
                </span>
              </div>
              <div className="text-xs font-bold text-white">Live Vision Eye</div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {activeCompanion === "maya" ? "Maya aapko live dekhe" : "Jarvis aapko live dekhe"}
              </div>
            </button>
          </div>

          {/* Live Presence Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={onToggleWakeWord}
              className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                isWakeWordEnabled
                  ? "bg-cyan-500/15 border-cyan-400/55 text-cyan-200"
                  : "bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              <div className="flex items-center gap-2.5 text-left">
                <AudioLines className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Wake-Up ("Hey Jarvis")</div>
                  <div className="text-[11px] opacity-75">Awaaz dete hi jag jaye</div>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-black/40">
                {isWakeWordEnabled ? "ON" : "OFF"}
              </span>
            </button>

            <button
              onClick={onToggleHandsFreeLive}
              className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                isHandsFreeLive
                  ? "bg-emerald-500/15 border-emerald-400/55 text-emerald-200"
                  : "bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              <div className="flex items-center gap-2.5 text-left">
                <Radio className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Zero-Touch Live Talk</div>
                  <div className="text-[11px] opacity-75">Bolte hi turant sunna shuru</div>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-black/40">
                {isHandsFreeLive ? "ON" : "OFF"}
              </span>
            </button>

            <button
              onClick={onToggleProactiveMode}
              className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                isProactiveMode
                  ? "bg-violet-500/15 border-violet-400/55 text-violet-200"
                  : "bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25"
              }`}
            >
              <div className="flex items-center gap-2.5 text-left">
                <MessageSquare className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-bold">Proactive Auto-Talk</div>
                  <div className="text-[11px] opacity-75">Jarvis khud aapka khyal rakhe</div>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-black/40">
                {isProactiveMode ? "ON" : "OFF"}
              </span>
            </button>
          </div>

          {/* Self-Evolving AI Architecture Core Button */}
          <button
            onClick={() => {
              onClose();
              onOpenEvolutionCore();
            }}
            className="w-full p-3.5 rounded-xl bg-slate-900/85 border border-cyan-400/35 hover:border-cyan-400 text-left flex items-center justify-between gap-3 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                <BrainCircuit className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">
                  Self-Evolving AI Architecture
                </div>
                <div className="text-[11px] text-slate-400">
                  Generation {evolutionGeneration} · Learned habits, adaptive traits & evolution cycles
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-cyan-300 shrink-0">Open Core</span>
          </button>

          {/* M.A.Y.A. Features (Ansoo, Muskrahat, Dil, Khushi, Gham, Romantic) — shown only when M.A.Y.A. is active */}
          {activeCompanion === "maya" ? (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-fuchsia-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-200">
                    M.A.Y.A. Emotion &amp; Dil Features
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onToggleAutoEmotion}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-mono transition-all cursor-pointer ${
                    autoEmotionEnabled
                      ? "bg-fuchsia-500/15 border-fuchsia-400/55 text-fuchsia-200"
                      : "bg-slate-900/80 border-white/15 text-slate-400"
                  }`}
                >
                  Auto Emotion: {autoEmotionEnabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {JARVIS_EMOTION_LIST.map((em) => {
                  const Icon = getEmotionIcon(em.id);
                  const isSelected = activeEmotion === em.id;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => {
                        onSelectEmotion(em.id);
                        onClose();
                      }}
                      style={
                        isSelected
                          ? {
                              borderColor: em.accentHex,
                              boxShadow: `0 0 18px ${em.glowRgba}`,
                            }
                          : undefined
                      }
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-white/10 text-white"
                          : "bg-slate-900/75 border-white/10 hover:border-white/30 text-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Icon className="w-4 h-4" style={{ color: em.accentHex }} />
                        {isSelected && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/15 text-white">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold">{em.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {em.hinglishSubtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-900/75 border border-cyan-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-cyan-200">
                  Pure J.A.R.V.I.S. Male Mode (No Maya Features Active)
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Ansoo, Muskrahat, Dil, Khushi, Gham &amp; Romantic features belong to M.A.Y.A.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSwitchCompanion("maya");
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg bg-fuchsia-500/20 hover:bg-fuchsia-500/30 border border-fuchsia-400/50 text-xs font-semibold text-fuchsia-100 shrink-0 cursor-pointer transition-colors"
              >
                Maya ko Bhejo
              </button>
            </div>
          )}

          {/* Persona Selector */}
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <Heart className="w-4 h-4 text-red-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Active AI Personality Mode
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {PERSONA_PRESETS.map((persona) => {
                const isSelected = currentPersona.id === persona.id;
                return (
                  <button
                    key={persona.id}
                    onClick={() => {
                      onSelectPersona(persona);
                      onClose();
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? "bg-red-500/15 border-red-400/70 shadow-[0_0_18px_rgba(239,68,68,0.18)]"
                        : "bg-slate-900/75 border-white/10 hover:border-red-400/40 hover:bg-slate-900"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span>{persona.name}</span>
                        {isSelected && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-red-500/25 text-red-200 border border-red-400/40">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                        {persona.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
