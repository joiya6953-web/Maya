import React, { useState } from "react";
import {
  Database,
  Plus,
  Trash2,
  X,
  Brain,
  Sparkles,
  Heart,
  Target,
  Briefcase,
  Lightbulb,
} from "lucide-react";
import { MemoryItem } from "../types";

interface MemoryBankModalProps {
  isOpen: boolean;
  onClose: () => void;
  memories: MemoryItem[];
  onAddMemory: (content: string, category: MemoryItem["category"]) => void;
  onDeleteMemory: (id: string) => void;
}

export const MemoryBankModal: React.FC<MemoryBankModalProps> = ({
  isOpen,
  onClose,
  memories,
  onAddMemory,
  onDeleteMemory,
}) => {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<MemoryItem["category"]>("preference");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onAddMemory(content.trim(), category);
    setContent("");
  };

  const categoryIcons = {
    preference: Heart,
    goal: Target,
    work: Briefcase,
    fact: Lightbulb,
  };

  const categoryLabels = {
    preference: "Preference",
    goal: "Goal",
    work: "Work & Projects",
    fact: "Personal Context",
  };

  const categoryColors = {
    preference: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-900/40",
    goal: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900/40",
    work: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900/40",
    fact: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-900/40",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  J.A.R.V.I.S. Memory Bank
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300">
                  {memories.length} Stored Insights
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Facts and preferences J.A.R.V.I.S. remembers to tailor answers to you
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative info banner */}
        <div className="px-6 py-3 bg-purple-50/60 dark:bg-purple-950/20 border-b border-purple-100 dark:border-purple-900/30 flex items-center gap-2.5 text-xs text-purple-900 dark:text-purple-300">
          <Sparkles className="w-4 h-4 shrink-0 text-purple-500" />
          <span>
            These memories are automatically injected into J.A.R.V.I.S. context prompt. You can save insights
            from any chat response or add custom ones below.
          </span>
        </div>

        {/* Add Memory Form */}
        <form onSubmit={handleSubmit} className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40">
          <div className="flex flex-col gap-2.5">
            <input
              type="text"
              placeholder="e.g., 'I prefer concise answers with practical code examples' or 'Currently training for a 10K marathon'"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-hidden focus:border-violet-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(["preference", "goal", "work", "fact"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                      category === cat
                        ? "bg-purple-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900"
                    }`}
                  >
                    {categoryLabels[cat]}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!content.trim()}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save to J.A.R.V.I.S. Memory</span>
              </button>
            </div>
          </div>
        </form>

        {/* Memory Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {memories.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              <Database className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
              <p>J.A.R.V.I.S. memory is currently empty.</p>
              <p className="text-xs text-slate-400 mt-1">
                Add your favorite tools, work goals, or communication preferences so J.A.R.V.I.S. can adapt to you!
              </p>
            </div>
          ) : (
            memories.map((mem) => {
              const Icon = categoryIcons[mem.category] || Lightbulb;
              const colorClass = categoryColors[mem.category] || categoryColors.preference;

              return (
                <div
                  key={mem.id}
                  className="group flex items-start justify-between p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 hover:border-purple-300 transition-all"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0 pr-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${colorClass} shrink-0 mt-0.5`}
                    >
                      <Icon className="w-3 h-3" />
                      {categoryLabels[mem.category]}
                    </span>
                    <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                      {mem.content}
                    </p>
                  </div>

                  <button
                    onClick={() => onDeleteMemory(mem.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors opacity-80 group-hover:opacity-100 cursor-pointer"
                    title="Remove fact"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs text-slate-500">
          <span>Persisted in local memory for this browser</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg font-medium transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
