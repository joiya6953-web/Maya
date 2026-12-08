import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Compass,
  Search,
  Mic,
  MicOff,
  CalendarClock,
  Globe,
  ExternalLink,
  Volume2,
  Maximize2,
  Minimize2,
  TrendingUp,
  CheckSquare,
  Database,
} from "lucide-react";
import { TaskItem, MemoryItem } from "../types";
import { sanitizeNavigationUrl } from "../utils/safeUrl";

interface GroundingSource {
  title: string;
  uri: string;
}

interface PredictionScenario {
  label: string;
  probability: string;
  summary: string;
}

type HorizonKey = "tomorrow" | "7days" | "30days" | "1year";

interface FutureForecastResult {
  query: string;
  horizon?: HorizonKey;
  title: string;
  tomorrowDateStr: string;
  confidencePercent?: number;
  scenarios?: PredictionScenario[];
  keySignals?: string[];
  actionSteps?: string[];
  reportMarkdown: string;
  voiceSummary: string;
  sources: GroundingSource[];
  grounded: boolean;
}

interface FutureForecastModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  tasks: TaskItem[];
  memories: MemoryItem[];
  onAnnounceVoice?: (text: string) => void;
  onAddTask?: (title: string) => void;
  onAddMemory?: (content: string, category: "preference" | "fact" | "goal") => void;
  initialQuery?: string;
}

const HORIZONS: { key: HorizonKey; label: string }[] = [
  { key: "tomorrow", label: "Tomorrow (24h)" },
  { key: "7days", label: "7 Days" },
  { key: "30days", label: "30 Days" },
  { key: "1year", label: "1-Year Vision" },
];

