import React, { useEffect, useMemo } from "react";

interface FullScreenBrainTheaterProps {
  isOpen: boolean;
  viewMode?: "new" | "classic";
  isListening?: boolean;
  isSpeaking?: boolean;
  isInnocentNotice?: boolean;
  liveTranscript?: string;
  assistantReply?: string;
  currentVoiceStyle?: string;
  questionPreview?: string;
  onQuickVoiceChange?: () => void;
  onTerminate: () => void;
}

function createGearPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number
): string {
  const step = (Math.PI * 2) / teeth;
  const parts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.3;
    const a3 = a0 + step * 0.7;
    const a4 = a0 + step * 0.8;
    const p0x = cx + innerR * Math.cos(a0);
    const p0y = cy + innerR * Math.sin(a0);
    const p1x = cx + innerR * Math.cos(a1);
    const p1y = cy + innerR * Math.sin(a1);
    const p2x = cx + outerR * Math.cos(a2);
    const p2y = cy + outerR * Math.sin(a2);
    const p3x = cx + outerR * Math.cos(a3);
    const p3y = cy + outerR * Math.sin(a3);
    const p4x = cx + innerR * Math.cos(a4);
    const p4y = cy + innerR * Math.sin(a4);
    parts.push(
      `${i === 0 ? "M" : "L"} ${p0x.toFixed(1)} ${p0y.toFixed(1)} L ${p1x.toFixed(
        1
      )} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(
        1
      )} ${p3y.toFixed(1)} L ${p4x.toFixed(1)} ${p4y.toFixed(1)}`
    );
  }
  return `${parts.join(" ")} Z`;
}

interface MechGearProps {
  cx: number;
  cy: number;
  outerR: number;
  innerR: number;
  hubR: number;
  teeth: number;
  spokes?: number;
  stroke: string;
  fill: string;
  accent: string;
  animClass: string;
}

