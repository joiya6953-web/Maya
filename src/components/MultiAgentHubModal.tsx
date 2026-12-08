import React, { useState, useEffect } from "react";
import {
  X,
  Search,
  Bot,
  Zap,
  ExternalLink,
  CheckCircle2,
  Loader2,
  Database,
  CheckSquare,
  Globe,
  Volume2,
} from "lucide-react";
import { sanitizeNavigationUrl } from "../utils/safeUrl";

interface AgentStep {
  agent: string;
  action: string;
  result: string;
}

interface GroundingLink {
  title: string;
  url: string;
}

interface MultiAgentHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "search" | "multiagent";
  initialQuery?: string;
  userName: string;
  activeTasks: string[];
  memories: string[];
  onAddTask: (title: string) => void;
  onAddMemory: (content: string, category: "preference" | "fact" | "goal") => void;
  onSpeakReply: (text: string) => void;
}

const AUTOMATION_PRESETS = [
  "Morning Smart Plan: check top priorities and set 3 focused action tasks",
  "Research latest AI productivity workflows and save key insights to memory",
  "Prepare YouTube + Instagram video launch checklist and save steps",
  "Compare top budget 5G phones in India and list top 3 steps to buy",
];

const QUICK_SEARCHES = [
  "Today's gold & silver price India",
  "Latest AI news today",
  "Weather forecast today",
  "Cricket match live score",
];