export const FutureForecastModal: React.FC<FutureForecastModalProps> = ({
  isOpen,
  onClose,
  userName,
  tasks,
  memories,
  onAnnounceVoice,
  onAddTask,
  onAddMemory,
  initialQuery,
}) => {
  const [query, setQuery] = useState("");
  const [horizon, setHorizon] = useState<HorizonKey>("tomorrow");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<FutureForecastResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [savedActionFeedback, setSavedActionFeedback] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const tomorrowDateLabel = new Date(Date.now() + 86400000).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const fetchForecast = async (targetQuery: string, targetHorizon: HorizonKey = horizon) => {
    const cleanQ =
      targetQuery.trim() || "Kal kya hone wala hai? Kal ke events, mausam aur future prediction batao";
    setIsLoading(true);
    setError(null);
    setSavedActionFeedback(null);

    try {
      const resp = await fetch("/api/future-forecast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: cleanQ,
          horizon: targetHorizon,
          userName,
          activeTasks: tasks.filter((t) => !t.completed).map((t) => t.title),
          memories: memories.map((m) => m.content),
        }),
      });
      if (!resp.ok) {
        throw new Error("Future Prediction service unreachable");
      }
      const data: FutureForecastResult = await resp.json();
      setResult(data);
      if (data.voiceSummary) {
        onAnnounceVoice?.(data.voiceSummary);
      }
    } catch (err: any) {
      setError(err?.message || "Prediction load nahi ho paaya.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
      setIsListeningVoice(false);
      return;
    }

    if (initialQuery && initialQuery.trim()) {
      setQuery(initialQuery.trim());
      fetchForecast(initialQuery.trim(), horizon);
    } else if (!result) {
      fetchForecast(
        "Kal kya hone wala hai? Important events, weather, markets aur mera personal trajectory batao",
        horizon
      );
    }
  }, [isOpen, initialQuery]);

  if (!isOpen) return null;

  const handleVoiceAsk = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListeningVoice && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsListeningVoice(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onstart = () => setIsListeningVoice(true);
    rec.onresult = (event: any) => {
      const spoken = String(event.results?.[0]?.[0]?.transcript || "").trim();
      setIsListeningVoice(false);
      if (spoken) {
        setQuery(spoken);
        fetchForecast(spoken, horizon);
      }
    };
    rec.onerror = () => setIsListeningVoice(false);
    rec.onend = () => setIsListeningVoice(false);
    recognitionRef.current = rec;
    rec.start();
  };

  const quickQuestions = [
    "Kal kya hone wala hai? (Events & News)",
    "Gold, Bitcoin & Stock Market Prediction",
    "Next 7 Days Weather & Schedule Plan",
    "Career & AI Tech Growth Prediction 2026-2027",
    "Cricket & Upcoming Sports Forecast",
  ];

  const renderMarkdownLines = (md: string) => {
    return md.split("\n").map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-2" />;
      if (trimmed.startsWith("### ") || trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
        const headingText = trimmed.replace(/^#+\s*/, "").replace(/\*\*/g, "");
        return (
          <h4
            key={idx}
            className="text-sm font-bold text-cyan-200 mt-4 mb-1.5 border-b border-white/10 pb-1"
          >
            {headingText}
          </h4>
        );
      }
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || /^\d+\.\s/.test(trimmed)) {
        const cleanItem = trimmed.replace(/^[-*]\s*/, "");
        const boldParts = cleanItem.split(/\*\*(.*?)\*\*/g);
        return (
          <div key={idx} className="flex items-start gap-2 text-xs text-slate-200 leading-relaxed pl-1">
            <span className="text-cyan-400 mt-0.5 shrink-0">•</span>
            <span>
              {boldParts.map((part, pIdx) =>
                pIdx % 2 === 1 ? (
                  <strong key={pIdx} className="text-white font-semibold">
                    {part}
                  </strong>
                ) : (
                  part
                )
              )}
            </span>
          </div>
        );
      }
      const boldParts = trimmed.split(/\*\*(.*?)\*\*/g);
      return (
        <p key={idx} className="text-xs text-slate-300 leading-relaxed">
          {boldParts.map((part, pIdx) =>
            pIdx % 2 === 1 ? (
              <strong key={pIdx} className="text-white font-semibold">
                {part}
              </strong>
            ) : (
              part
            )
          )}
        </p>
      );
    });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-3 sm:p-6"
      } bg-black/80 backdrop-blur-md animate-fade-in select-none`}
    >
      <div
        className={`relative w-full ${
          isFullscreen
            ? "h-full max-w-none max-h-none rounded-none border-none"
            : "max-w-4xl max-h-[90vh] rounded-2xl border border-fuchsia-500/35"
        } bg-[#040a12] shadow-[0_0_55px_rgba(192,38,211,0.22)] overflow-hidden flex flex-col`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 cyber-chamfer-badge bg-fuchsia-500/20 border border-fuchsia-400/50 flex items-center justify-center text-fuchsia-300 shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Future Prediction Engine
              </h2>
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                <span>Kal: {tomorrowDateLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Scenario probabilities & live search grounding</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Horizon Tabs + Search Bar */}
        <div className="p-4 sm:p-5 border-b border-white/10 bg-slate-950/45 space-y-3">
          {/* Interactive Horizon Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {HORIZONS.map((h) => (
              <button
                key={h.key}
                onClick={() => {
                  setHorizon(h.key);
                  fetchForecast(query, h.key);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                  horizon === h.key
                    ? "bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-100"
                    : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) {
                    fetchForecast(query, horizon);
                  }
                }}
                placeholder="Poochhein: Kal kya hone wala hai? Market, weather, career ya future prediction..."
                className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm bg-slate-900 border border-fuchsia-500/30 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-400"
              />
              <button
                onClick={handleVoiceAsk}
                className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg cursor-pointer ${
                  isListeningVoice
                    ? "bg-rose-500 text-white animate-pulse"
                    : "bg-fuchsia-500/20 text-fuchsia-300 hover:bg-fuchsia-500/35"
                }`}
                title="Voice Question"
              >
                {isListeningVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
            </div>
            <button
              onClick={() => fetchForecast(query, horizon)}
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
            >
              <CalendarClock className="w-4 h-4" />
              <span>{isLoading ? "Predicting..." : "Run Prediction"}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {quickQuestions.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setQuery(q);
                  fetchForecast(q, horizon);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-fuchsia-500/15 text-slate-300 hover:text-white border border-white/10 hover:border-fuchsia-400/40 text-[11px] cursor-pointer transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {isLoading && (
            <div className="p-8 rounded-xl bg-slate-950/70 border border-fuchsia-500/25 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-10 h-10 rounded-full border-2 border-fuchsia-400 border-t-transparent animate-spin" />
              <p className="text-xs font-medium text-fuchsia-200">
                J.A.R.V.I.S. live signals, calendar events aur probability scenarios calculate kar raha hai...
              </p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
              {error}
            </div>
          )}

          {!isLoading && result && (
            <div className="space-y-4">
              {/* Summary Header & Voice Reply */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-fuchsia-400/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-cyan-300 shrink-0" />
                      <h3 className="text-sm font-bold text-white">{result.title}</h3>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2 font-mono tabular-nums">
                      <span>{result.grounded ? "Live web grounded" : "Personal outlook"}</span>
                      {typeof result.confidencePercent === "number" && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Confidence {result.confidencePercent}%</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => onAnnounceVoice?.(result.voiceSummary)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Voice Reply</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {result.voiceSummary}
                </p>
              </div>

              {/* 3 Probable Future Scenarios */}
              {result.scenarios && result.scenarios.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {result.scenarios.map((sc, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-900/75 border border-white/10 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{sc.label}</span>
                        <span className="text-xs font-mono tabular-nums font-bold text-cyan-300">
                          {sc.probability}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">{sc.summary}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Key Signals & Recommended Next Actions */}
              {((result.keySignals && result.keySignals.length > 0) ||
                (result.actionSteps && result.actionSteps.length > 0)) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {result.keySignals && result.keySignals.length > 0 && (
                    <div className="p-4 rounded-xl bg-slate-900/75 border border-white/10 space-y-2">
                      <h4 className="text-xs font-bold text-slate-200">Key Predictive Signals</h4>
                      <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                        {result.keySignals.map((sig, i) => (
                          <li key={i}>{sig}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.actionSteps && result.actionSteps.length > 0 && (
                    <div className="p-4 rounded-xl bg-slate-900/75 border border-white/10 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-bold text-emerald-200">Recommended Actions</h4>
                        {onAddTask && (
                          <button
                            onClick={() => {
                              result.actionSteps?.forEach((step) => onAddTask(step));
                              if (onAddMemory && result.voiceSummary) {
                                onAddMemory(`Prediction insight: ${result.voiceSummary}`, "goal");
                              }
                              setSavedActionFeedback("Tasks & memory me save ho gaya!");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <CheckSquare className="w-3 h-3" />
                            <span>Save to Tasks</span>
                          </button>
                        )}
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                        {result.actionSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>
                      {savedActionFeedback && (
                        <div className="text-[11px] text-emerald-300 flex items-center gap-1 pt-1">
                          <Database className="w-3 h-3" />
                          <span>{savedActionFeedback}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Detailed Markdown Breakdown */}
              <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 space-y-1.5">
                {renderMarkdownLines(result.reportMarkdown)}
              </div>

              {/* Verified Live Sources */}
              {result.sources && result.sources.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                    <Globe className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Verified Sources ({result.sources.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {result.sources.slice(0, 6).map((src, idx) => (
                      <a
                        key={idx}
                        href={sanitizeNavigationUrl(src.uri)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 border border-white/10 hover:border-cyan-400/50 text-xs text-cyan-200 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{src.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
