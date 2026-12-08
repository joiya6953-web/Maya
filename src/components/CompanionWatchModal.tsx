import React from "react";
import { X, Eye, Sparkles, Volume2, Trash2, ShieldCheck, UserCheck } from "lucide-react";
import { CompanionActivityEntry, CompanionIdentity } from "../types";
import { COMPANION_PROFILES } from "../utils/companionDuo";

interface CompanionWatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCompanion: CompanionIdentity;
  activityLog: CompanionActivityEntry[];
  onSwitchCompanion: (target: CompanionIdentity) => void;
  onSpeakWatchReport: () => void;
  onClearActivityLog: () => void;
}

export const CompanionWatchModal: React.FC<CompanionWatchModalProps> = ({
  isOpen,
  onClose,
  activeCompanion,
  activityLog,
  onSwitchCompanion,
  onSpeakWatchReport,
  onClearActivityLog,
}) => {
  if (!isOpen) return null;

  const jarvisCount = activityLog.filter((e) => e.actor === "jarvis").length;
  const mayaCount = activityLog.filter((e) => e.actor === "maya").length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-cyan-400/35 bg-[#040c15]/95 text-slate-100 shadow-[0_0_50px_rgba(6,182,212,0.22)] overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-cyan-500/12 via-fuchsia-500/10 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 cyber-chamfer-badge bg-cyan-500/15 border border-cyan-400/50 flex items-center justify-center text-cyan-300">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wider uppercase text-slate-100">
                Dual Companion &amp; Mutual Watch
              </h2>
              <p className="text-xs text-slate-400">
                J.A.R.V.I.S. (Male) &amp; M.A.Y.A. (Female) — dono ek dosre ki harkato par nazar rakhte hain
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Two Separate Feature Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(["jarvis", "maya"] as CompanionIdentity[]).map((id) => {
              const profile = COMPANION_PROFILES[id];
              const isActive = activeCompanion === id;
              const isMayaCard = id === "maya";
              const count = isMayaCard ? mayaCount : jarvisCount;

              return (
                <div
                  key={id}
                  className={`p-4 rounded-xl border transition-all ${
                    isActive
                      ? isMayaCard
                        ? "bg-fuchsia-500/12 border-fuchsia-400/70 shadow-[0_0_22px_rgba(232,121,249,0.22)]"
                        : "bg-cyan-500/12 border-cyan-400/70 shadow-[0_0_22px_rgba(34,211,238,0.22)]"
                      : "bg-slate-900/80 border-white/12"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <UserCheck
                        className={`w-4 h-4 ${
                          isMayaCard ? "text-fuchsia-300" : "text-cyan-300"
                        }`}
                      />
                      <span className="text-sm font-bold tracking-wider">
                        {profile.displayName}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                        isActive
                          ? isMayaCard
                            ? "bg-fuchsia-500/25 border-fuchsia-400/50 text-fuchsia-100"
                            : "bg-cyan-500/25 border-cyan-400/50 text-cyan-100"
                          : "bg-slate-800/80 border-white/10 text-slate-300"
                      }`}
                    >
                      {isActive ? "Active On Stage" : `Watching ${profile.watchTargetName}`}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed mb-2">
                    {profile.roleSummary}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3">
                    <span>{profile.voiceLabel}</span>
                    <span>{count} actions logged</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSwitchCompanion(id);
                      onClose();
                    }}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                      isActive
                        ? "bg-white/10 border-white/25 text-white hover:bg-white/15"
                        : isMayaCard
                        ? "bg-fuchsia-500/20 border-fuchsia-400/55 text-fuchsia-100 hover:bg-fuchsia-500/30"
                        : "bg-cyan-500/20 border-cyan-400/55 text-cyan-100 hover:bg-cyan-500/30"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {isActive
                        ? `${profile.shortName} Active`
                        : isMayaCard
                        ? "Maya ko Bhejo (Female Voice)"
                        : "Jarvis ko Bhejo (Male Role)"}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Mutual Observation Feed */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Live Mutual Observation Feed
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSpeakWatchReport}
                  className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-[11px] font-medium text-cyan-100 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Batao Ek Dosre Ki Harkat</span>
                </button>
                {activityLog.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearActivityLog}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-red-500/15 border border-white/10 hover:border-red-400/45 text-[11px] text-slate-300 hover:text-red-200 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {activityLog.length === 0 ? (
              <div className="p-6 rounded-xl border border-white/10 bg-slate-900/60 text-center text-xs text-slate-400">
                Abhi tak koi harkat record nahi hui. &quot;Maya ko bhejo&quot; ya &quot;Jarvis ko bhejo&quot; bol kar ya baat karke dekhein!
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {activityLog.map((entry) => {
                  const isMayaActor = entry.actor === "maya";
                  const timeLabel = new Date(entry.timestamp).toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                  });
                  return (
                    <div
                      key={entry.id}
                      className="p-2.5 rounded-lg border border-white/10 bg-slate-900/75 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                          <span
                            className={
                              isMayaActor ? "text-fuchsia-300" : "text-cyan-300"
                            }
                          >
                            {isMayaActor ? "M.A.Y.A." : "J.A.R.V.I.S."}
                          </span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-300 font-normal">
                            {entry.observer === "maya"
                              ? "Maya ne notice kiya"
                              : "Jarvis ne notice kiya"}
                          </span>
                          {entry.emotion && entry.emotion !== "neutral" && (
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-slate-200">
                              {entry.emotion}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-200 mt-0.5 break-words">
                          {entry.summary}
                        </p>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {timeLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
