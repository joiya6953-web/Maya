import React, { useState } from "react";
import {
  X,
  BrainCircuit,
  Sparkles,
  RefreshCw,
  RotateCcw,
  Plus,
  Trash2,
  Volume2,
  Sliders,
} from "lucide-react";
import {
  EvolutionCoreState,
  EvolutionTraits,
  clampTrait,
} from "../utils/selfEvolvingCore";

interface SelfEvolvingCoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  evolutionCore: EvolutionCoreState;
  isEvolving: boolean;
  onRunEvolutionCycle: () => void;
  onToggleAutoEvolve: () => void;
  onAdjustTrait: (trait: keyof EvolutionTraits, delta: number) => void;
  onAddDirective: (directive: string) => void;
  onRemoveDirective: (index: number) => void;
  onResetCore: () => void;
  onSpeakSummary: (text: string) => void;
}

const TRAIT_META: { key: keyof EvolutionTraits; label: string; desc: string }[] = [
  { key: "warmth", label: "Warmth & Emotional Care", desc: "Aapke mood aur sehat ka kitna pyaar se khyal rakhe" },
  { key: "speedConciseness", label: "Speed & Conciseness", desc: "Jawaab kitne tez, crisp aur to-the-point hon" },
  { key: "proactivity", label: "Proactive Intelligence", desc: "Aage badhkar useful suggestions aur foresight de" },
  { key: "analyticalDepth", label: "Predictive & Analytical Depth", desc: "Planning, market aur future predictions me depth" },
];

export const SelfEvolvingCoreModal: React.FC<SelfEvolvingCoreModalProps> = ({
  isOpen,
  onClose,
  evolutionCore,
  isEvolving,
  onRunEvolutionCycle,
  onToggleAutoEvolve,
  onAdjustTrait,
  onAddDirective,
  onRemoveDirective,
  onResetCore,
  onSpeakSummary,
}) => {
  const [newRule, setNewRule] = useState("");

  if (!isOpen) return null;

  const handleAddRuleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.trim()) return;
    onAddDirective(newRule.trim());
    setNewRule("");
  };

  const latestLog = evolutionCore.evolutionLog[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[88vh] rounded-2xl border border-cyan-500/35 bg-[#040b13]/95 text-slate-100 shadow-[0_0_55px_rgba(34,211,238,0.2)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/75">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 cyber-chamfer-badge bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
              <BrainCircuit className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Self-Evolving AI Architecture
              </h2>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                <span>Generation {evolutionCore.generation}</span>
                <span aria-hidden="true">·</span>
                <span>{evolutionCore.interactionCount} learning cycles</span>
                <span aria-hidden="true">·</span>
                <span>{evolutionCore.learnedDirectives.length} active directives</span>
              </div>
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
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Evolution Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/80 border border-white/10">
            <div>
              <div className="text-xs font-bold text-white">Autonomous Self-Evolution</div>
              <div className="text-[11px] text-slate-400">
                Har baatcheet, memory aur task se J.A.R.V.I.S. apna AI brain aur tone khud upgrade karta hai
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={onToggleAutoEvolve}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  evolutionCore.autoEvolveEnabled
                    ? "bg-emerald-500/20 border-emerald-400/55 text-emerald-200"
                    : "bg-slate-800 border-white/10 text-slate-300"
                }`}
              >
                Auto-Evolve: {evolutionCore.autoEvolveEnabled ? "ON" : "OFF"}
              </button>

              <button
                onClick={onRunEvolutionCycle}
                disabled={isEvolving}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isEvolving ? "animate-spin" : ""}`} />
                <span>{isEvolving ? "Evolving..." : "Evolve Now"}</span>
              </button>

              <button
                onClick={onResetCore}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 hover:text-white cursor-pointer"
                title="Reset Evolution Baseline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Latest Evolution Reflection */}
          {latestLog && (
            <div className="p-4 rounded-xl bg-slate-900/75 border border-cyan-400/25 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Latest Adaptation — Generation {latestLog.generation}</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {latestLog.summary}
                </p>
              </div>
              <button
                onClick={() => onSpeakSummary(latestLog.summary)}
                className="p-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 shrink-0 cursor-pointer"
                title="Speak Adaptation Summary"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Adaptive Neural Trait Weights */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
              <Sliders className="w-3.5 h-3.5 text-cyan-300" />
              <span>Adaptive Cognitive Weights</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TRAIT_META.map((trait) => {
                const value = clampTrait(evolutionCore.traits[trait.key]);
                return (
                  <div
                    key={trait.key}
                    className="p-3.5 rounded-xl bg-slate-900/75 border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{trait.label}</span>
                      <span className="text-xs font-mono tabular-nums font-bold text-cyan-300">
                        {value}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-300"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 line-clamp-1">{trait.desc}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => onAdjustTrait(trait.key, -5)}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          -
                        </button>
                        <button
                          onClick={() => onAdjustTrait(trait.key, 5)}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Learned Behavioral Directives */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-200">
              Active Learned Directives (Injected into AI Brain)
            </h3>

            <form onSubmit={handleAddRuleSubmit} className="flex gap-2">
              <input
                type="text"
                value={newRule}
                onChange={(e) => setNewRule(e.target.value)}
                placeholder="J.A.R.V.I.S. ke liye koi naya learning rule add karein..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-white/15 focus:border-cyan-400 text-xs text-white placeholder-slate-500 outline-none"
              />
              <button
                type="submit"
                disabled={!newRule.trim()}
                className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-40 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Rule</span>
              </button>
            </form>

            <div className="space-y-1.5">
              {evolutionCore.learnedDirectives.map((dir, idx) => (
                <div
                  key={idx}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 flex items-center justify-between gap-3"
                >
                  <span className="text-xs text-slate-200">{dir}</span>
                  <button
                    onClick={() => onRemoveDirective(idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                    title="Remove Directive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Detected User Patterns */}
          {evolutionCore.detectedPatterns.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-200">Observed Interaction Patterns</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {evolutionCore.detectedPatterns.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-900/70 border border-white/10 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{p.pattern}</span>
                      <span className="text-[11px] font-mono text-emerald-300">{p.confidence}</span>
                    </div>
                    <p className="text-[11px] text-slate-400">{p.adaptedBehavior}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
