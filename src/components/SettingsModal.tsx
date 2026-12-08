import React from "react";
import {
  Settings,
  X,
  Volume2,
  User,
  Moon,
  Sun,
  Sparkles,
  Play,
  Sliders,
  Bot,
} from "lucide-react";
import { MayaVoiceSettings } from "../types";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onUpdateUserName: (name: string) => void;
  voiceSettings: MayaVoiceSettings;
  onUpdateVoiceSettings: (settings: MayaVoiceSettings) => void;
  availableVoices: SpeechSynthesisVoice[];
  onTestVoice: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  userName,
  onUpdateUserName,
  voiceSettings,
  onUpdateVoiceSettings,
  availableVoices,
  onTestVoice,
  isDarkMode,
  onToggleDarkMode,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              J.A.R.V.I.S. Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* User profile name */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              Your Name / Nickname
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => onUpdateUserName(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-hidden focus:border-violet-500"
            />
            <p className="text-[11px] text-slate-400">
              J.A.R.V.I.S. uses your name when greeting you and tailoring conversations.
            </p>
          </div>

          {/* Theme Mode */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Appearance</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => isDarkMode && onToggleDarkMode()}
                className={`flex-1 flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                  !isDarkMode
                    ? "bg-violet-50 border-violet-500 text-violet-700 dark:text-violet-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500" />
                <span>Light Mode</span>
              </button>
              <button
                type="button"
                onClick={() => !isDarkMode && onToggleDarkMode()}
                className={`flex-1 flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                  isDarkMode
                    ? "bg-violet-950/50 border-violet-500 text-violet-300"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-400" />
                <span>Dark Mode</span>
              </button>
            </div>
          </div>

          {/* Maya Voice Customization */}
          <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-cyan-500" />
                Assistant Voice (Male Human)
              </label>

              <button
                type="button"
                onClick={onTestVoice}
                className="inline-flex items-center gap-1 text-xs text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                <Play className="w-3 h-3" /> Test Male Voice
              </button>
            </div>

            <div className="p-3 rounded-xl bg-linear-to-r from-cyan-500/10 via-sky-500/10 to-indigo-500/10 border border-cyan-500/25 flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate">
                    {voiceSettings.mimicProfile
                      ? `Copying Voice: ${voiceSettings.mimicProfile.targetName} (${voiceSettings.mimicProfile.ttsVoice})`
                      : `Normal Human Voice (${voiceSettings.neuralVoice || "Charon"})`}
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {voiceSettings.mimicProfile
                      ? "Custom voice-copy style active across all replies"
                      : "Natural male human tone, relaxed pacing, zero robotic modulation"}
                  </p>
                </div>
              </div>
              {voiceSettings.mimicProfile ? (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      neuralVoice: "Charon",
                      voiceEngine: "neural",
                      mimicProfile: null,
                      voiceURI: undefined,
                      pitch: 1.0,
                      rate: 1.0,
                    })
                  }
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 cursor-pointer shrink-0"
                >
                  Reset
                </button>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shrink-0">
                  {voiceSettings.voiceEngine === "browser" ? "Device" : "Neural HD"}
                </span>
              )}
            </div>

            {/* Neural Human Voice & Engine Picker */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-300">Normal Human Voice</span>
                <select
                  value={voiceSettings.neuralVoice || "Charon"}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      neuralVoice: e.target.value as any,
                      voiceEngine: "neural",
                      mimicProfile: null,
                      voiceURI: undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500"
                >
                  <option value="Charon">Charon (Normal Human Male)</option>
                  <option value="Puck">Puck (Warm Friendly Male)</option>
                  <option value="Fenrir">Fenrir (Deep Calm Male)</option>
                  <option value="Kore">Kore (Soft Natural Female)</option>
                  <option value="Zephyr">Zephyr (Clear Bright Female)</option>
                </select>
              </div>

              <div className="space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-300">Speech Engine</span>
                <select
                  value={voiceSettings.voiceEngine || "neural"}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      voiceEngine: e.target.value as "neural" | "browser",
                    })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500"
                >
                  <option value="neural">Neural Human (HD)</option>
                  <option value="browser">Device System Voice</option>
                </select>
              </div>
            </div>

            {/* System Fallback Voice Dropdown */}
            {availableVoices.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs text-slate-600 dark:text-slate-300">System Voice (Device / Fallback)</span>
                <select
                  value={voiceSettings.voiceURI || ""}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      voiceURI: e.target.value || undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden focus:border-cyan-500"
                >
                  <option value="">Auto Normal Human Match</option>
                  {availableVoices.map((v, index) => (
                    <option key={`${v.voiceURI || v.name}-${v.lang}-${index}`} value={v.voiceURI || v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Speech Rate & Pitch sliders */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>Speed</span>
                  <span className="font-mono text-slate-400">{voiceSettings.rate}x</span>
                </div>
                <input
                  type="range"
                  min="0.75"
                  max="1.5"
                  step="0.05"
                  value={voiceSettings.rate}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      rate: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>Pitch</span>
                  <span className="font-mono text-slate-400">{voiceSettings.pitch}x</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="1.3"
                  step="0.05"
                  value={voiceSettings.pitch}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      pitch: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-violet-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Auto Read Aloud Toggle */}
            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 cursor-pointer">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Auto-speak responses
                </span>
                <span className="text-[11px] text-slate-400">
                  Automatically read out answers aloud using your selected voice.
                </span>
              </div>
              <input
                type="checkbox"
                checked={voiceSettings.autoPlaySpeech}
                onChange={(e) =>
                  onUpdateVoiceSettings({
                    ...voiceSettings,
                    autoPlaySpeech: e.target.checked,
                  })
                }
                className="w-4 h-4 accent-violet-600 rounded cursor-pointer"
              />
            </label>
          </div>

          {/* AI Core Specs */}
          <div className="p-3.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 flex items-start gap-3 text-xs">
            <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-violet-950 dark:text-violet-200">
                Powered by Gemini 4 Hydrogen
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5 leading-relaxed">
                Runs with full multi-turn conversational memory, vision understanding, neural human voice, and real-time voice mimicking.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-xl transition-colors cursor-pointer"
          >
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
};
