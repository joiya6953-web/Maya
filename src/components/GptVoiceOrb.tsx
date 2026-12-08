import React, { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { MayaState } from "./MayaAvatar";
import { CompanionIdentity, JarvisEmotion } from "../types";
import { JARVIS_EMOTION_CONFIGS } from "../utils/jarvisEmotions";

interface GptVoiceOrbProps {
  state: MayaState;
  isListening: boolean;
  isSpeaking: boolean;
  isInnocentNotice?: boolean;
  emotion?: JarvisEmotion;
  companion?: CompanionIdentity;
  onToggleVoice: () => void;
  liveTranscript?: string;
  assistantReply?: string;
  currentVoiceStyle?: string;
  onQuickVoiceChange?: () => void;
  engineTheme?: "cyan" | "emerald" | "violet" | "rose" | "amber";
}

interface ActionBurst {
  id: number;
  x?: number;
  y?: number;
  tint: "cyan" | "rose" | "amber";
}

export const GptVoiceOrb: React.FC<GptVoiceOrbProps> = ({
  state,
  isListening,
  isSpeaking,
  isInnocentNotice = false,
  emotion = "neutral",
  companion = "jarvis",
  onToggleVoice,
  engineTheme = "cyan",
}) => {
  const [rotation, setRotation] = useState(0);
  const [pulse, setPulse] = useState(1);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0, energy: 0 });
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [actionBursts, setActionBursts] = useState<ActionBurst[]>([]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const targetPointerRef = useRef({ nx: 0, ny: 0, energy: 0, lastBurstTs: 0 });
  const smoothTiltRef = useRef({ rx: 0, ry: 0, px: 0, py: 0, energy: 0 });
  const prevStateRef = useRef<MayaState>(state);

  const spawnBurst = useCallback((x?: number, y?: number, tint: ActionBurst["tint"] = "cyan") => {
    const id = Date.now() + Math.random();
    setActionBursts((prev) => [...prev.slice(-4), { id, x, y, tint }]);
    window.setTimeout(() => {
      setActionBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
  }, []);

  const isMaya = companion === "maya";
  const showInnocentNotice = isMaya && isInnocentNotice;

  // Trigger a clean kinetic light wave whenever companion transitions between active states
  useEffect(() => {
    if (prevStateRef.current !== state) {
      prevStateRef.current = state;
      targetPointerRef.current.energy = Math.min(1, targetPointerRef.current.energy + 0.75);
      const tint: ActionBurst["tint"] = showInnocentNotice
        ? "rose"
        : state === "thinking"
        ? "amber"
        : "cyan";
      spawnBurst(undefined, undefined, tint);
    }
  }, [state, showInnocentNotice, spawnBurst]);

  // Smooth rotation, breathing, and fluid 60fps pointer/touch tilt interpolation
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const delta = Math.min(0.05, (currentTime - lastTime) / 1000);
      lastTime = currentTime;

      const energyBoost = smoothTiltRef.current.energy * 1.4;
      const speedMultiplier =
        (isSpeaking ? 2.5 : isListening ? 1.8 : state === "thinking" ? 3.0 : 0.8) + energyBoost;
      setRotation((prev) => (prev + delta * 24 * speedMultiplier) % 360);

      // Subtle breathing frequency amplified gently by movement energy
      const freq = isSpeaking ? 6 : isListening ? 4 : 2;
      const amp = (isSpeaking ? 0.08 : isListening ? 0.05 : 0.02) + smoothTiltRef.current.energy * 0.025;
      setPulse(1 + Math.sin(currentTime * 0.003 * freq) * amp);

      // Smoothly interpolate holographic tilt & parallax toward target pointer/touch
      const target = targetPointerRef.current;
      target.energy = Math.max(0, target.energy - delta * 1.25);

      const s = smoothTiltRef.current;
      const lerp = 1 - Math.exp(-delta * 10);
      s.rx += (target.ny * -10 - s.rx) * lerp;
      s.ry += (target.nx * 10 - s.ry) * lerp;
      s.px += (target.nx * 18 - s.px) * lerp;
      s.py += (target.ny * 18 - s.py) * lerp;
      s.energy += (target.energy - s.energy) * lerp;

      setTilt({
        rx: s.rx,
        ry: s.ry,
        px: s.px,
        py: s.py,
        energy: s.energy,
      });

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [state, isListening, isSpeaking]);

  const handleStagePointerMove = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;

      const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
      const dx = nx - targetPointerRef.current.nx;
      const dy = ny - targetPointerRef.current.ny;
      const velocity = Math.hypot(dx, dy);

      targetPointerRef.current.nx = nx;
      targetPointerRef.current.ny = ny;
      targetPointerRef.current.energy = Math.min(1, targetPointerRef.current.energy + velocity * 1.8);

      setPointerPos({ x: clientX - rect.left, y: clientY - rect.top, active: true });

      const now = performance.now();
      if (velocity > 0.14 && now - targetPointerRef.current.lastBurstTs > 320) {
        targetPointerRef.current.lastBurstTs = now;
        spawnBurst(
          clientX - rect.left,
          clientY - rect.top,
          showInnocentNotice ? "rose" : state === "thinking" ? "amber" : "cyan"
        );
      }
    },
    [showInnocentNotice, spawnBurst, state]
  );

  const handleStageLeave = useCallback(() => {
    targetPointerRef.current.nx = 0;
    targetPointerRef.current.ny = 0;
    setPointerPos((prev) => ({ ...prev, active: false }));
  }, []);

  // Generate 12 Arc Reactor Power Coils
  const coils = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => {
      const angle = (i * 360) / 12;
      return { id: i, angle };
    });
  }, []);

  // Generate 60 Outer Holographic Ticks
  const outerTicks = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => {
      const angle = (i * 360) / 60;
      const isMajor = i % 5 === 0;
      return { id: i, angle, isMajor };
    });
  }, []);

  // Generate 16 Dynamic Audio Frequency Rays for speaking/listening
  const audioRays = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => {
      const angle = (i * 360) / 24;
      return { id: i, angle };
    });
  }, []);

  const effectiveEmotion: JarvisEmotion = isMaya
    ? emotion !== "neutral"
      ? emotion
      : showInnocentNotice
      ? "dil"
      : "neutral"
    : "neutral";
  const emotionConfig = JARVIS_EMOTION_CONFIGS[effectiveEmotion];

  const getCoreColorTheme = () => {
    if (state === "thinking") {
      return {
        glow: "rgba(245, 158, 11, 0.75)",
        ambient: "bg-amber-500/25",
        ringColor: "#f59e0b",
        accentColor: "#fbbf24",
        coreGlow: "shadow-[0_0_120px_rgba(245,158,11,0.85)]",
        label: "PROCESSING",
      };
    }

    if (effectiveEmotion !== "neutral") {
      return {
        glow: emotionConfig.glowRgba,
        ambient:
          effectiveEmotion === "dil" || effectiveEmotion === "romantic"
            ? "bg-rose-500/25"
            : effectiveEmotion === "khushi"
            ? "bg-emerald-500/25"
            : effectiveEmotion === "gham"
            ? "bg-indigo-500/25"
            : "bg-sky-500/25",
        ringColor: emotionConfig.accentHex,
        accentColor: emotionConfig.brightHex,
        coreGlow:
          effectiveEmotion === "dil" || effectiveEmotion === "romantic"
            ? "shadow-[0_0_130px_rgba(244,63,94,0.75)]"
            : effectiveEmotion === "khushi"
            ? "shadow-[0_0_130px_rgba(16,185,129,0.75)]"
            : "shadow-[0_0_125px_rgba(56,189,248,0.75)]",
        label: emotionConfig.label.toUpperCase(),
      };
    }

    const themeMap = {
      cyan: {
        glow: state === "speaking" ? "rgba(14, 165, 233, 0.9)" : state === "listening" ? "rgba(6, 182, 212, 0.75)" : "rgba(6, 182, 212, 0.5)",
        ambient: state === "speaking" ? "bg-sky-500/30" : "bg-cyan-500/25",
        ringColor: state === "speaking" ? "#0ea5e9" : "#06b6d4",
        accentColor: state === "speaking" ? "#67e8f9" : "#22d3ee",
        coreGlow: state === "speaking" ? "shadow-[0_0_140px_rgba(56,189,248,0.95)]" : "shadow-[0_0_110px_rgba(6,182,212,0.75)]",
      },
      emerald: {
        glow: "rgba(16, 185, 129, 0.85)",
        ambient: "bg-emerald-500/25",
        ringColor: "#10b981",
        accentColor: "#34d399",
        coreGlow: "shadow-[0_0_125px_rgba(16,185,129,0.85)]",
      },
      violet: {
        glow: "rgba(139, 92, 246, 0.85)",
        ambient: "bg-violet-500/25",
        ringColor: "#8b5cf6",
        accentColor: "#c4b5fd",
        coreGlow: "shadow-[0_0_125px_rgba(139,92,246,0.85)]",
      },
      rose: {
        glow: "rgba(244, 63, 94, 0.85)",
        ambient: "bg-rose-500/25",
        ringColor: "#f43f5e",
        accentColor: "#fda4af",
        coreGlow: "shadow-[0_0_125px_rgba(244,63,94,0.85)]",
      },
      amber: {
        glow: "rgba(245, 158, 11, 0.85)",
        ambient: "bg-amber-500/25",
        ringColor: "#f59e0b",
        accentColor: "#fcd34d",
        coreGlow: "shadow-[0_0_125px_rgba(245,158,11,0.85)]",
      },
    } as const;

    if (effectiveEmotion === "neutral" && companion === "maya") {
      return {
        glow: state === "speaking" ? "rgba(232, 121, 249, 0.88)" : "rgba(192, 132, 252, 0.7)",
        ambient: "bg-fuchsia-500/25",
        ringColor: "#e879f9",
        accentColor: "#f5d0fe",
        coreGlow: "shadow-[0_0_130px_rgba(232,121,249,0.78)]",
        label: "M.A.Y.A.",
      };
    }

    const picked = themeMap[engineTheme] || themeMap.cyan;
    return {
      ...picked,
      label: state === "speaking" ? "TRANSMITTING" : state === "listening" ? "LISTENING" : "ONLINE",
    };
  };

  const theme = getCoreColorTheme();

  return (
    <div
      ref={containerRef}
      onPointerMove={(e) => handleStagePointerMove(e.clientX, e.clientY)}
      onPointerDown={(e) => {
        handleStagePointerMove(e.clientX, e.clientY);
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          spawnBurst(
            e.clientX - rect.left,
            e.clientY - rect.top,
            showInnocentNotice ? "rose" : state === "thinking" ? "amber" : "cyan"
          );
        }
      }}
      onPointerLeave={handleStageLeave}
      className="relative w-full h-full flex flex-col items-center justify-center select-none overflow-visible bg-transparent touch-manipulation"
    >
      {/* Background Deep Space, High-Agent Structural Architecture & Passing Linear Lines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Soft radial aura tracking pointer subtly */}
        <div
          className={`absolute top-1/2 left-1/2 w-[700px] h-[700px] rounded-full blur-[170px] opacity-40 transition-colors duration-1000 ${theme.ambient}`}
          style={{
            transform: `translate3d(calc(-50% + ${tilt.px * 1.4}px), calc(-50% + ${tilt.py * 1.4}px), 0)`,
          }}
        />
        {/* Subtle holographic cyan coordinate grid */}
        <div className="absolute inset-0 bg-[radial-gradient(#00f3ff0d_1px,transparent_1px)] [background-size:32px_32px] opacity-85" />

        {/* Kinetic Pointer/Touch Tracking Reticle Aura */}
        {pointerPos.active && (
          <div
            className="absolute top-0 left-0 w-44 h-44 rounded-full pointer-events-none transition-opacity duration-300"
            style={{
              transform: `translate3d(${pointerPos.x - 88}px, ${pointerPos.y - 88}px, 0) scale(${
                0.85 + tilt.energy * 0.35
              })`,
              background: showInnocentNotice
                ? "radial-gradient(circle, rgba(244,114,182,0.22) 0%, rgba(244,114,182,0.04) 55%, transparent 75%)"
                : "radial-gradient(circle, rgba(34,211,238,0.2) 0%, rgba(56,189,248,0.04) 55%, transparent 75%)",
            }}
          />
        )}

        {/* Kinetic Expanding Light Ripples on Every Swift Movement, Tap, or Action */}
        {actionBursts.map((burst) => {
          const borderColor =
            burst.tint === "rose"
              ? "border-rose-400/70 shadow-[0_0_24px_rgba(244,114,182,0.45)]"
              : burst.tint === "amber"
              ? "border-amber-400/70 shadow-[0_0_24px_rgba(245,158,11,0.45)]"
              : "border-cyan-300/70 shadow-[0_0_24px_rgba(34,211,238,0.45)]";
          const isLocalized = typeof burst.x === "number" && typeof burst.y === "number";
          return (
            <div
              key={burst.id}
              className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2"
              style={
                isLocalized
                  ? { left: `${burst.x}px`, top: `${burst.y}px` }
                  : { left: "50%", top: "50%" }
              }
            >
              <div
                className={`rounded-full border animate-kinetic-ripple ${borderColor} ${
                  isLocalized ? "w-28 h-28" : "w-72 h-72 sm:w-96 sm:h-96"
                }`}
              />
            </div>
          );
        })}

        {/* HIGH-AGENT ARCHITECTURAL STRUCTURAL WIREFRAME (Subtle Depth Parallax) */}
        <svg
          className="absolute inset-0 w-full h-full opacity-55 will-change-transform"
          style={{
            transform: `translate3d(${tilt.px * -0.55}px, ${tilt.py * -0.55}px, 0) scale(1.03)`,
          }}
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <defs>
            <linearGradient id="structRailGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
              <stop offset="50%" stopColor={showInnocentNotice ? "#f472b6" : "#22d3ee"} stopOpacity="0.45" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="structVertGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0" />
              <stop offset="50%" stopColor={showInnocentNotice ? "#f472b6" : "#38bdf8"} stopOpacity="0.42" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* High-Agent Open Axial Frame (Unboxed) */}

          {/* Primary Cross-Axis Structural Conduits Passing Through J.A.R.V.I.S. Core (600, 400) */}
          <line x1="0" y1="400" x2="1200" y2="400" stroke="url(#structRailGrad)" strokeWidth="1.2" />
          <line x1="600" y1="0" x2="600" y2="800" stroke="url(#structVertGrad)" strokeWidth="1.2" />
          <line x1="0" y1="364" x2="1200" y2="364" stroke="rgba(34, 211, 238, 0.12)" strokeWidth="1" />
          <line x1="0" y1="436" x2="1200" y2="436" stroke="rgba(34, 211, 238, 0.12)" strokeWidth="1" />
          <line x1="564" y1="0" x2="564" y2="800" stroke="rgba(34, 211, 238, 0.12)" strokeWidth="1" />
          <line x1="636" y1="0" x2="636" y2="800" stroke="rgba(34, 211, 238, 0.12)" strokeWidth="1" />

          {/* Diagonal Structural Lattice Vector Beams Passing Center */}
          <line x1="120" y1="0" x2="1080" y2="800" stroke="rgba(6, 182, 212, 0.14)" strokeWidth="1" />
          <line x1="1080" y1="0" x2="120" y2="800" stroke="rgba(6, 182, 212, 0.14)" strokeWidth="1" />

          {/* Passing Dashed Energy Stream Lines Inside Structural Conduits */}
          <line
            x1="0"
            y1="400"
            x2="1200"
            y2="400"
            stroke={showInnocentNotice ? "#f472b6" : "#67e8f9"}
            strokeWidth="1.5"
            strokeDasharray="24 96"
            className="animate-jarvis-dash-flow"
            opacity="0.72"
          />
          <line
            x1="1200"
            y1="364"
            x2="0"
            y2="364"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="18 110"
            className="animate-jarvis-dash-flow"
            opacity="0.55"
          />
          <line
            x1="600"
            y1="0"
            x2="600"
            y2="800"
            stroke={showInnocentNotice ? "#f472b6" : "#22d3ee"}
            strokeWidth="1.5"
            strokeDasharray="20 90"
            className="animate-jarvis-dash-flow"
            opacity="0.65"
          />
          <line
            x1="120"
            y1="0"
            x2="1080"
            y2="800"
            stroke="#67e8f9"
            strokeWidth="1.2"
            strokeDasharray="22 120"
            className="animate-jarvis-dash-flow"
            opacity="0.5"
          />
          <line
            x1="1080"
            y1="0"
            x2="120"
            y2="800"
            stroke="#38bdf8"
            strokeWidth="1.2"
            strokeDasharray="22 120"
            className="animate-jarvis-dash-flow"
            opacity="0.5"
          />

          {/* Orbital High-Agent Architecture Concentric Structural Rings */}
          <circle cx="600" cy="400" r="275" stroke="rgba(6, 182, 212, 0.16)" strokeWidth="1" strokeDasharray="8 6" />
          <circle cx="600" cy="400" r="345" stroke="rgba(56, 189, 248, 0.12)" strokeWidth="1" />
          <polygon
            points="600,72 928,400 600,728 272,400"
            stroke="rgba(34, 211, 238, 0.15)"
            strokeWidth="1"
          />

          {/* Four Quadrant Structural Corner Anchors */}
          <path d="M 76 112 L 76 76 L 112 76" stroke="rgba(103, 232, 249, 0.45)" strokeWidth="1.5" />
          <path d="M 1088 76 L 1124 76 L 1124 112" stroke="rgba(103, 232, 249, 0.45)" strokeWidth="1.5" />
          <path d="M 76 688 L 76 724 L 112 724" stroke="rgba(103, 232, 249, 0.45)" strokeWidth="1.5" />
          <path d="M 1088 724 L 1124 724 L 1124 688" stroke="rgba(103, 232, 249, 0.45)" strokeWidth="1.5" />
        </svg>

        {/* LINEAR ENERGY LINES ACTIVELY PASSING THROUGH THE J.A.R.V.I.S. CENTER AXIS */}
        <div
          className="absolute top-1/2 left-0 w-44 sm:w-64 h-[1.5px] -translate-y-1/2 animate-jarvis-pass-right"
          style={{
            background: showInnocentNotice
              ? "linear-gradient(90deg, transparent, #f472b6, #ffffff, transparent)"
              : "linear-gradient(90deg, transparent, #06b6d4, #a5f3fc, transparent)",
            animationDuration: isSpeaking || isListening ? "2.1s" : "3.2s",
          }}
        />
        <div
          className="absolute top-[calc(50%-34px)] left-0 w-32 sm:w-48 h-px animate-jarvis-pass-left"
          style={{
            background: "linear-gradient(90deg, transparent, #38bdf8, transparent)",
            animationDuration: isSpeaking || isListening ? "2.5s" : "3.8s",
          }}
        />
        <div
          className="absolute top-[calc(50%+34px)] left-0 w-36 sm:w-52 h-px animate-jarvis-pass-right"
          style={{
            background: "linear-gradient(90deg, transparent, #22d3ee, transparent)",
            animationDelay: "1.1s",
            animationDuration: isSpeaking || isListening ? "2.4s" : "3.6s",
          }}
        />
        <div
          className="absolute left-1/2 top-0 w-[1.5px] h-36 sm:h-52 -translate-x-1/2 animate-jarvis-pass-down"
          style={{
            background: showInnocentNotice
              ? "linear-gradient(180deg, transparent, #f472b6, #ffffff, transparent)"
              : "linear-gradient(180deg, transparent, #06b6d4, #e0f2fe, transparent)",
            animationDuration: isSpeaking || isListening ? "2.7s" : "4.1s",
          }}
        />
        <div
          className="absolute left-[calc(50%-34px)] top-0 w-px h-28 sm:h-40 animate-jarvis-pass-up"
          style={{
            background: "linear-gradient(180deg, transparent, #38bdf8, transparent)",
            animationDuration: isSpeaking || isListening ? "3.0s" : "4.6s",
          }}
        />
      </div>

      {/* THE JARVIS HOLOGRAPHIC ARC REACTOR CORE + PASSING LINEAR STRUCTURE (3D Kinetic Tilt) */}
      <div className="relative z-20 flex flex-col items-center justify-center">
        <div
          onClick={() => {
            targetPointerRef.current.energy = 1;
            spawnBurst(undefined, undefined, showInnocentNotice ? "rose" : "cyan");
            onToggleVoice();
          }}
          className="relative w-76 h-76 sm:w-88 sm:h-88 md:w-[420px] md:h-[420px] flex items-center justify-center cursor-pointer group transition-transform duration-200 active:scale-95 will-change-transform"
          style={{
            transform: `perspective(1100px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(
              2
            )}deg) scale(${(pulse + tilt.energy * 0.035).toFixed(4)})`,
          }}
          title={isMaya ? "M.A.Y.A." : "J.A.R.V.I.S."}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              targetPointerRef.current.energy = 1;
              spawnBurst(undefined, undefined, showInnocentNotice ? "rose" : "cyan");
              onToggleVoice();
            }
          }}
        >
          {/* Outermost Concentric Holographic Shockwaves & Multi-Layer Ripples (Pulsing during voice activity) */}
          {(isListening || isSpeaking) && (
            <>
              <div
                className="absolute inset-0 rounded-full border border-cyan-400/50 animate-ping opacity-45"
                style={{ animationDuration: isSpeaking ? "1.4s" : "1.8s" }}
              />
              <div
                className="absolute -inset-8 rounded-full border border-cyan-300/35 animate-pulse opacity-50"
                style={{ animationDuration: "1.6s" }}
              />
              <div
                className="absolute -inset-16 rounded-full border border-dashed border-sky-400/30 animate-spin opacity-45"
                style={{ animationDuration: "14s" }}
              />
              <div
                className="absolute -inset-24 rounded-full border border-cyan-400/20 animate-pulse opacity-35"
                style={{ animationDuration: "2.2s" }}
              />
              {isListening && (
                <div
                  className="absolute -inset-32 rounded-full border border-dotted border-cyan-300/25 animate-spin opacity-40"
                  style={{ animationDuration: "20s", animationDirection: "reverse" }}
                />
              )}
            </>
          )}

          {/* Soft Innocent Rose-Blossom Halo when Maya notices or cares for the user */}
          {showInnocentNotice && (
            <div
              className="absolute -inset-10 rounded-full border-2 border-rose-300/60 bg-rose-400/15 blur-xl animate-pulse pointer-events-none"
              style={{ animationDuration: "2.2s" }}
            />
          )}

          {/* Core Ambient Glow Aura */}
          <div
            className={`absolute -inset-4 rounded-full blur-3xl opacity-75 group-hover:opacity-95 transition-all duration-700 ${
              showInnocentNotice ? "shadow-[0_0_140px_rgba(244,114,182,0.85)]" : theme.coreGlow
            }`}
            style={{
              backgroundColor: showInnocentNotice ? "rgba(244, 114, 182, 0.72)" : theme.glow,
            }}
          />

          {/* SVG HOLOGRAPHIC ROTATING TECH RINGS & HIGH-AGENT LINEAR STRUCTURE */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 400 400"
            fill="none"
          >
            <defs>
              <linearGradient id="jarvisCyanGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.8" />
              </linearGradient>
              <linearGradient id="jarvisAmberGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#d97706" stopOpacity="0.85" />
              </linearGradient>
              <linearGradient id="listeningSweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
              </linearGradient>
              <filter id="neonBlur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* HIGH-AGENT STRUCTURAL HEXAGON & LINEAR PASSING BUS LINES INSIDE J.A.R.V.I.S. */}
            <g transform="translate(200, 200)">
              {/* Octagonal / Hexagonal High-Agent Frame */}
              <polygon
                points="0,-195 138,-138 195,0 138,138 0,195 -138,138 -195,0 -138,-138"
                stroke="rgba(56, 189, 248, 0.25)"
                strokeWidth="1"
              />
              {/* 4 Linear Energy Beams Passing Straight Through Core Center */}
              <line
                x1="-198"
                y1="0"
                x2="198"
                y2="0"
                stroke={showInnocentNotice ? "#f472b6" : theme.accentColor}
                strokeWidth="1.2"
                strokeDasharray="22 38"
                className="animate-jarvis-dash-flow"
                opacity="0.65"
              />
              <line
                x1="0"
                y1="-198"
                x2="0"
                y2="198"
                stroke={showInnocentNotice ? "#f472b6" : theme.accentColor}
                strokeWidth="1.2"
                strokeDasharray="22 38"
                className="animate-jarvis-dash-flow"
                opacity="0.65"
              />
              <line
                x1="-140"
                y1="-140"
                x2="140"
                y2="140"
                stroke="#67e8f9"
                strokeWidth="1"
                strokeDasharray="16 44"
                className="animate-jarvis-dash-flow"
                opacity="0.48"
              />
              <line
                x1="140"
                y1="-140"
                x2="-140"
                y2="140"
                stroke="#67e8f9"
                strokeWidth="1"
                strokeDasharray="16 44"
                className="animate-jarvis-dash-flow"
                opacity="0.48"
              />
            </g>

            {/* LISTENING HUD LAYER A: Rotating Sonar Radar Sweep & Outer Telemetry Arc */}
            {isListening && (
              <g transform={`translate(200, 200) rotate(${rotation * 2.2})`}>
                <path
                  d="M 0 0 L 0 -184 A 184 184 0 0 1 130 -130 Z"
                  fill="url(#listeningSweepGrad)"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="184"
                  stroke="#67e8f9"
                  strokeWidth="1.5"
                  strokeDasharray="10 18 4 18"
                  strokeOpacity="0.7"
                />
              </g>
            )}

            {/* RING 1: Outermost Degree Tick Marks (Static Outer Compass) */}
            <g transform="translate(200, 200)">
              {outerTicks.map((tick) => (
                <line
                  key={tick.id}
                  x1="0"
                  y1={tick.isMajor ? "-192" : "-190"}
                  x2="0"
                  y2={tick.isMajor ? "-182" : "-186"}
                  stroke={tick.isMajor ? theme.accentColor : "rgba(103, 232, 249, 0.35)"}
                  strokeWidth={tick.isMajor ? "2" : "1"}
                  transform={`rotate(${tick.angle})`}
                />
              ))}
            </g>

            {/* RING 2: Outer Rotating Segmented HUD Arc (Clockwise) */}
            <g transform={`translate(200, 200) rotate(${rotation})`}>
              <circle
                cx="0"
                cy="0"
                r="176"
                stroke={theme.accentColor}
                strokeWidth="2"
                strokeDasharray="60 30 15 30 120 40"
                strokeOpacity="0.75"
              />
              <circle
                cx="0"
                cy="0"
                r="172"
                stroke="rgba(255, 255, 255, 0.2)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              {/* Four Quadrant Tech Nodes */}
              {[0, 90, 180, 270].map((deg) => (
                <g key={deg} transform={`rotate(${deg})`}>
                  <rect
                    x="-6"
                    y="-179"
                    width="12"
                    height="6"
                    fill={theme.accentColor}
                    rx="1"
                  />
                </g>
              ))}
            </g>

            {/* LISTENING HUD LAYER B: Counter-Rotating Acoustic Lattice Ring */}
            {isListening && (
              <g transform={`translate(200, 200) rotate(${-rotation * 1.9})`}>
                <circle
                  cx="0"
                  cy="0"
                  r="165"
                  stroke="#22d3ee"
                  strokeWidth="2"
                  strokeDasharray="28 14 8 14"
                  strokeOpacity="0.8"
                  filter="url(#neonBlur)"
                />
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <circle
                    key={deg}
                    cx="0"
                    cy="-165"
                    r="3.2"
                    fill="#a5f3fc"
                    transform={`rotate(${deg})`}
                  />
                ))}
              </g>
            )}

            {/* RING 3: Counter-Rotating Mechanical Notched Ring */}
            <g transform={`translate(200, 200) rotate(${-rotation * 1.4})`}>
              <circle
                cx="0"
                cy="0"
                r="158"
                stroke="rgba(6, 182, 212, 0.45)"
                strokeWidth="3"
                strokeDasharray="18 12 40 16 80 20"
              />
              <circle
                cx="0"
                cy="0"
                r="152"
                stroke="rgba(255, 255, 255, 0.35)"
                strokeWidth="1"
                strokeDasharray="2 6"
              />
            </g>

            {/* RING 4: 12 Arc Reactor Power Coils (Electromagnetic Cores) */}
            <g transform="translate(200, 200)">
              {/* Middle track ring */}
              <circle
                cx="0"
                cy="0"
                r="134"
                stroke="rgba(6, 182, 212, 0.55)"
                strokeWidth="2.5"
                filter="url(#neonBlur)"
              />
              {coils.map((c) => {
                const isActive = isSpeaking || isListening;
                return (
                  <g key={c.id} transform={`rotate(${c.angle})`}>
                    {/* Coil Base block */}
                    <rect
                      x="-10"
                      y="-144"
                      width="20"
                      height="18"
                      rx="3"
                      fill={isActive ? "#0284c7" : "#0f172a"}
                      stroke={theme.accentColor}
                      strokeWidth="1.5"
                      opacity="0.9"
                    />
                    {/* Inner glowing filament copper/cyan coil windings */}
                    <line
                      x1="-7"
                      y1="-139"
                      x2="7"
                      y2="-139"
                      stroke={theme.accentColor}
                      strokeWidth="2"
                    />
                    <line
                      x1="-7"
                      y1="-135"
                      x2="7"
                      y2="-135"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="-7"
                      y1="-131"
                      x2="7"
                      y2="-131"
                      stroke={theme.accentColor}
                      strokeWidth="2"
                    />
                  </g>
                );
              })}
            </g>

            {/* RING 5: Dynamic Audio Frequency Bars (Radiating outward when Maya listens OR speaks) */}
            {(isSpeaking || isListening) && (
              <g transform="translate(200, 200)">
                {audioRays.map((ray, idx) => {
                  const barLength = isSpeaking
                    ? 12 + ((idx * 7 + Math.floor(rotation * 2)) % 22)
                    : 8 + ((idx * 5 + Math.floor(rotation * 1.6)) % 16);
                  return (
                    <line
                      key={ray.id}
                      x1="0"
                      y1="-115"
                      x2="0"
                      y2={-115 - barLength}
                      stroke={theme.accentColor}
                      strokeWidth={isListening ? "2" : "2.5"}
                      strokeLinecap="round"
                      transform={`rotate(${ray.angle})`}
                      opacity={isListening ? "0.78" : "0.85"}
                    />
                  );
                })}
              </g>
            )}

            {/* RING 6: Inner Rotating Gear & Gyroscope */}
            <g transform={`translate(200, 200) rotate(${rotation * 0.8})`}>
              <circle
                cx="0"
                cy="0"
                r="104"
                stroke={theme.accentColor}
                strokeWidth="1.5"
                strokeDasharray="24 16 12 16"
              />
              <circle
                cx="0"
                cy="0"
                r="96"
                stroke="rgba(255, 255, 255, 0.3)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
            </g>

            {/* LISTENING HUD LAYER C: Inner Precision Sensor Ring */}
            {isListening && (
              <g transform={`translate(200, 200) rotate(${-rotation * 2.4})`}>
                <circle
                  cx="0"
                  cy="0"
                  r="88"
                  stroke="#67e8f9"
                  strokeWidth="1.5"
                  strokeDasharray="12 10 3 10"
                  strokeOpacity="0.85"
                />
              </g>
            )}

            {/* Triangular or Geometric Arc Reticle Inscription */}
            <g transform={`translate(200, 200) rotate(${-rotation * 0.5})`}>
              <polygon
                points="0,-82 71,41 -71,41"
                fill="none"
                stroke="rgba(6, 182, 212, 0.45)"
                strokeWidth="1.5"
              />
              <polygon
                points="0,82 -71,-41 71,-41"
                fill="none"
                stroke="rgba(6, 182, 212, 0.25)"
                strokeWidth="1"
              />
            </g>
          </svg>

          {/* INNER CORE CONTAINER: ARC REACTOR EYE */}
          <div className="relative w-44 h-44 sm:w-52 sm:h-52 md:w-56 md:h-56 rounded-full overflow-hidden bg-slate-950/95 border-2 border-cyan-400/60 shadow-[inset_0_0_50px_rgba(6,182,212,0.6)] flex items-center justify-center backdrop-blur-3xl">
            {/* Plasma Energy Fluid Mesh */}
            <div
              className={`absolute inset-0 rounded-full transition-all duration-700 ${
                isListening
                  ? "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-400 via-sky-600/70 to-slate-950 scale-110"
                  : isSpeaking
                  ? "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-sky-300 via-cyan-500/80 to-slate-950 scale-115"
                  : state === "thinking"
                  ? "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-300 via-amber-600/70 to-slate-950 scale-110"
                  : "bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-cyan-500/60 via-blue-900/40 to-slate-950"
              }`}
            />

            {/* Inner Mechanical Reactor Iris */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center">
              {state === "thinking" ? (
                /* Classic J.A.R.V.I.S. Processing Core: Spinning Arc Reactor Iris (No Brain) */
                <div className="relative flex items-center justify-center w-32 h-32">
                  <div
                    className="w-28 h-28 rounded-full border-2 border-dashed border-amber-300/80 animate-spin"
                    style={{ animationDuration: "2.4s" }}
                  />
                  <div
                    className="absolute w-20 h-20 rounded-full border-2 border-cyan-300/80 border-t-transparent animate-spin"
                    style={{ animationDuration: "1.4s", animationDirection: "reverse" }}
                  />
                  <div className="absolute w-12 h-12 rounded-full bg-amber-400/45 blur-md animate-pulse" />
                  <div className="w-5 h-5 rounded-full bg-amber-200 shadow-[0_0_26px_#fbbf24]" />
                </div>
              ) : isSpeaking ? (
                /* Dynamic soundwave frequency bars */
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="w-1.5 sm:w-2 h-7 bg-white rounded-full animate-bounce [animation-delay:0ms] shadow-[0_0_12px_#38bdf8]" />
                  <span className="w-1.5 sm:w-2 h-14 bg-cyan-200 rounded-full animate-bounce [animation-delay:120ms] shadow-[0_0_14px_#06b6d4]" />
                  <span className="w-1.5 sm:w-2 h-20 bg-white rounded-full animate-bounce [animation-delay:240ms] shadow-[0_0_16px_#ffffff]" />
                  <span className="w-1.5 sm:w-2 h-12 bg-cyan-200 rounded-full animate-bounce [animation-delay:80ms] shadow-[0_0_14px_#06b6d4]" />
                  <span className="w-1.5 sm:w-2 h-18 bg-white rounded-full animate-bounce [animation-delay:180ms] shadow-[0_0_16px_#ffffff]" />
                  <span className="w-1.5 sm:w-2 h-8 bg-cyan-300 rounded-full animate-bounce [animation-delay:300ms] shadow-[0_0_12px_#38bdf8]" />
                </div>
              ) : isListening ? (
                /* Layered sonar rings + reactive acoustic bars when Maya listens */
                <div className="relative flex items-center justify-center">
                  <div className="w-32 h-32 rounded-full border border-dashed border-cyan-200/70 animate-spin" style={{ animationDuration: "7s" }} />
                  <div className="absolute w-24 h-24 rounded-full border-2 border-cyan-300 animate-ping opacity-75" />
                  <div className="absolute w-16 h-16 rounded-full bg-cyan-400/40 blur-md animate-pulse" />
                  <div className="absolute flex items-center gap-1">
                    <span className="w-1 h-4 bg-cyan-100 rounded-full animate-pulse" />
                    <span className="w-1 h-8 bg-white rounded-full animate-bounce [animation-delay:100ms]" />
                    <span className="w-1.5 h-10 bg-cyan-200 rounded-full animate-bounce [animation-delay:200ms]" />
                    <span className="w-1 h-7 bg-white rounded-full animate-bounce [animation-delay:50ms]" />
                    <span className="w-1 h-4 bg-cyan-100 rounded-full animate-pulse" />
                  </div>
                </div>
              ) : effectiveEmotion === "dil" || effectiveEmotion === "romantic" ? (
                /* Pulsing Holographic Heart Core ("Dil" & "Romantic") */
                <div className="relative flex flex-col items-center justify-center">
                  <svg
                    viewBox="0 0 64 64"
                    className="w-20 h-20 animate-jarvis-heartbeat drop-shadow-[0_0_18px_rgba(244,63,94,0.8)]"
                    fill="none"
                  >
                    <path
                      d="M 32 54 C 14 40 6 28 12 17 C 17 8 28 10 32 18 C 36 10 47 8 52 17 C 58 28 50 40 32 54 Z"
                      fill={effectiveEmotion === "romantic" ? "#ec4899" : "#f43f5e"}
                      fillOpacity="0.88"
                      stroke="#fff1f2"
                      strokeWidth="2"
                    />
                    <path
                      d="M 16 30 L 24 30 L 28 21 L 32 39 L 36 25 L 39 30 L 48 30"
                      stroke="#fff1f2"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className="mt-1 text-[10px] font-mono uppercase tracking-[0.22em] text-rose-100">
                    {emotionConfig.label}
                  </span>
                </div>
              ) : effectiveEmotion === "ansoo" || effectiveEmotion === "gham" ? (
                /* Empathetic Ansoo / Gham Core */
                <div className="relative flex flex-col items-center justify-center">
                  <svg viewBox="0 0 64 64" className="w-16 h-16" fill="none">
                    <path
                      d="M 16 26 Q 22 22 28 26 M 36 26 Q 42 22 48 26"
                      stroke="#bfdbfe"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 22 44 Q 32 36 42 44"
                      stroke="#dbeafe"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 22 30 C 18 36 18 41 22 42 C 26 41 26 36 22 30 Z"
                      fill="#93c5fd"
                      className="animate-jarvis-tear-fall"
                    />
                    <path
                      d="M 42 30 C 38 36 38 41 42 42 C 46 41 46 36 42 30 Z"
                      fill="#93c5fd"
                      className="animate-jarvis-tear-fall-delay"
                    />
                  </svg>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-sky-100">
                    {emotionConfig.label}
                  </span>
                </div>
              ) : effectiveEmotion === "muskrahat" || effectiveEmotion === "khushi" ? (
                /* Cheerful Muskrahat / Khushi Smile Core */
                <div className="relative flex flex-col items-center justify-center">
                  <svg viewBox="0 0 64 64" className="w-16 h-16" fill="none">
                    <path
                      d="M 16 26 Q 22 18 28 26 M 36 26 Q 42 18 48 26"
                      stroke="#fef9c3"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 18 36 Q 32 50 46 36"
                      stroke="#ffffff"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-emerald-100">
                    {emotionConfig.label}
                  </span>
                </div>
              ) : (
                /* Idle ready state: Pure glowing Arc Reactor heart */
                <div className="relative flex flex-col items-center justify-center">
                  <div
                    className={`w-16 h-16 rounded-full border animate-pulse ${
                      companion === "maya" ? "border-fuchsia-400/55" : "border-cyan-400/50"
                    }`}
                  />
                  <div
                    className={`absolute w-10 h-10 rounded-full blur-md ${
                      companion === "maya" ? "bg-fuchsia-400/35" : "bg-cyan-400/30"
                    }`}
                  />
                  <div
                    className={`w-5 h-5 rounded-full ${
                      companion === "maya"
                        ? "bg-fuchsia-300 shadow-[0_0_24px_#e879f9]"
                        : "bg-cyan-300 shadow-[0_0_24px_#00f3ff]"
                    }`}
                  />
                  <span
                    className={`mt-2 text-[9px] font-mono tracking-[0.26em] uppercase ${
                      companion === "maya" ? "text-fuchsia-200/90" : "text-cyan-200/80"
                    }`}
                  >
                    {companion === "maya" ? "M.A.Y.A." : "J.A.R.V.I.S."}
                  </span>
                </div>
              )}
            </div>

            {/* Convex Curved Lens Reflection Flare */}
            <div className="absolute top-2 left-6 w-3/4 h-1/2 bg-linear-to-b from-white/35 via-white/5 to-transparent rounded-full blur-[1.5px] pointer-events-none transform -rotate-25" />
            <div className="absolute bottom-2 right-6 w-1/2 h-1/4 bg-linear-to-t from-cyan-400/25 to-transparent rounded-full blur-sm pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  );
};