export const MultiAgentHubModal: React.FC<MultiAgentHubModalProps> = ({
  isOpen,
  onClose,
  initialTab = "multiagent",
  initialQuery = "",
  userName,
  activeTasks,
  memories,
  onAddTask,
  onAddMemory,
  onSpeakReply,
}) => {
  const [activeTab, setActiveTab] = useState<"search" | "multiagent">(initialTab);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchAnswer, setSearchAnswer] = useState("");
  const [searchSources, setSearchSources] = useState<GroundingLink[]>([]);

  const [agentGoal, setAgentGoal] = useState(initialQuery);
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentSteps, setAgentSteps] = useState<AgentStep[]>([]);
  const [agentSummary, setAgentSummary] = useState("");
  const [autoTasksAdded, setAutoTasksAdded] = useState<string[]>([]);
  const [savedMemoryNote, setSavedMemoryNote] = useState("");
  const [agentSources, setAgentSources] = useState<GroundingLink[]>([]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (initialQuery) {
        if (initialTab === "search") {
          setSearchQuery(initialQuery);
        } else {
          setAgentGoal(initialQuery);
        }
      }
    }
  }, [isOpen, initialTab, initialQuery]);

  if (!isOpen) return null;

  const runWebSearch = async (queryText?: string) => {
    const q = (queryText ?? searchQuery).trim();
    if (!q || searchLoading) return;
    setSearchQuery(q);
    setSearchLoading(true);
    setSearchAnswer("");
    setSearchSources([]);

    try {
      const resp = await fetch("/api/web-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, userName }),
      });
      const data = await resp.json();
      const ans = data.answer || `Result ready for ${q}.`;
      setSearchAnswer(ans);
      setSearchSources(Array.isArray(data.sources) ? data.sources : []);
      onSpeakReply(ans);
    } catch {
      setSearchAnswer("Live search connection check karein, fallback Google link niche ready hai.");
      setSearchSources([
        { title: `Google: ${q}`, url: `https://www.google.com/search?q=${encodeURIComponent(q)}` },
      ]);
    } finally {
      setSearchLoading(false);
    }
  };

  const runMultiAgent = async (goalText?: string) => {
    const goal = (goalText ?? agentGoal).trim();
    if (!goal || agentLoading) return;
    setAgentGoal(goal);
    setAgentLoading(true);
    setAgentSteps([]);
    setAgentSummary("");
    setAutoTasksAdded([]);
    setSavedMemoryNote("");
    setAgentSources([]);

    try {
      const resp = await fetch("/api/multi-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal,
          userName,
          activeTasks,
          memories,
        }),
      });
      const data = await resp.json();

      setAgentSteps(Array.isArray(data.agentSteps) ? data.agentSteps : []);
      const sum = data.summary || "Multi-agent automation complete!";
      setAgentSummary(sum);
      setAgentSources(Array.isArray(data.sources) ? data.sources : []);

      // Execute Automated Task & Memory Side-Effects
      const tasksToAdd: string[] = Array.isArray(data.autoTasks) ? data.autoTasks : [];
      for (const t of tasksToAdd) {
        if (typeof t === "string" && t.trim()) {
          onAddTask(t.trim());
        }
      }
      setAutoTasksAdded(tasksToAdd);

      if (typeof data.memoryNote === "string" && data.memoryNote.trim()) {
        onAddMemory(data.memoryNote.trim(), "fact");
        setSavedMemoryNote(data.memoryNote.trim());
      }

      onSpeakReply(sum);
    } catch {
      setAgentSummary("Multi-agent automation run complete.");
    } finally {
      setAgentLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-cyan-500/35 bg-[#040d15]/95 text-slate-100 shadow-[0_0_50px_rgba(34,211,238,0.2)] overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between bg-gradient-to-r from-cyan-500/12 via-slate-900/75 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 cyber-chamfer-badge bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300">
              {activeTab === "search" ? <Search className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wider uppercase text-cyan-100">
                {activeTab === "search" ? "Live Web Search" : "Multi-Agent & Task Automation"}
              </h2>
              <p className="text-xs text-slate-400">
                Fast AI Brain · Google Search Grounding · 3-Agent Task Execution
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

        {/* Mode Tabs */}
        <div className="px-5 pt-3 flex items-center gap-2 border-b border-white/10 pb-3">
          <button
            onClick={() => setActiveTab("multiagent")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer border ${
              activeTab === "multiagent"
                ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Multi-Agent & Automation</span>
          </button>
          <button
            onClick={() => setActiveTab("search")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer border ${
              activeTab === "search"
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                : "bg-slate-900/70 border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Live Web Search</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === "search" ? (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runWebSearch();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Kuch bhi web par live search karein..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 focus:border-cyan-400 text-sm text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={searchLoading || !searchQuery.trim()}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {searchLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>Search</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_SEARCHES.map((q) => (
                  <button
                    key={q}
                    onClick={() => runWebSearch(q)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/50 text-[11px] text-slate-300 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {searchAnswer && (
                <div className="p-4 rounded-xl bg-slate-900/85 border border-cyan-400/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                      Grounded Answer
                    </span>
                    <button
                      onClick={() => onSpeakReply(searchAnswer)}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Voice Reply</span>
                    </button>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">{searchAnswer}</p>

                  {searchSources.length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-400">Live Sources:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {searchSources.map((src) => (
                          <a
                            key={src.url}
                            href={sanitizeNavigationUrl(src.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/10 hover:border-cyan-400/50 flex items-center justify-between gap-2 text-xs text-cyan-200"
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
            </>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runMultiAgent();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={agentGoal}
                  onChange={(e) => setAgentGoal(e.target.value)}
                  placeholder="Apna goal likhein — 3 agents plan, search aur automate karenge..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 focus:border-cyan-400 text-sm text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={agentLoading || !agentGoal.trim()}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {agentLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4" />
                  )}
                  <span>Automate</span>
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {AUTOMATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => runMultiAgent(preset)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/50 text-[11px] text-slate-300 text-left cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {agentSteps.length > 0 && (
                <div className="space-y-3">
                  {/* 3-Agent Pipeline Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {agentSteps.map((step, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-slate-900/85 border border-cyan-500/25 space-y-1"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{step.agent}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-white">{step.action}</div>
                        <p className="text-[11px] text-slate-400 leading-snug">{step.result}</p>
                      </div>
                    ))}
                  </div>

                  {/* Summary + Voice Replay */}
                  {agentSummary && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 flex items-start justify-between gap-3">
                      <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed">
                        {agentSummary}
                      </p>
                      <button
                        onClick={() => onSpeakReply(agentSummary)}
                        className="p-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 cursor-pointer shrink-0"
                        title="Speak Summary"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Automated Tasks & Memory Actions Taken */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {autoTasksAdded.length > 0 && (
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                          <CheckSquare className="w-3.5 h-3.5" />
                          <span>Tasks Auto-Added ({autoTasksAdded.length})</span>
                        </div>
                        <ul className="text-[11px] text-slate-300 space-y-1 list-disc pl-4">
                          {autoTasksAdded.map((t, idx) => (
                            <li key={idx}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {savedMemoryNote && (
                      <div className="p-3 rounded-xl bg-slate-900/80 border border-white/10 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <Database className="w-3.5 h-3.5" />
                          <span>Saved to Memory</span>
                        </div>
                        <p className="text-[11px] text-slate-300">{savedMemoryNote}</p>
                      </div>
                    )}
                  </div>

                  {/* Verified Web Links */}
                  <div className="flex flex-wrap gap-2">
                    {agentSources.map((src) => (
                      <a
                        key={src.url}
                        href={sanitizeNavigationUrl(src.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 rounded-xl bg-slate-900 border border-white/15 hover:border-cyan-400 text-xs text-cyan-200 flex items-center gap-1.5"
                      >
                        <span className="max-w-[180px] truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
