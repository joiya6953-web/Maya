import React from "react";
import { MayaState } from "./MayaAvatar";
import { CompanionIdentity, JarvisEmotion } from "../types";
import { JARVIS_EMOTION_CONFIGS } from "../utils/jarvisEmotions";

interface HologramFigureProps {
  state: MayaState;
  isListening: boolean;
  isSpeaking: boolean;
  isInnocentNotice?: boolean;
  emotion?: JarvisEmotion;
  companion?: CompanionIdentity;
  onClick: () => void;
}

export const HologramFigure: React.FC<HologramFigureProps> = ({
  state,
  isListening,
  isSpeaking,
  isInnocentNotice = false,
  emotion = "neutral",
  companion = "jarvis",
  onClick,
}) => {
  const isMaya = companion === "maya";
  const isThinking = state === "thinking";
  const effectiveEmotion: JarvisEmotion = isMaya
    ? emotion !== "neutral"
      ? emotion
      : isInnocentNotice
      ? "dil"
      : "neutral"
    : "neutral";
  const cfg = JARVIS_EMOTION_CONFIGS[effectiveEmotion];

  // Distinct baseline color signatures for Maya (Fuchsia/Violet-Cyan) vs J.A.R.V.I.S. (Cyan/Gold) when neutral
  const primary =
    effectiveEmotion !== "neutral" ? cfg.accentHex : isMaya ? "#e879f9" : cfg.accentHex;
  const bright =
    effectiveEmotion !== "neutral" ? cfg.brightHex : isMaya ? "#f5d0fe" : cfg.brightHex;
  const core =
    effectiveEmotion !== "neutral" ? cfg.coreHex : isMaya ? "#fdf4ff" : cfg.coreHex;
  const deep =
    effectiveEmotion !== "neutral" ? cfg.deepHex : isMaya ? "#7e22ce" : cfg.deepHex;
  const jarvisGold =
    effectiveEmotion !== "neutral" ? cfg.goldHex : isMaya ? "#38bdf8" : cfg.goldHex;
  const wireHighlight =
    effectiveEmotion === "neutral" ? (isMaya ? "#f5d0fe" : "#fef08a") : cfg.coreHex;

  const glowColor = isThinking
    ? "rgba(251, 191, 36, 0.58)"
    : effectiveEmotion !== "neutral"
    ? cfg.glowRgba
    : isMaya
    ? isSpeaking || isListening
      ? "rgba(232, 121, 249, 0.65)"
      : "rgba(192, 132, 252, 0.48)"
    : isSpeaking || isListening
    ? "rgba(34, 211, 238, 0.62)"
    : "rgba(6, 182, 212, 0.44)";

  const auraBackground = isThinking
    ? "radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.45) 0%, rgba(56, 189, 248, 0.25) 36%, transparent 74%)"
    : effectiveEmotion !== "neutral"
    ? cfg.auraBg
    : isMaya
    ? "radial-gradient(circle at 50% 48%, rgba(232, 121, 249, 0.34) 0%, rgba(56, 189, 248, 0.16) 44%, transparent 74%)"
    : cfg.auraBg;

  const isSmiling =
    effectiveEmotion === "muskrahat" ||
    effectiveEmotion === "khushi" ||
    effectiveEmotion === "romantic";
  const isTearing = effectiveEmotion === "ansoo" || effectiveEmotion === "gham";
  const isHeartActive = effectiveEmotion === "dil" || effectiveEmotion === "romantic";
  const isJoyful = effectiveEmotion === "khushi" || effectiveEmotion === "muskrahat";

  const degreeTicks = Array.from({ length: 36 }, (_, idx) => ({
    angle: idx * 10,
    major: idx % 3 === 0,
  }));

  const voiceEqHeights = isSpeaking
    ? [10, 18, 26, 15, 24, 28, 17, 22, 12]
    : isListening
    ? [7, 13, 18, 11, 16, 18, 11, 13, 7]
    : [5, 7, 10, 7, 12, 7, 10, 7, 5];

  const companionName = isMaya ? "M.A.Y.A." : "J.A.R.V.I.S.";
  const partnerWatchText = isMaya ? "WATCHING J.A.R.V.I.S." : "WATCHING M.A.Y.A.";

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      title={`Tap to talk or pause ${companionName}`}
      className="relative flex items-center justify-center w-full h-full max-w-[320px] max-h-[320px] sm:max-w-[390px] sm:max-h-[390px] cursor-pointer group select-none"
    >
      {/* Smooth Volumetric Back Aura (Unboxed) */}
      <div
        className="absolute inset-4 rounded-full blur-3xl transition-all duration-700 pointer-events-none animate-holo-drift"
        style={{ background: auraBackground }}
      />

      {/* Free-Floating Holographic Companion Matrix (M.A.Y.A. Female vs J.A.R.V.I.S. Male) */}
      <svg
        viewBox="0 0 320 320"
        className={`relative z-10 w-full h-full animate-holo-breath transition-transform duration-300 group-hover:scale-[1.025] ${
          isSpeaking ? "scale-[1.035]" : isThinking ? "scale-[1.03]" : ""
        }`}
        style={{
          filter: `drop-shadow(0 0 ${isThinking || isSpeaking || isListening ? "28px" : "20px"} ${glowColor})`,
        }}
        fill="none"
      >
        <defs>
          <radialGradient id="jarvisFaceCoreBg" cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor={jarvisGold} stopOpacity="0.28" />
            <stop offset="35%" stopColor={primary} stopOpacity="0.24" />
            <stop offset="72%" stopColor={deep} stopOpacity="0.12" />
            <stop offset="100%" stopColor="#020812" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="jarvisArmorFill" x1="50%" y1="6%" x2="50%" y2="95%">
            <stop offset="0%" stopColor={isMaya ? "#280f3b" : "#082842"} stopOpacity="0.88" />
            <stop offset="50%" stopColor={isMaya ? "#160a29" : "#04192b"} stopOpacity="0.82" />
            <stop offset="100%" stopColor="#040814" stopOpacity="0.92" />
          </linearGradient>

          <linearGradient id="jarvisRimGrad" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor={core} stopOpacity="0.98" />
            <stop offset="45%" stopColor={primary} stopOpacity="0.94" />
            <stop offset="78%" stopColor={jarvisGold} stopOpacity="0.86" />
            <stop offset="100%" stopColor={deep} stopOpacity="0.72" />
          </linearGradient>

          <linearGradient id="jarvisVisorEye" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor={bright} stopOpacity="0.95" />
            <stop offset="100%" stopColor={primary} stopOpacity="0.92" />
          </linearGradient>

          <linearGradient id="jarvisTearGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="45%" stopColor="#93c5fd" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.85" />
          </linearGradient>

          <linearGradient id="jarvisHeartGrad" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#fff1f2" stopOpacity="0.98" />
            <stop offset="45%" stopColor={primary} stopOpacity="0.95" />
            <stop offset="100%" stopColor={deep} stopOpacity="0.92" />
          </linearGradient>

          <filter id="jarvisHoloGlow" x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="4" result="glowBlur" />
            <feMerge>
              <feMergeNode in="glowBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Volumetric Core Glow Behind Companion Face */}
        <circle cx="160" cy="152" r="124" fill="url(#jarvisFaceCoreBg)" />

        {/* Outer Concentric Telemetry Degree Ticks */}
        <g transform="translate(160, 152)">
          {degreeTicks.map((tick) => (
            <line
              key={tick.angle}
              x1="0"
              y1={tick.major ? "-134" : "-131"}
              x2="0"
              y2={tick.major ? "-124" : "-126"}
              stroke={tick.major ? jarvisGold : primary}
              strokeOpacity={tick.major ? 0.72 : 0.35}
              strokeWidth={tick.major ? 1.8 : 1}
              transform={`rotate(${tick.angle})`}
            />
          ))}
        </g>

        {/* Rotating Outer HUD Arcs */}
        <g className="animate-mech-gear-cw" style={{ transformOrigin: "160px 152px" }}>
          <circle
            cx="160"
            cy="152"
            r="118"
            stroke={primary}
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeDasharray="48 22 14 26 70 30"
          />
          <circle
            cx="160"
            cy="152"
            r="110"
            stroke={jarvisGold}
            strokeOpacity="0.48"
            strokeWidth="1"
            strokeDasharray="4 8"
          />
        </g>

        {/* Counter-Rotating Inner Targeting Arc */}
        <g className="animate-mech-gear-ccw" style={{ transformOrigin: "160px 152px" }}>
          <circle
            cx="160"
            cy="152"
            r="101"
            stroke={bright}
            strokeOpacity="0.52"
            strokeWidth="1.3"
            strokeDasharray="24 18 6 18"
          />
        </g>

        {/* Floating Joy Sparks for Khushi / Muskrahat */}
        {isJoyful && (
          <g>
            {[
              { cx: 66, cy: 112, r: 2.5, delay: "0s" },
              { cx: 254, cy: 118, r: 2.8, delay: "0.55s" },
              { cx: 74, cy: 194, r: 2.2, delay: "1.1s" },
              { cx: 248, cy: 188, r: 2.4, delay: "1.6s" },
              { cx: 108, cy: 56, r: 2.3, delay: "0.85s" },
              { cx: 214, cy: 58, r: 2.6, delay: "1.35s" },
            ].map((spark, i) => (
              <circle
                key={i}
                cx={spark.cx}
                cy={spark.cy}
                r={spark.r}
                fill={i % 2 === 0 ? jarvisGold : bright}
                className="animate-jarvis-sparkle-float"
                style={{ animationDelay: spark.delay }}
              />
            ))}
          </g>
        )}

        {/* Floating Mini Heart Accents for Romantic */}
        {effectiveEmotion === "romantic" && (
          <g>
            {[
              { tx: 64, ty: 122, scale: 0.55, delay: "0s" },
              { tx: 254, ty: 116, scale: 0.62, delay: "0.8s" },
              { tx: 76, ty: 196, scale: 0.48, delay: "1.5s" },
              { tx: 246, ty: 192, scale: 0.5, delay: "2.1s" },
            ].map((h, i) => (
              <g
                key={i}
                transform={`translate(${h.tx}, ${h.ty}) scale(${h.scale})`}
                className="animate-jarvis-sparkle-float"
                style={{ animationDelay: h.delay }}
              >
                <path
                  d="M 0 5 C -8 -3 -14 3 -8 11 L 0 18 L 8 11 C 14 3 8 -3 0 5 Z"
                  fill={i % 2 === 0 ? primary : bright}
                  fillOpacity="0.88"
                />
              </g>
            ))}
          </g>
        )}

        {/* COMPANION SILHOUETTE: M.A.Y.A. (Graceful Feminine Hologram) vs J.A.R.V.I.S. (Armored Male Faceplate) */}
        <g filter="url(#jarvisHoloGlow)">
          {isMaya ? (
            <>
              {/* Flowing Luminous Holographic Hair Aura Around Maya's Face */}
              <path
                d="M 160 40 C 110 40 78 78 76 132 C 74 176 88 214 114 236 C 102 204 98 164 102 126 C 106 88 128 66 160 64 C 192 66 214 88 218 126 C 222 164 218 204 206 236 C 232 214 246 176 244 132 C 242 78 210 40 160 40 Z"
                fill={primary}
                fillOpacity="0.14"
                stroke={bright}
                strokeOpacity="0.72"
                strokeWidth="1.6"
              />
              {/* Graceful Sculpted Feminine Face Contour */}
              <path
                d="M 160 58 C 128 58 103 82 100 122 C 98 162 114 204 138 228 C 148 238 154 242 160 242 C 166 242 172 238 182 228 C 206 204 222 162 220 122 C 217 82 192 58 160 58 Z"
                fill="url(#jarvisArmorFill)"
                stroke="url(#jarvisRimGrad)"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* Delicate Tiara / Hair Parting Light Arcs */}
              <path
                d="M 118 82 Q 160 60 202 82"
                stroke={jarvisGold}
                strokeWidth="1.4"
                strokeOpacity="0.85"
                strokeLinecap="round"
              />
              {/* Luminous Forehead Bindi / Neural Crown Jewel */}
              <circle cx="160" cy="96" r="4.5" fill={primary} fillOpacity="0.35" stroke={core} strokeWidth="1.2" />
              <circle
                cx="160"
                cy="96"
                r={isSpeaking || isListening ? 2.8 : 2}
                fill={isThinking ? wireHighlight : core}
                className="animate-pulse"
              />
              {/* Side Holographic Earrings / Acoustic Nodes */}
              <path
                d="M 96 142 C 88 148 88 166 96 172 M 224 142 C 232 148 232 166 224 172"
                stroke={jarvisGold}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              {/* Outer Sculpted J.A.R.V.I.S. Helmet / Face Silhouette */}
              <path
                d="M 160 50 L 196 56 L 222 82 L 228 130 L 222 174 L 204 214 L 180 240 L 160 246 L 140 240 L 116 214 L 98 174 L 92 130 L 98 82 L 124 56 Z"
                fill="url(#jarvisArmorFill)"
                stroke="url(#jarvisRimGrad)"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              {/* Forehead / Brow Crest Armor Seam Lines */}
              <path
                d="M 124 56 L 142 92 L 160 100 L 178 92 L 196 56"
                stroke={jarvisGold}
                strokeWidth="1.5"
                strokeOpacity="0.88"
                strokeLinejoin="round"
              />
              <path
                d="M 142 60 L 150 88 M 178 60 L 170 88"
                stroke={bright}
                strokeWidth="1"
                strokeOpacity="0.55"
              />
              {/* Forehead Neural Diamond Core Node */}
              <polygon
                points="160,64 171,78 160,92 149,78"
                fill="#04192b"
                stroke={jarvisGold}
                strokeWidth="1.4"
              />
              <circle
                cx="160"
                cy="78"
                r={isSpeaking || isListening ? 4 : 2.8}
                fill={isThinking ? wireHighlight : core}
                className="animate-pulse"
              />
              {/* Left & Right Cheekbone Plate Contours */}
              <path
                d="M 96 138 L 114 148 L 124 182 L 144 206"
                stroke={primary}
                strokeWidth="1.6"
                strokeOpacity="0.8"
                strokeLinejoin="round"
              />
              <path
                d="M 224 138 L 206 148 L 196 182 L 176 206"
                stroke={primary}
                strokeWidth="1.6"
                strokeOpacity="0.8"
                strokeLinejoin="round"
              />
              {/* Side Ear / Temporal Telemetry Transducers */}
              <path
                d="M 92 122 L 80 128 L 80 162 L 94 170"
                stroke={jarvisGold}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M 228 122 L 240 128 L 240 162 L 226 170"
                stroke={jarvisGold}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Warm Cheek Blush / Radiance when Smiling, Joyful, or Romantic */}
          {(isSmiling || effectiveEmotion === "dil" || isMaya) && (
            <g opacity={isSmiling || effectiveEmotion === "dil" ? "0.42" : "0.18"}>
              <ellipse cx="118" cy="166" rx="9" ry="4" fill={primary} />
              <ellipse cx="202" cy="166" rx="9" ry="4" fill={primary} />
            </g>
          )}
        </g>

        {/* EXPRESSIVE OPTICAL EYES, BROWS, TEARS (ANSOO) & SMILE (MUSKRAHAT) */}
        <g>
          {/* Adaptive Emotion Brow Ridge */}
          {isTearing ? (
            <path
              d="M 106 128 Q 128 126 146 118 M 214 128 Q 192 126 174 118"
              stroke={bright}
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : isSmiling ? (
            <path
              d="M 105 122 Q 127 112 147 122 M 215 122 Q 193 112 173 122"
              stroke={isThinking ? jarvisGold : bright}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          ) : isMaya ? (
            // Graceful arched feminine eyebrows for Maya
            <path
              d="M 108 126 Q 128 117 146 125 M 212 126 Q 192 117 174 125"
              stroke={isThinking ? jarvisGold : bright}
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M 104 120 L 148 130 L 160 124 L 172 130 L 216 120"
              stroke={isThinking ? jarvisGold : bright}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Eyes by Emotion & Companion */}
          {isSmiling ? (
            <g filter="url(#jarvisHoloGlow)">
              <path
                d="M 111 146 Q 129 128 146 145"
                stroke={isThinking ? wireHighlight : core}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M 209 146 Q 191 128 174 145"
                stroke={isThinking ? wireHighlight : core}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M 115 147 Q 129 135 143 146"
                stroke={primary}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <path
                d="M 205 147 Q 191 135 177 146"
                stroke={primary}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </g>
          ) : isTearing ? (
            <g>
              <path
                d="M 111 138 Q 129 133 146 139 L 143 151 Q 129 155 114 150 Z"
                fill="url(#jarvisVisorEye)"
                stroke="#ffffff"
                strokeWidth="1.1"
                filter="url(#jarvisHoloGlow)"
                opacity="0.94"
              />
              <path
                d="M 209 138 Q 191 133 174 139 L 177 151 Q 191 155 206 150 Z"
                fill="url(#jarvisVisorEye)"
                stroke="#ffffff"
                strokeWidth="1.1"
                filter="url(#jarvisHoloGlow)"
                opacity="0.94"
              />
              <ellipse cx="129" cy="152" rx="11" ry="2.2" fill="#e0f2fe" opacity="0.85" />
              <ellipse cx="191" cy="152" rx="11" ry="2.2" fill="#e0f2fe" opacity="0.85" />
              <path
                d="M 122 153 C 118 160 118 166 122 167 C 126 166 126 160 122 153 Z"
                fill="url(#jarvisTearGrad)"
                filter="url(#jarvisHoloGlow)"
                className="animate-jarvis-tear-fall"
              />
              <path
                d="M 198 153 C 194 160 194 166 198 167 C 202 166 202 160 198 153 Z"
                fill="url(#jarvisTearGrad)"
                filter="url(#jarvisHoloGlow)"
                className="animate-jarvis-tear-fall-delay"
              />
              {effectiveEmotion === "ansoo" && (
                <>
                  <path
                    d="M 134 154 C 131 159 131 164 134 165 C 137 164 137 159 134 154 Z"
                    fill="url(#jarvisTearGrad)"
                    className="animate-jarvis-tear-fall-delay"
                  />
                  <path
                    d="M 186 154 C 183 159 183 164 186 165 C 189 164 189 159 186 154 Z"
                    fill="url(#jarvisTearGrad)"
                    className="animate-jarvis-tear-fall"
                  />
                </>
              )}
            </g>
          ) : isMaya ? (
            // Expressive Feminine Almond Eyes with Eyelash Wing for Maya
            <g>
              <path
                d="M 111 142 Q 129 129 146 142 Q 129 154 111 142 Z"
                fill={isThinking ? wireHighlight : "url(#jarvisVisorEye)"}
                stroke="#ffffff"
                strokeWidth="1.1"
                filter="url(#jarvisHoloGlow)"
                className={isThinking ? "animate-pulse" : ""}
              />
              <path
                d="M 209 142 Q 191 129 174 142 Q 191 154 209 142 Z"
                fill={isThinking ? wireHighlight : "url(#jarvisVisorEye)"}
                stroke="#ffffff"
                strokeWidth="1.1"
                filter="url(#jarvisHoloGlow)"
                className={isThinking ? "animate-pulse" : ""}
              />
              {/* Subtle winged lash lines */}
              <path
                d="M 111 142 L 105 137 M 209 142 L 215 137"
                stroke={core}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle
                cx="129"
                cy="142"
                r={effectiveEmotion === "dil" ? 4 : 3.5}
                fill={effectiveEmotion === "dil" ? "#be123c" : "#1e1b4b"}
                stroke={core}
                strokeWidth="0.9"
              />
              <circle
                cx="191"
                cy="142"
                r={effectiveEmotion === "dil" ? 4 : 3.5}
                fill={effectiveEmotion === "dil" ? "#be123c" : "#1e1b4b"}
                stroke={core}
                strokeWidth="0.9"
              />
              <circle cx="131" cy="140" r="1.2" fill="#ffffff" />
              <circle cx="193" cy="140" r="1.2" fill="#ffffff" />
            </g>
          ) : (
            // Signature J.A.R.V.I.S. Optical Visor Eyes
            <g>
              <path
                d="M 110 132 L 146 139 L 142 152 L 114 146 Z"
                fill={isThinking ? wireHighlight : "url(#jarvisVisorEye)"}
                stroke="#ffffff"
                strokeWidth="1.1"
                filter="url(#jarvisHoloGlow)"
                className={isThinking ? "animate-pulse" : ""}
                opacity={isSpeaking || isThinking ? 1 : 0.92}
              />
              <path
                d="M 210 132 L 174 139 L 178 152 L 206 146 Z"
                fill={isThinking ? wireHighlight : "url(#jarvisVisorEye)"}
                stroke="#ffffff"
                strokeWidth="1.1"
                filter="url(#jarvisHoloGlow)"
                className={isThinking ? "animate-pulse" : ""}
                opacity={isSpeaking || isThinking ? 1 : 0.92}
              />
              <circle
                cx="129"
                cy="142"
                r={effectiveEmotion === "dil" ? 3.5 : 3}
                fill={effectiveEmotion === "dil" ? "#be123c" : "#03192b"}
                stroke={jarvisGold}
                strokeWidth="0.9"
              />
              <circle
                cx="191"
                cy="142"
                r={effectiveEmotion === "dil" ? 3.5 : 3}
                fill={effectiveEmotion === "dil" ? "#be123c" : "#03192b"}
                stroke={jarvisGold}
                strokeWidth="0.9"
              />
            </g>
          )}

          {/* Subtle Nasal Contour */}
          <path
            d={isMaya ? "M 160 136 L 157 170 L 162 173" : "M 160 124 L 160 178"}
            stroke={isThinking ? jarvisGold : primary}
            strokeOpacity={isMaya ? "0.48" : "0.55"}
            strokeWidth="1.2"
            strokeDasharray={isMaya ? undefined : "4 4"}
            strokeLinecap="round"
          />

          {/* Jawline & Vocalizer Housing */}
          {!isMaya && (
            <path
              d="M 126 190 L 144 184 L 176 184 L 194 190 L 182 226 L 138 226 Z"
              fill="#031424"
              fillOpacity="0.88"
              stroke={isThinking ? jarvisGold : primary}
              strokeOpacity="0.78"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          )}

          {/* Emotion-Responsive Mouth Aperture */}
          {effectiveEmotion === "dil" && !isSpeaking ? (
            <path
              d="M 131 206 L 146 206 L 151 193 L 158 219 L 165 196 L 171 206 L 189 206"
              stroke={core}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#jarvisHoloGlow)"
              className="animate-pulse"
            />
          ) : isSmiling && !isSpeaking ? (
            <g filter="url(#jarvisHoloGlow)">
              <path
                d="M 134 199 Q 160 222 186 199"
                stroke={core}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M 140 202 Q 160 216 180 202"
                stroke={primary}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>
          ) : isTearing && !isSpeaking ? (
            <path
              d="M 139 211 Q 160 198 181 211"
              stroke={bright}
              strokeWidth="2.4"
              strokeLinecap="round"
              filter="url(#jarvisHoloGlow)"
            />
          ) : isMaya && !isSpeaking && !isListening ? (
            // Gentle poised holographic smile curve for Maya idle
            <path
              d="M 144 202 Q 160 212 176 202"
              stroke={core}
              strokeWidth="2.4"
              strokeLinecap="round"
              filter="url(#jarvisHoloGlow)"
            />
          ) : (
            <g>
              {voiceEqHeights.map((h, i) => {
                const x = 136 + i * 5.8;
                const smileBend = isSmiling ? Math.abs(4 - i) * -1.4 : 0;
                const y = 206 + smileBend - h / 2;
                return (
                  <rect
                    key={i}
                    x={x}
                    y={y}
                    width="3.2"
                    height={h}
                    rx="1.6"
                    fill={
                      isThinking
                        ? i % 2 === 0
                          ? jarvisGold
                          : wireHighlight
                        : i === 4
                        ? jarvisGold
                        : i % 2 === 0
                        ? core
                        : primary
                    }
                    className={isSpeaking || isThinking ? "animate-pulse" : ""}
                    style={{
                      animationDuration: `${0.32 + (i % 3) * 0.14}s`,
                      opacity: isSpeaking || isListening || isThinking ? 0.98 : 0.68,
                    }}
                  />
                );
              })}
            </g>
          )}

          {/* Listening or Thinking Radial Pulse Ring */}
          {(isListening || isThinking) && (
            <circle
              cx="160"
              cy="152"
              r="82"
              stroke={isThinking ? jarvisGold : bright}
              strokeWidth="1.5"
              strokeDasharray="8 12"
              className="animate-ping"
              style={{ animationDuration: isThinking ? "1.4s" : "1.8s" }}
              opacity="0.45"
            />
          )}
        </g>

        {/* LUMINOUS HOLOGRAPHIC HEART ("DIL" & "ROMANTIC") */}
        {isHeartActive && (
          <g
            transform="translate(160, 260)"
            filter="url(#jarvisHoloGlow)"
            className="animate-jarvis-heartbeat"
          >
            <circle cx="0" cy="4" r="17" fill={primary} fillOpacity="0.18" />
            <path
              d="M 0 -2 C -10 -14 -23 -4 -14 8 L 0 21 L 14 8 C 23 -4 10 -14 0 -2 Z"
              fill="url(#jarvisHeartGrad)"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M -9 4 L -4 4 L -1 -1 L 2 8 L 5 2 L 7 4 L 10 4"
              stroke="#fff1f2"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Companion Callsign + Subtle Partner Watch Telemetry */}
        <text
          x="160"
          y={isHeartActive ? "294" : "282"}
          textAnchor="middle"
          fill={bright}
          fillOpacity="0.9"
          fontSize="10.5"
          fontFamily="monospace"
          letterSpacing="5"
        >
          {effectiveEmotion !== "neutral"
            ? `${companionName} · ${cfg.label.toUpperCase()}`
            : companionName}
        </text>
        <text
          x="160"
          y={isHeartActive ? "307" : "296"}
          textAnchor="middle"
          fill={jarvisGold}
          fillOpacity="0.65"
          fontSize="7.2"
          fontFamily="monospace"
          letterSpacing="2.4"
        >
          {partnerWatchText}
        </text>
      </svg>
    </div>
  );
};
