import React, { useState } from "react";
import {
  Sun,
  X,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  ListPlus,
  Quote,
  Target,
  Lightbulb,
} from "lucide-react";
import confetti from "canvas-confetti";
import { DailyBriefingData } from "../types";
import { MayaAvatar } from "./MayaAvatar";

interface DailyBriefingModalProps {
  isOpen: boolean;
  onClose: () => void;
  briefing: DailyBriefingData | null;
  isLoading: boolean;
  onRefresh: () => void;
  onAddTasks: (tasks: string[]) => void;
}

export const DailyBriefingModal: React.FC<DailyBriefingModalProps> = ({
  isOpen,
  onClose,
  briefing,
  isLoading,
  onRefresh,
  onAddTasks,
}) => {
  const [added, setAdded] = useState(false);

  if (!isOpen) return null;

  const handleAddAllToTasks = () => {
    if (!briefing) return;
    const items = [...briefing.focusAreas];
    if (briefing.recommendedAction) {
      items.push(briefing.recommendedAction);
    }
    onAddTasks(items);
    setAdded(true);
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
    });
    setTimeout(() => setAdded(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Ambient top banner */}
        <div className="relative px-6 py-6 bg-linear-to-r from-amber-500/15 via-rose-500/15 to-violet-500/15 border-b border-slate-200/60 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <MayaAvatar state={isLoading ? "thinking" : "idle"} size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  J.A.R.V.I.S. Daily Briefing
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  <Sun className="w-3 h-3" /> Today's Focus
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Personalized morning intentions and mental clarity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-full hover:bg-white/50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              title="Regenerate briefing"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-full hover:bg-white/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-4">
              <MayaAvatar state="thinking" size="lg" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300 animate-pulse">
                J.A.R.V.I.S. is curating your personalized daily briefing...
              </p>
            </div>
          ) : briefing ? (
            <>
              {/* Warm Greeting */}
              <div className="p-4 rounded-2xl bg-violet-50 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40">
                <h3 className="text-base font-semibold text-violet-950 dark:text-violet-200">
                  {briefing.greeting}
                </h3>
              </div>

              {/* Thought / Quote of the day */}
              <div className="relative p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 flex gap-3">
                <Quote className="w-5 h-5 text-amber-500 shrink-0 mt-0.5 opacity-80" />
                <p className="text-sm italic text-amber-900 dark:text-amber-200/90 font-serif leading-relaxed">
                  "{briefing.quote}"
                </p>
              </div>

              {/* 3 Core Focus Intentions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-indigo-500" />
                    Today's Priority Focus
                  </h4>
                  <button
                    onClick={handleAddAllToTasks}
                    className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {added ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Added to Tasks!
                      </>
                    ) : (
                      <>
                        <ListPlus className="w-3.5 h-3.5" /> Add Focus to Task Planner
                      </>
                    )}
                  </button>
                </div>

                <div className="grid gap-2">
                  {briefing.focusAreas.map((area, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200"
                    >
                      <span className="w-5 h-5 rounded-full bg-violet-100 dark:bg-violet-900/60 text-violet-600 dark:text-violet-300 text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{area}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Maya's Productivity / Wellness Tip */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h5 className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider mb-0.5">
                    J.A.R.V.I.S. Daily Insight
                  </h5>
                  <p className="text-xs text-emerald-800 dark:text-emerald-200/90 leading-relaxed">
                    {briefing.mayaTip}
                  </p>
                </div>
              </div>

              {/* Recommended Quick Micro-Action */}
              {briefing.recommendedAction && (
                <div className="p-3.5 rounded-xl bg-slate-900 text-white dark:bg-slate-800 border border-slate-700 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-400 uppercase font-semibold">
                        Kickoff micro-action
                      </p>
                      <p className="text-xs font-medium text-slate-100">
                        {briefing.recommendedAction}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-8 text-center text-sm text-slate-500">
              No briefing available right now. Click refresh to generate one.
            </div>
          )}
        </div>

        {/* Modal footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-xl transition-colors cursor-pointer"
          >
            Ready for Today
          </button>
        </div>
      </div>
    </div>
  );
};
