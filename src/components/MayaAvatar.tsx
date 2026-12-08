import React from "react";
import { Sparkles, Mic, Volume2 } from "lucide-react";
import { JarvisEmotion } from "../types";

export type MayaState = "idle" | "listening" | "thinking" | "speaking";

interface MayaAvatarProps {
  state: MayaState;
  size?: "sm" | "md" | "lg" | "xl";
  emotion?: JarvisEmotion;
  onClick?: () => void;
  showStatusBadge?: boolean;
}

export const MayaAvatar: React.FC<MayaAvatarProps> = ({
  state,
  size = "md",
  emotion = "neutral",
  onClick,
  showStatusBadge = false,
}) => {
  const sizeMap = {
    sm: "w-10 h-10",
    md: "w-16 h-16",
    lg: "w-24 h-24",
    xl: "w-36 h-36",
  };

  const getStatusText = () => {
    switch (state) {
      case "listening":
        return "Listening to you...";
      case "thinking":
        return "Jarvis is thinking...";
      case "speaking":
        return "Speaking...";
      default:
        return "Online & Ready";
    }
  };

  const getStatusColor = () => {
    switch (state) {
      case "listening":
        return "bg-rose-500 text-rose-100 ring-rose-400/50";
      case "thinking":
        return "bg-amber-500 text-amber-100 ring-amber-400/50";
      case "speaking":
        return "bg-violet-500 text-violet-100 ring-violet-400/50";
      default:
        return "bg-emerald-500/80 text-emerald-100 ring-emerald-400/40";
    }
  };

  return (
    <div className="flex flex-col items-center select-none">
      <div
        onClick={onClick}
        className={`relative ${sizeMap[size]} flex items-center justify-center cursor-pointer transition-transform duration-300 hover:scale-105 group`}
        title={`J.A.R.V.I.S. (${getStatusText()}) - Click to interact`}
      >
        {/* Outermost ambient glow aura */}
        <div
          className={`absolute inset-0 rounded-full blur-xl transition-all duration-700 ${
            state === "listening"
              ? "bg-gradient-to-r from-rose-500 to-pink-600 opacity-90 scale-125 animate-pulse"
              : state === "thinking"
              ? "bg-gradient-to-r from-amber-400 via-purple-500 to-indigo-500 opacity-90 scale-125 animate-spin duration-1000"
              : state === "speaking"
              ? "bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-400 opacity-80 scale-120 animate-pulse"
              : emotion === "dil" || emotion === "romantic"
              ? "bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400 opacity-75"
              : emotion === "khushi" || emotion === "muskrahat"
              ? "bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 opacity-75"
              : emotion === "ansoo" || emotion === "gham"
              ? "bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-500 opacity-75"
              : "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60 group-hover:opacity-85"
          }`}
        />

        {/* Pulsing ring waves when listening or speaking */}
        {(state === "listening" || state === "speaking") && (
          <div className="absolute inset-0 rounded-full border-2 border-purple-400/60 animate-ping opacity-60" />
        )}

        {/* Outer orbital ring */}
        <div
          className={`absolute -inset-1.5 rounded-full border border-white/20 transition-all duration-500 ${
            state === "thinking"
              ? "animate-spin border-t-amber-400 border-r-purple-400 border-b-rose-400 border-l-transparent duration-700"
              : "border-purple-300/30 group-hover:border-purple-300/60"
          }`}
        />

        {/* Core Jarvis sphere */}
        <div
          className={`relative w-full h-full rounded-full overflow-hidden shadow-2xl flex items-center justify-center p-1 bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-950 border border-white/30 backdrop-blur-md ${
            state === "idle" ? "animate-orb-float" : ""
          }`}
        >
          {/* Inner fluid gradient nebula */}
          <div
            className={`absolute inset-0 rounded-full opacity-85 transition-all duration-700 ${
              state === "listening"
                ? "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-rose-400 via-pink-600 to-indigo-900"
                : state === "thinking"
                ? "bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-amber-300 via-purple-600 to-indigo-950 animate-pulse"
                : state === "speaking"
                ? "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-300 via-violet-600 to-pink-800"
                : "bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-400 via-purple-700 to-slate-900"
            }`}
          />

          {/* Shimmer reflections */}
          <div className="absolute top-1 left-2 w-1/3 h-1/4 rounded-full bg-white/40 blur-xs transform -rotate-30 pointer-events-none" />

          {/* Center icon / indicator */}
          <div className="relative z-10 text-white flex items-center justify-center">
            {state === "listening" ? (
              <Mic className="w-1/2 h-1/2 text-white animate-pulse" />
            ) : state === "thinking" ? (
              <Sparkles className="w-1/2 h-1/2 text-amber-200 animate-spin" />
            ) : state === "speaking" ? (
              <div className="flex items-center space-x-1">
                <span className="w-1 h-3 bg-white rounded-full animate-bounce [animation-delay:0ms]" />
                <span className="w-1 h-5 bg-white rounded-full animate-bounce [animation-delay:150ms]" />
                <span className="w-1 h-3 bg-white rounded-full animate-bounce [animation-delay:300ms]" />
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <span className="font-bold tracking-wider text-[10px] uppercase text-cyan-100 opacity-90 drop-shadow-sm">
                  Jarvis
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-sm mt-0.5" />
              </div>
            )}
          </div>
        </div>

        {/* Small floating activity indicator pip */}
        <span
          className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full ring-2 ring-slate-900 ${
            state === "listening"
              ? "bg-rose-500 animate-ping"
              : state === "thinking"
              ? "bg-amber-400 animate-bounce"
              : state === "speaking"
              ? "bg-violet-400 animate-pulse"
              : "bg-emerald-400"
          }`}
        />
      </div>

      {showStatusBadge && (
        <div className="mt-2 text-center">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 shadow-xs transition-colors ${getStatusColor()}`}
          >
            {state === "listening" && <Mic className="w-3 h-3" />}
            {state === "speaking" && <Volume2 className="w-3 h-3" />}
            {state === "thinking" && <Sparkles className="w-3 h-3" />}
            {state === "idle" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />}
            {getStatusText()}
          </span>
        </div>
      )}
    </div>
  );
};