const MechGear: React.FC<MechGearProps> = ({
  cx,
  cy,
  outerR,
  innerR,
  hubR,
  teeth,
  spokes = 6,
  stroke,
  fill,
  accent,
  animClass,
}) => {
  const pathD = useMemo(
    () => createGearPath(cx, cy, outerR, innerR, teeth),
    [cx, cy, outerR, innerR, teeth]
  );

  const spokeAngles = useMemo(
    () => Array.from({ length: spokes }, (_, i) => (i * 360) / spokes),
    [spokes]
  );

  return (
    <g className={animClass}>
      <path d={pathD} fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
      <circle
        cx={cx}
        cy={cy}
        r={innerR * 0.72}
        fill="#030d18"
        fillOpacity="0.88"
        stroke={stroke}
        strokeWidth="1.4"
        strokeOpacity="0.7"
      />
      {spokeAngles.map((deg) => (
        <line
          key={deg}
          x1={cx}
          y1={cy - hubR}
          x2={cx}
          y2={cy - innerR * 0.72}
          stroke={stroke}
          strokeWidth="3.2"
          strokeOpacity="0.8"
          transform={`rotate(${deg} ${cx} ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={hubR} fill="#071929" stroke={accent} strokeWidth="2.2" />
      <circle cx={cx} cy={cy} r={hubR * 0.42} fill={accent} />
    </g>
  );
};

// Internal wire pathways winding inside the left and right mechanical brain lobes
const INTERNAL_BRAIN_WIRES = [
  "M 188 260 C 230 228, 285 220, 342 252 C 392 280, 445 292, 540 310",
  "M 278 142 C 304 190, 360 218, 422 250 C 480 280, 535 288, 590 302",
  "M 148 370 C 204 340, 272 346, 336 368 C 410 392, 495 366, 588 366",
  "M 178 468 C 238 470, 305 436, 370 422 C 444 408, 514 416, 585 430",
  "M 288 566 C 344 550, 405 516, 466 490 C 516 468, 554 468, 592 480",
  "M 1012 260 C 970 228, 915 220, 858 252 C 808 280, 755 292, 660 310",
  "M 922 142 C 896 190, 840 218, 778 250 C 720 280, 665 288, 610 302",
  "M 1052 370 C 996 340, 928 346, 864 368 C 790 392, 705 366, 612 366",
  "M 1022 468 C 962 470, 895 436, 830 422 C 756 408, 686 416, 615 430",
  "M 912 566 C 856 550, 795 516, 734 490 C 684 468, 646 468, 608 480",
];

// High-voltage jagged lightning bolts ("bejli") coursing directly INSIDE the brain
const LIGHTNING_BOLTS_SHOOT = [
  {
    // Main left-to-right cross-hemisphere electric strike through corpus callosum
    d: "M 164 316 L 228 286 L 266 322 L 336 276 L 392 314 L 468 282 L 538 326 L 600 308 L 664 334 L 732 284 L 796 322 L 866 278 L 934 318 L 1016 286",
    halo: "#38bdf8",
    delay: "0s",
    fast: true,
  },
  {
    // Right-to-left lower temporal lightning discharge inside brain
    d: "M 1036 418 L 958 446 L 908 404 L 834 442 L 774 398 L 692 436 L 618 408 L 544 446 L 474 402 L 402 442 L 334 406 L 262 448 L 178 416",
    halo: "#22d3ee",
    delay: "0.28s",
    fast: false,
  },
  {
    // Brainstem-to-crown upward spinal lightning surge splitting into top lobes
    d: "M 600 688 L 584 624 L 614 570 L 586 510 L 612 444 L 586 376 L 614 310 L 588 242 L 612 178 L 598 102",
    halo: "#fbbf24",
    delay: "0.14s",
    fast: true,
  },
  {
    // Left frontal diagonal electric arc passing through gears
    d: "M 476 114 L 442 172 L 474 206 L 404 252 L 352 292 L 382 338 L 314 394 L 274 452 L 316 516 L 262 568",
    halo: "#67e8f9",
    delay: "0.42s",
    fast: false,
  },
  {
    // Right frontal diagonal electric arc passing through gears
    d: "M 724 114 L 758 172 L 726 206 L 796 252 L 848 292 L 818 338 L 886 394 L 926 452 L 884 516 L 938 568",
    halo: "#67e8f9",
    delay: "0.18s",
    fast: false,
  },
];

// Flickering branching secondary lightning forks inside brain lobes
const LIGHTNING_FORKS_FLICKER = [
  {
    d: "M 336 276 L 302 226 L 254 204 M 392 314 L 424 366 L 486 378 M 538 326 L 566 264 L 526 218",
    halo: "#38bdf8",
    cls: "animate-lightning-flicker-a",
  },
  {
    d: "M 732 284 L 774 228 L 832 204 M 796 322 L 764 374 L 712 384 M 866 278 L 914 230 L 964 218",
    halo: "#22d3ee",
    cls: "animate-lightning-flicker-b",
  },
  {
    d: "M 586 376 L 516 346 L 456 364 M 614 310 L 682 282 L 740 296 M 586 510 L 508 518 L 444 552 M 612 444 L 694 470 L 758 456",
    halo: "#fbbf24",
    cls: "animate-lightning-flicker-a",
  },
  {
    d: "M 266 322 L 210 356 L 166 352 M 334 406 L 288 480 L 222 508 M 934 318 L 990 356 L 1034 352 M 834 442 L 888 504 L 958 526",
    halo: "#a5f3fc",
    cls: "animate-lightning-flicker-b",
  },
];

// Exact outer closed brain silhouette (Left + Right hemispheres + Brainstem) for interior clipping
const FULL_BRAIN_INTERIOR_CLIP_PATH =
  "M 600 84 C 488 74, 345 104, 240 182 C 148 250, 108 352, 134 456 C 158 548, 244 612, 366 610 C 440 608, 504 576, 550 546 L 570 594 L 576 694 L 624 694 L 630 594 L 650 546 C 696 576, 760 608, 834 610 C 956 612, 1042 548, 1066 456 C 1092 352, 1052 250, 960 182 C 855 104, 712 74, 600 84 Z";

export const FullScreenBrainTheater: React.FC<FullScreenBrainTheaterProps> = ({
  isOpen,
  onTerminate,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onTerminate();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onTerminate]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onTerminate}
      className="fixed inset-0 z-[70] bg-[#01050a] overflow-hidden flex items-center justify-center select-none animate-fullscreen-brain cursor-pointer"
      role="dialog"
      aria-label="J.A.R.V.I.S. Brain Thinking"
    >
      {/* Pure Electric Brain Ambient Glow (Nothing else on screen) */}
      <div
        className="absolute inset-0 pointer-events-none animate-brain-voltage-glow"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(56, 189, 248, 0.24) 0%, rgba(14, 116, 144, 0.12) 42%, #01050a 80%)",
        }}
      />

      {/* ONLY THE BRAIN + HIGH-VOLTAGE LIGHTNING ("BEJLI") SURGING INSIDE */}
      <svg
        viewBox="0 0 1200 760"
        preserveAspectRatio="xMidYMid meet"
        className="relative z-10 w-full h-full pointer-events-none"
        fill="none"
      >
        <defs>
          <clipPath id="brainBejliInteriorClip">
            <path d={FULL_BRAIN_INTERIOR_CLIP_PATH} />
          </clipPath>

          <radialGradient id="pureBrainInteriorGlow" cx="50%" cy="48%" r="44%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#0e7490" stopOpacity="0.16" />
            <stop offset="85%" stopColor="#041524" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#020a14" stopOpacity="0.95" />
          </radialGradient>

          <linearGradient id="brainOuterShellGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a5f3fc" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id="steelGearBrainFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0c2438" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#04111d" stopOpacity="0.9" />
          </linearGradient>

          <linearGradient id="copperGearBrainFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b1804" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#160a02" stopOpacity="0.9" />
          </linearGradient>

          <filter id="brainOuterBloom" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="lightningBloom" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5.5" result="boltBlur" />
            <feMerge>
              <feMergeNode in="boltBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Brain Interior Fill */}
        <path
          d={FULL_BRAIN_INTERIOR_CLIP_PATH}
          fill="url(#pureBrainInteriorGlow)"
        />

        {/* Everything Inside Brain Clipped Strictly to Brain Interior */}
        <g clipPath="url(#brainBejliInteriorClip)">
          {/* Subtle Mechanical Cogs & Anatomical Sulci Folds Inside Brain */}
          <g opacity="0.62">
            <MechGear
              cx={305}
              cy={286}
              outerR={62}
              innerR={51}
              hubR={15}
              teeth={16}
              spokes={6}
              stroke="#38bdf8"
              fill="url(#steelGearBrainFill)"
              accent="#67e8f9"
              animClass="animate-mech-gear-cw"
            />
            <MechGear
              cx={245}
              cy={416}
              outerR={50}
              innerR={41}
              hubR={12}
              teeth={14}
              spokes={5}
              stroke="#f59e0b"
              fill="url(#copperGearBrainFill)"
              accent="#fbbf24"
              animClass="animate-mech-gear-ccw"
            />
            <MechGear
              cx={428}
              cy={186}
              outerR={36}
              innerR={29}
              hubR={9}
              teeth={12}
              spokes={4}
              stroke="#22d3ee"
              fill="url(#steelGearBrainFill)"
              accent="#a5f3fc"
              animClass="animate-mech-gear-ccw"
            />
            <MechGear
              cx={895}
              cy={286}
              outerR={62}
              innerR={51}
              hubR={15}
              teeth={16}
              spokes={6}
              stroke="#38bdf8"
              fill="url(#steelGearBrainFill)"
              accent="#67e8f9"
              animClass="animate-mech-gear-ccw"
            />
            <MechGear
              cx={955}
              cy={416}
              outerR={50}
              innerR={41}
              hubR={12}
              teeth={14}
              spokes={5}
              stroke="#f59e0b"
              fill="url(#copperGearBrainFill)"
              accent="#fbbf24"
              animClass="animate-mech-gear-cw"
            />
            <MechGear
              cx={772}
              cy={186}
              outerR={36}
              innerR={29}
              hubR={9}
              teeth={12}
              spokes={4}
              stroke="#22d3ee"
              fill="url(#steelGearBrainFill)"
              accent="#a5f3fc"
              animClass="animate-mech-gear-cw"
            />
          </g>

          {/* Brain Gyri & Sulci Cortical Folds */}
          <g stroke="#22d3ee" strokeWidth="1.6" strokeOpacity="0.38" strokeLinecap="round">
            <path d="M 332 148 C 365 212, 316 254, 242 264" />
            <path d="M 218 332 C 294 316, 332 362, 290 426" />
            <path d="M 164 412 C 232 424, 276 472, 246 534" />
            <path d="M 454 116 C 474 178, 434 218, 376 232" />
            <path d="M 342 522 C 398 504, 438 524, 464 562" />
            <path d="M 868 148 C 835 212, 884 254, 958 264" />
            <path d="M 982 332 C 906 316, 868 362, 910 426" />
            <path d="M 1036 412 C 968 424, 924 472, 954 534" />
            <path d="M 746 116 C 726 178, 766 218, 824 232" />
            <path d="M 858 522 C 802 504, 762 524, 736 562" />
          </g>

          {/* Insulated Internal Wires Inside Brain */}
          <g strokeLinecap="round" strokeLinejoin="round">
            {INTERNAL_BRAIN_WIRES.map((d, idx) => (
              <React.Fragment key={`wire-${idx}`}>
                <path d={d} stroke="#03101b" strokeWidth="6.5" strokeOpacity="0.92" />
                <path d={d} stroke="#0ea5e9" strokeWidth="1.8" strokeOpacity="0.4" />
              </React.Fragment>
            ))}
          </g>

          {/* Central Corpus Callosum Bridge & Brainstem Conduit */}
          <path
            d="M 600 90 L 600 688"
            stroke="#0e7490"
            strokeWidth="4"
            strokeOpacity="0.45"
          />

          {/* HIGH-VOLTAGE ELECTRIC LIGHTNING ("BEJLI") SHOOTING THROUGH INSIDE THE BRAIN */}
          <g filter="url(#lightningBloom)" strokeLinecap="round" strokeLinejoin="round">
            {LIGHTNING_BOLTS_SHOOT.map((bolt, idx) => (
              <React.Fragment key={`shoot-${idx}`}>
                {/* Outer Electric Plasma Halo */}
                <path
                  d={bolt.d}
                  stroke={bolt.halo}
                  strokeWidth="7"
                  strokeOpacity="0.72"
                  strokeDasharray="135 285"
                  style={{ animationDelay: bolt.delay }}
                  className={
                    bolt.fast
                      ? "animate-lightning-shoot-fast"
                      : "animate-lightning-shoot"
                  }
                />
                {/* White-Hot High Voltage Lightning Core */}
                <path
                  d={bolt.d}
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeDasharray="135 285"
                  style={{ animationDelay: bolt.delay }}
                  className={
                    bolt.fast
                      ? "animate-lightning-shoot-fast"
                      : "animate-lightning-shoot"
                  }
                />
              </React.Fragment>
            ))}

            {/* Branching Secondary Electric Forks Crackling Inside Hemispheres */}
            {LIGHTNING_FORKS_FLICKER.map((fork, idx) => (
              <React.Fragment key={`fork-${idx}`}>
                <path
                  d={fork.d}
                  stroke={fork.halo}
                  strokeWidth="4.5"
                  strokeOpacity="0.65"
                  className={fork.cls}
                />
                <path
                  d={fork.d}
                  stroke="#ffffff"
                  strokeWidth="1.6"
                  className={fork.cls}
                />
              </React.Fragment>
            ))}
          </g>

          {/* Electric Arc Discharge Sparks Inside Brain Junctions */}
          <g filter="url(#lightningBloom)">
            {[
              [600, 308, "#fef08a"],
              [600, 412, "#ffffff"],
              [392, 314, "#67e8f9"],
              [796, 322, "#67e8f9"],
              [336, 276, "#e0f2fe"],
              [866, 278, "#e0f2fe"],
              [474, 402, "#fbbf24"],
              [774, 398, "#fbbf24"],
            ].map(([sx, sy, col], i) => (
              <circle
                key={`spark-${i}`}
                cx={Number(sx)}
                cy={Number(sy)}
                r="4.5"
                fill={String(col)}
                className="animate-synapse-ping"
              />
            ))}
          </g>
        </g>

        {/* Outer Glowing Brain Hemisphere Contour + Brainstem */}
        <g filter="url(#brainOuterBloom)" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M 594 84 C 460 72, 305 112, 208 202 C 118 286, 86 382, 126 480 C 160 562, 246 616, 360 612 C 424 610, 488 584, 536 550 C 562 564, 576 588, 578 694"
            stroke="url(#brainOuterShellGrad)"
            strokeWidth="3.4"
          />
          <path
            d="M 606 84 C 740 72, 895 112, 992 202 C 1082 286, 1114 382, 1074 480 C 1040 562, 954 616, 840 612 C 776 610, 712 584, 664 550 C 638 564, 624 588, 622 694"
            stroke="url(#brainOuterShellGrad)"
            strokeWidth="3.4"
          />
          {/* Brainstem Closing Base */}
          <path
            d="M 578 694 L 622 694"
            stroke="#22d3ee"
            strokeWidth="2.8"
          />
        </g>
      </svg>
    </div>
  );
};
