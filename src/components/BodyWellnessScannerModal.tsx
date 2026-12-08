import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  ScanLine,
  RefreshCw,
  Upload,
  Maximize2,
  Minimize2,
  AlertCircle,
  HeartPulse,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Eye,
  Layers,
  Trash2,
  Radio,
  FileText,
  Copy,
  Check,
} from "lucide-react";

export interface LabFinding {
  parameter: string;
  measuredValue: string;
  normalRange: string;
  status: string;
  note: string;
}

export interface BodyWellnessScanResult {
  id: string;
  scanType: string;
  matchedAnatomyRegion?: string;
  reportMetadata?: {
    labOrHospitalName?: string;
    testCategory?: string;
    reportDate?: string;
  };
  labFindings?: LabFinding[];
  injuryDetected?: boolean;
  injuryType?: string;
  areaDetected: string;
  problemIdentified?: string;
  observedCondition: string;
  possibleCauses?: string[];
  severityLevel: string;
  howToSolveSteps: string[];
  whenToSeeDoctor: string;
  disclaimer: string;
  mayaVoiceSummary: string;
  bodyRegion: string;
  scannedAt: number;
}

export type ScannerModeType =
  | "auto"
  | "lab_report"
  | "xray_film"
  | "mri_machine"
  | "body_surface";

export interface ScannerVoiceAction {
  id: number;
  command: string;
}

interface BodyWellnessScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  onAnnounceVoice?: (text: string) => void;
  onSwitchToPriceScanner?: () => void;
  initialScannerMode?: ScannerModeType;
  voiceCommandAction?: ScannerVoiceAction | null;
}

const BODY_REGIONS = [
  "Auto Detect",
  "Hospital Lab Report",
  "Blood / CBC / Sugar",
  "Real X-Ray / Report",
  "Prescription / Meds",
  "Full Body HUD (Visual Ref)",
  "Chest / Ribs",
  "Hand / Wrist",
  "Knee / Joint",
  "Posture / Back",
  "Head / Skull",
  "Choot / Injury Check",
  "Skin / Surface",
];

const AnatomicalBoneOverlay: React.FC<{
  region: string;
  lensMode: "xray_cyan" | "bone_contrast" | "mri_t1" | "mri_t2" | "doc_sharp" | "natural";
  isScanning: boolean;
}> = ({ region, lensMode, isScanning }) => {
  const strokeColor =
    lensMode === "bone_contrast"
      ? "#f8fafc"
      : lensMode === "xray_cyan"
      ? "#67e8f9"
      : "#a5f3fc";
  const fillColor =
    lensMode === "bone_contrast"
      ? "rgba(248, 250, 252, 0.24)"
      : "rgba(103, 232, 249, 0.20)";
  const marrowColor =
    lensMode === "bone_contrast"
      ? "rgba(226, 232, 240, 0.55)"
      : "rgba(165, 243, 252, 0.50)";

  return (
    <svg
      className={`w-full h-full transition-all duration-300 ${
        isScanning ? "opacity-95 scale-[1.02]" : "opacity-80"
      }`}
      viewBox="0 0 240 280"
      fill="none"
    >
      <defs>
        <filter id="maya-bone-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g
        filter="url(#maya-bone-glow)"
        stroke={strokeColor}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {region === "Hand / Wrist" ? (
          <g>
            {/* Radius & Ulna Forearm Bones */}
            <path
              d="M94 268 L98 206 C94 198 108 196 108 206 L106 268 Z"
              fill={fillColor}
              strokeWidth="1.8"
            />
            <path
              d="M124 268 L122 208 C122 199 135 198 134 208 L138 268 Z"
              fill={fillColor}
              strokeWidth="1.8"
            />
            {/* Carpal Wrist Cluster */}
            {[
              [98, 192, 6, 4.5],
              [110, 190, 6.5, 4.5],
              [123, 192, 6, 4.5],
              [103, 181, 6, 4.5],
              [116, 180, 6.5, 4.5],
              [128, 182, 5.5, 4.5],
            ].map(([cx, cy, rx, ry], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={fillColor} strokeWidth="1.4" />
            ))}
            {/* Thumb Metacarpal & Phalanges */}
            <path d="M90 180 L68 152" strokeWidth="6" stroke={fillColor} />
            <path d="M90 180 L68 152" strokeWidth="1.7" />
            <path d="M64 146 L48 122" strokeWidth="5" stroke={fillColor} />
            <path d="M64 146 L48 122" strokeWidth="1.6" />
            <path d="M45 117 L36 100" strokeWidth="4" stroke={fillColor} />
            <path d="M45 117 L36 100" strokeWidth="1.5" />
            {/* 4 Fingers (Metacarpals + Proximal/Middle/Distal Phalanges) */}
            {[
              { x0: 100, y0: 174, x1: 88, y1: 126, x2: 82, y2: 88, x3: 78, y3: 60, x4: 75, y4: 40 },
              { x0: 111, y0: 172, x1: 110, y1: 120, x2: 110, y2: 78, x3: 110, y3: 48, x4: 110, y4: 26 },
              { x0: 122, y0: 174, x1: 132, y1: 124, x2: 138, y2: 84, x3: 142, y3: 56, x4: 145, y4: 36 },
              { x0: 132, y0: 178, x1: 150, y1: 134, x2: 162, y2: 102, x3: 169, y3: 80, x4: 174, y4: 64 },
            ].map((f, idx) => (
              <g key={idx}>
                <line x1={f.x0} y1={f.y0} x2={f.x1} y2={f.y1} stroke={fillColor} strokeWidth="6.5" />
                <line x1={f.x0} y1={f.y0} x2={f.x1} y2={f.y1} strokeWidth="1.7" />
                <circle cx={f.x1} cy={f.y1} r="3.2" fill={marrowColor} strokeWidth="1.2" />
                <line x1={f.x1} y1={f.y1 - 4} x2={f.x2} y2={f.y2} stroke={fillColor} strokeWidth="5.5" />
                <line x1={f.x1} y1={f.y1 - 4} x2={f.x2} y2={f.y2} strokeWidth="1.5" />
                <circle cx={f.x2} cy={f.y2} r="2.7" fill={marrowColor} strokeWidth="1.1" />
                <line x1={f.x2} y1={f.y2 - 3} x2={f.x3} y2={f.y3} stroke={fillColor} strokeWidth="4.6" />
                <line x1={f.x2} y1={f.y2 - 3} x2={f.x3} y2={f.y3} strokeWidth="1.4" />
                <circle cx={f.x3} cy={f.y3} r="2.2" fill={marrowColor} strokeWidth="1" />
                <line x1={f.x3} y1={f.y3 - 2.5} x2={f.x4} y2={f.y4} stroke={fillColor} strokeWidth="3.8" />
                <line x1={f.x3} y1={f.y3 - 2.5} x2={f.x4} y2={f.y4} strokeWidth="1.3" />
              </g>
            ))}
          </g>
        ) : region === "Knee / Joint" ? (
          <g>
            {/* Femur Shaft & Distal Condyles */}
            <path
              d="M106 16 L134 16 L130 98 C142 104 146 122 134 128 C126 131 122 125 120 125 C118 125 114 131 106 128 C94 122 98 104 110 98 Z"
              fill={fillColor}
              strokeWidth="2"
            />
            <line x1="120" y1="22" x2="120" y2="108" stroke={marrowColor} strokeDasharray="3 3" strokeWidth="1.4" />
            {/* Patella (Kneecap) */}
            <ellipse cx="120" cy="126" rx="14" ry="17" fill={fillColor} strokeWidth="2" />
            <ellipse cx="120" cy="126" rx="7" ry="10" stroke={marrowColor} strokeWidth="1" />
            {/* Tibia Plateau & Shaft */}
            <path
              d="M95 148 C108 142 132 142 145 148 L138 164 L132 264 L108 264 L102 164 Z"
              fill={fillColor}
              strokeWidth="2"
            />
            <line x1="120" y1="154" x2="120" y2="258" stroke={marrowColor} strokeDasharray="3 3" strokeWidth="1.4" />
            {/* Fibula */}
            <path
              d="M148 160 C154 160 156 170 151 176 L146 264 L139 264 L143 174 C141 168 143 160 148 160 Z"
              fill={fillColor}
              strokeWidth="1.6"
            />
            {/* Joint Space Reference Dashed Arc */}
            <path d="M84 138 Q120 144 156 138" stroke={marrowColor} strokeDasharray="4 3" strokeWidth="1.1" />
          </g>
        ) : region === "Posture / Back" ? (
          <g>
            {/* Full Cervical, Thoracic, Lumbar Spine Column + Sacrum */}
            {Array.from({ length: 14 }).map((_, i) => {
              const y = 24 + i * 15.5;
              const w = 22 + Math.sin(i * 0.25) * 6;
              return (
                <g key={i}>
                  <rect
                    x={120 - w / 2}
                    y={y}
                    width={w}
                    height={10.5}
                    rx={3.5}
                    fill={fillColor}
                    strokeWidth="1.6"
                  />
                  {/* Spinous & Transverse Processes */}
                  <line x1={120 - w / 2 - 7} y1={y + 5} x2={120 - w / 2} y2={y + 5} strokeWidth="1.5" />
                  <line x1={120 + w / 2} y1={y + 5} x2={120 + w / 2 + 7} y2={y + 5} strokeWidth="1.5" />
                  <circle cx="120" cy={y + 5.2} r="2" fill={marrowColor} strokeWidth="1" />
                </g>
              );
            })}
            {/* Clavicles & Scapulae Wing Outline */}
            <path d="M46 42 Q84 30 116 38" strokeWidth="2" />
            <path d="M194 42 Q156 30 124 38" strokeWidth="2" />
            <path d="M52 54 L92 58 L76 106 Z" fill={fillColor} strokeWidth="1.5" />
            <path d="M188 54 L148 58 L164 106 Z" fill={fillColor} strokeWidth="1.5" />
            {/* Sacrum & Iliac Wings */}
            <path d="M102 242 L138 242 L126 270 L114 270 Z" fill={fillColor} strokeWidth="1.7" />
            <path d="M62 232 Q82 212 104 238 Q92 264 70 256 Z" fill={fillColor} strokeWidth="1.7" />
            <path d="M178 232 Q158 212 136 238 Q148 264 170 256 Z" fill={fillColor} strokeWidth="1.7" />
          </g>
        ) : region === "Head / Skull" || region === "Eye / Face" ? (
          <g>
            {/* Cranium */}
            <path
              d="M72 112 C64 56 88 26 120 26 C152 26 176 56 168 112 L162 146 L148 164 L142 198 C134 210 106 210 98 198 L92 164 L78 146 Z"
              fill={fillColor}
              strokeWidth="2"
            />
            {/* Eye Orbits */}
            <ellipse cx="97" cy="112" rx="15" ry="13" fill="rgba(2, 6, 23, 0.55)" strokeWidth="1.8" />
            <ellipse cx="143" cy="112" rx="15" ry="13" fill="rgba(2, 6, 23, 0.55)" strokeWidth="1.8" />
            {/* Nasal Cavity */}
            <path d="M120 122 L112 146 L128 146 Z" fill="rgba(2, 6, 23, 0.55)" strokeWidth="1.6" />
            {/* Zygomatic Arches */}
            <path d="M74 128 Q90 138 104 134" strokeWidth="1.5" />
            <path d="M166 128 Q150 138 136 134" strokeWidth="1.5" />
            {/* Upper & Lower Jaw Teeth Line */}
            <path d="M96 164 Q120 172 144 164" strokeWidth="1.7" />
            <path d="M98 176 Q120 184 142 176" strokeWidth="1.7" />
            {[102, 109, 116, 124, 131, 138].map((tx) => (
              <line key={tx} x1={tx} y1="163" x2={tx} y2="178" stroke={marrowColor} strokeWidth="1.2" />
            ))}
            {/* Cervical Vertebrae C1-C5 */}
            {[212, 224, 236, 248, 260].map((vy) => (
              <rect key={vy} x="108" y={vy} width="24" height="8" rx="3" fill={fillColor} strokeWidth="1.5" />
            ))}
          </g>
        ) : region === "Chest / Ribs" ? (
          <g>
            {/* Clavicles */}
            <path d="M46 42 Q84 26 116 38" strokeWidth="3.2" />
            <path d="M194 42 Q156 26 124 38" strokeWidth="3.2" />
            {/* Sternum & Manubrium */}
            <path d="M111 40 L129 40 L125 144 L120 156 L115 144 Z" fill={fillColor} strokeWidth="1.8" />
            {/* Thoracic Spine Behind Sternum */}
            {[36, 52, 68, 84, 100, 116, 132, 148, 164, 180, 196, 212].map((y) => (
              <rect key={y} x="111" y={y} width="18" height="10" rx="2.5" stroke={marrowColor} strokeWidth="1.1" />
            ))}
            {/* Ribcage 7 Pairs */}
            {[
              [48, 72, 66],
              [62, 62, 82],
              [78, 52, 98],
              [96, 44, 116],
              [114, 42, 134],
              [132, 48, 152],
              [150, 58, 170],
            ].map(([yTop, xOuter, yBottom], idx) => (
              <g key={idx}>
                <path
                  d={`M114 ${yTop} C${xOuter} ${yTop - 4} ${xOuter - 4} ${yBottom - 6} 114 ${yBottom}`}
                  fill="none"
                  strokeWidth="4.2"
                  stroke={fillColor}
                />
                <path
                  d={`M114 ${yTop} C${xOuter} ${yTop - 4} ${xOuter - 4} ${yBottom - 6} 114 ${yBottom}`}
                  fill="none"
                  strokeWidth="1.5"
                />
                <path
                  d={`M126 ${yTop} C${240 - xOuter} ${yTop - 4} ${240 - xOuter + 4} ${yBottom - 6} 126 ${yBottom}`}
                  fill="none"
                  strokeWidth="4.2"
                  stroke={fillColor}
                />
                <path
                  d={`M126 ${yTop} C${240 - xOuter} ${yTop - 4} ${240 - xOuter + 4} ${yBottom - 6} 126 ${yBottom}`}
                  fill="none"
                  strokeWidth="1.5"
                />
              </g>
            ))}
            {/* Humeral Heads (Shoulders) */}
            <circle cx="42" cy="52" r="10" fill={fillColor} strokeWidth="1.8" />
            <line x1="39" y1="62" x2="32" y2="148" stroke={fillColor} strokeWidth="7" />
            <line x1="39" y1="62" x2="32" y2="148" strokeWidth="1.7" />
            <circle cx="198" cy="52" r="10" fill={fillColor} strokeWidth="1.8" />
            <line x1="201" y1="62" x2="208" y2="148" stroke={fillColor} strokeWidth="7" />
            <line x1="201" y1="62" x2="208" y2="148" strokeWidth="1.7" />
          </g>
        ) : (
          /* Full Body Radiographic Skeleton (Default for Auto Detect & Full Body HUD) */
          <g>
            {/* Skull & Jaw */}
            <ellipse cx="120" cy="28" rx="16" ry="18" fill={fillColor} strokeWidth="1.8" />
            <circle cx="114" cy="26" r="3.4" fill="rgba(2,6,23,0.65)" strokeWidth="1.2" />
            <circle cx="126" cy="26" r="3.4" fill="rgba(2,6,23,0.65)" strokeWidth="1.2" />
            <path d="M113 38 L127 38 L124 46 L116 46 Z" fill={fillColor} strokeWidth="1.3" />
            {/* Cervical Spine & Clavicles */}
            <line x1="120" y1="46" x2="120" y2="148" strokeWidth="3.2" />
            <path d="M84 62 Q102 54 120 60 Q138 54 156 62" strokeWidth="2.4" />
            {/* Sternum & Ribcage */}
            <line x1="120" y1="60" x2="120" y2="112" strokeWidth="4.2" />
            {[
              [68, 92],
              [78, 88],
              [88, 86],
              [98, 90],
              [108, 96],
            ].map(([y, xEdge], i) => (
              <g key={i}>
                <path d={`M118 ${y} Q${xEdge} ${y + 2} 116 ${y + 10}`} strokeWidth="2.4" />
                <path d={`M122 ${y} Q${240 - xEdge} ${y + 2} 124 ${y + 10}`} strokeWidth="2.4" />
              </g>
            ))}
            {/* Lumbar Vertebrae Nodes */}
            {[118, 126, 134, 142].map((y) => (
              <rect key={y} x="115" y={y} width="10" height="5" rx="1.5" fill={fillColor} strokeWidth="1.2" />
            ))}
            {/* Pelvic Girdle */}
            <path
              d="M90 144 Q104 134 118 148 L122 148 Q136 134 150 144 Q152 168 134 170 L120 162 L106 170 Q88 168 90 144 Z"
              fill={fillColor}
              strokeWidth="1.8"
            />
            {/* Left & Right Arms (Humerus -> Elbow -> Radius/Ulna -> Hand) */}
            <circle cx="80" cy="64" r="5" fill={fillColor} strokeWidth="1.5" />
            <line x1="78" y1="68" x2="66" y2="110" stroke={fillColor} strokeWidth="5.5" />
            <line x1="78" y1="68" x2="66" y2="110" strokeWidth="1.6" />
            <circle cx="65" cy="112" r="3.8" fill={marrowColor} strokeWidth="1.2" />
            <line x1="64" y1="116" x2="54" y2="156" strokeWidth="1.6" />
            <line x1="68" y1="116" x2="58" y2="156" strokeWidth="1.4" />
            <path d="M51 158 L46 172 M54 158 L52 174 M58 158 L58 172" strokeWidth="1.2" />

            <circle cx="160" cy="64" r="5" fill={fillColor} strokeWidth="1.5" />
            <line x1="162" y1="68" x2="174" y2="110" stroke={fillColor} strokeWidth="5.5" />
            <line x1="162" y1="68" x2="174" y2="110" strokeWidth="1.6" />
            <circle cx="175" cy="112" r="3.8" fill={marrowColor} strokeWidth="1.2" />
            <line x1="176" y1="116" x2="186" y2="156" strokeWidth="1.6" />
            <line x1="172" y1="116" x2="182" y2="156" strokeWidth="1.4" />
            <path d="M189 158 L194 172 M186 158 L188 174 M182 158 L182 172" strokeWidth="1.2" />

            {/* Left & Right Legs (Femur -> Patella -> Tibia/Fibula -> Foot) */}
            <circle cx="96" cy="166" r="5.5" fill={fillColor} strokeWidth="1.5" />
            <line x1="96" y1="171" x2="94" y2="214" stroke={fillColor} strokeWidth="6.5" />
            <line x1="96" y1="171" x2="94" y2="214" strokeWidth="1.8" />
            <ellipse cx="94" cy="218" rx="4.5" ry="5.5" fill={marrowColor} strokeWidth="1.3" />
            <line x1="93" y1="224" x2="91" y2="264" stroke={fillColor} strokeWidth="5" />
            <line x1="93" y1="224" x2="91" y2="264" strokeWidth="1.6" />
            <line x1="97" y1="224" x2="95" y2="262" strokeWidth="1.1" />
            <path d="M84 268 L96 266 L93 262 Z" fill={fillColor} strokeWidth="1.4" />

            <circle cx="144" cy="166" r="5.5" fill={fillColor} strokeWidth="1.5" />
            <line x1="144" y1="171" x2="146" y2="214" stroke={fillColor} strokeWidth="6.5" />
            <line x1="144" y1="171" x2="146" y2="214" strokeWidth="1.8" />
            <ellipse cx="146" cy="218" rx="4.5" ry="5.5" fill={marrowColor} strokeWidth="1.3" />
            <line x1="147" y1="224" x2="149" y2="264" stroke={fillColor} strokeWidth="5" />
            <line x1="147" y1="224" x2="149" y2="264" strokeWidth="1.6" />
            <line x1="143" y1="224" x2="145" y2="262" strokeWidth="1.1" />
            <path d="M156 268 L144 266 L147 262 Z" fill={fillColor} strokeWidth="1.4" />
          </g>
        )}
      </g>
    </svg>
  );
};

const MriCrossSectionOverlay: React.FC<{
  region: string;
  plane: "AXIAL" | "SAGITTAL" | "CORONAL";
  sliceIndex: number;
  lensMode: string;
  isScanning: boolean;
}> = ({ region, plane, sliceIndex, lensMode, isScanning }) => {
  const pulseScale = 0.92 + ((sliceIndex % 12) / 12) * 0.14;
  const primaryStroke = lensMode === "mri_t2" ? "#a5f3fc" : "#e2e8f0";
  const accentStroke = lensMode === "mri_t2" ? "#c084fc" : "#38bdf8";
  const sliceFill =
    lensMode === "mri_t2" ? "rgba(56, 189, 248, 0.18)" : "rgba(226, 232, 240, 0.16)";

  return (
    <svg
      className={`w-full h-full transition-all duration-300 ${
        isScanning ? "opacity-95 scale-[1.03]" : "opacity-85"
      }`}
      viewBox="0 0 240 240"
      fill="none"
    >
      <defs>
        <filter id="maya-mri-glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer MRI Magnetic Bore Calibration Rings */}
      <g stroke={accentStroke} strokeOpacity="0.45">
        <circle cx="120" cy="120" r="108" strokeDasharray="6 4" strokeWidth="1.2" />
        <circle cx="120" cy="120" r="96" strokeDasharray="2 6" strokeWidth="1" />
        <line x1="12" y1="120" x2="228" y2="120" strokeDasharray="4 4" strokeWidth="0.9" />
        <line x1="120" y1="12" x2="120" y2="228" strokeDasharray="4 4" strokeWidth="0.9" />
      </g>

      <g
        filter="url(#maya-mri-glow)"
        stroke={primaryStroke}
        transform={`translate(120, 120) scale(${pulseScale}) translate(-120, -120)`}
      >
        {plane === "SAGITTAL" ? (
          /* Sagittal Spine / Knee / Brain Cross-Section Profile */
          region === "Knee / Joint" ? (
            <g>
              <path d="M98 28 L138 28 L134 94 C144 102 142 114 128 118 L104 118 C92 112 92 98 98 90 Z" fill={sliceFill} strokeWidth="1.8" />
              <ellipse cx="78" cy="116" rx="10" ry="18" fill={sliceFill} stroke={accentStroke} strokeWidth="1.7" />
              <path d="M92 126 Q116 132 140 126" stroke={accentStroke} strokeWidth="3.5" />
              <path d="M96 136 L138 136 L134 214 L100 214 Z" fill={sliceFill} strokeWidth="1.8" />
            </g>
          ) : (
            <g>
              {/* Sagittal Spinal Canal + Intervertebral Discs */}
              {Array.from({ length: 8 }).map((_, i) => {
                const y = 32 + i * 23;
                const isActiveSlice = Math.abs((sliceIndex % 8) - i) <= 0;
                return (
                  <g key={i}>
                    <rect
                      x="86"
                      y={y}
                      width="38"
                      height="15"
                      rx="3"
                      fill={isActiveSlice ? "rgba(192,132,252,0.32)" : sliceFill}
                      stroke={isActiveSlice ? accentStroke : primaryStroke}
                      strokeWidth="1.6"
                    />
                    <rect
                      x="89"
                      y={y + 16.5}
                      width="32"
                      height="4.5"
                      rx="2"
                      fill={accentStroke}
                      fillOpacity="0.65"
                      stroke="none"
                    />
                    <path d={`M126 ${y + 4} L152 ${y + 10}`} strokeWidth="2.2" />
                  </g>
                );
              })}
              {/* Spinal Cord Signal Line */}
              <path d="M130 26 Q134 120 128 212" stroke={accentStroke} strokeWidth="3" strokeDasharray="4 2" />
            </g>
          )
        ) : plane === "CORONAL" ? (
          /* Coronal Symmetry Cross-Section */
          <g>
            <ellipse cx="120" cy="120" rx="74" ry="86" fill={sliceFill} strokeWidth="1.8" />
            <path d="M62 94 Q90 66 116 94 L116 156 Q86 172 62 146 Z" fill="rgba(2,6,23,0.45)" stroke={accentStroke} strokeWidth="1.6" />
            <path d="M178 94 Q150 66 124 94 L124 156 Q154 172 178 146 Z" fill="rgba(2,6,23,0.45)" stroke={accentStroke} strokeWidth="1.6" />
            <rect x="114" y="42" width="12" height="156" rx="4" fill={sliceFill} strokeWidth="1.6" />
          </g>
        ) : (
          /* AXIAL Cross-Sectional Slice (Brain / Chest / Joint Axial Ring) */
          <g>
            <ellipse cx="120" cy="120" rx="78" ry="88" fill={sliceFill} strokeWidth="2" />
            <ellipse cx="120" cy="120" rx="64" ry="74" stroke={accentStroke} strokeDasharray="3 2" strokeWidth="1.4" />
            {/* Ventricles / Central Chambers */}
            <path
              d="M114 96 C98 86 92 108 106 118 C92 128 98 150 114 140 Z"
              fill="rgba(2,6,23,0.65)"
              stroke={accentStroke}
              strokeWidth="1.7"
            />
            <path
              d="M126 96 C142 86 148 108 134 118 C148 128 142 150 126 140 Z"
              fill="rgba(2,6,23,0.65)"
              stroke={accentStroke}
              strokeWidth="1.7"
            />
            <line x1="120" y1="36" x2="120" y2="204" stroke={accentStroke} strokeWidth="1.2" strokeDasharray="3 3" />
          </g>
        )}
      </g>
    </svg>
  );
};

const InternalLaserBodyOverlay: React.FC<{
  region: string;
  scannerMode: ScannerModeType;
  isScanning: boolean;
  beamDuration: string;
}> = ({ region, scannerMode, isScanning, beamDuration }) => {
  const isMri = scannerMode === "mri_machine";
  const laserPrimary = isMri ? "#c084fc" : "#22d3ee";
  const laserCore = isMri ? "#38bdf8" : "#34d399";

  // Anatomical internal targets inside the body/part silhouette where lasers converge
  const targets =
    region === "Head / Skull"
      ? [
          { x: 120, y: 78, label: "CRANIAL CORE" },
          { x: 102, y: 112, label: "OPTIC L" },
          { x: 138, y: 112, label: "OPTIC R" },
          { x: 120, y: 168, label: "CERVICAL C2" },
        ]
      : region === "Knee / Joint"
      ? [
          { x: 120, y: 84, label: "FEMUR CORE" },
          { x: 120, y: 128, label: "PATELLA" },
          { x: 120, y: 146, label: "JOINT SPACE" },
          { x: 120, y: 204, label: "TIBIA SHAFT" },
        ]
      : region === "Hand / Wrist"
      ? [
          { x: 110, y: 92, label: "PHALANGES" },
          { x: 114, y: 148, label: "METACARPAL" },
          { x: 114, y: 186, label: "CARPAL LOCK" },
          { x: 114, y: 236, label: "RADIUS/ULNA" },
        ]
      : region === "Chest / Ribs"
      ? [
          { x: 120, y: 58, label: "CLAVICLE" },
          { x: 86, y: 104, label: "THORAX L" },
          { x: 154, y: 104, label: "THORAX R" },
          { x: 120, y: 124, label: "STERNUM CORE" },
        ]
      : [
          { x: 120, y: 34, label: "CRANIAL" },
          { x: 120, y: 88, label: "THORACIC" },
          { x: 120, y: 144, label: "LUMBAR CORE" },
          { x: 120, y: 214, label: "JOINT AXIS" },
        ];

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* Precision Optical Multi-Laser SVG Firing Into Internal Anatomy */}
      <svg className="w-full h-full" viewBox="0 0 240 280" preserveAspectRatio="none" fill="none">
        <defs>
          <filter id="maya-laser-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="maya-laser-sheet" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={laserCore} stopOpacity="0" />
            <stop offset="50%" stopColor={laserCore} stopOpacity={isScanning ? "0.85" : "0.55"} />
            <stop offset="100%" stopColor={laserCore} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Left & Right Optical Laser Diode Emitters Converging Inside Body */}
        <g filter="url(#maya-laser-glow)">
          {targets.map((pt, i) => {
            const leftEmitterY = 48 + i * 58;
            const rightEmitterY = 48 + i * 58;
            return (
              <g key={pt.label}>
                {/* Emitter Source Dots */}
                <circle cx="4" cy={leftEmitterY} r="2.6" fill={laserCore} />
                <circle cx="236" cy={rightEmitterY} r="2.6" fill={laserPrimary} />

                {/* Converging Laser Beams Penetrating Into Body Core */}
                <line
                  x1="4"
                  y1={leftEmitterY}
                  x2={pt.x}
                  y2={pt.y}
                  stroke={laserCore}
                  strokeWidth={isScanning ? "1.6" : "0.95"}
                  strokeOpacity={isScanning ? "0.92" : "0.52"}
                  strokeDasharray={i % 2 === 0 ? "none" : "6 4"}
                />
                <line
                  x1="236"
                  y1={rightEmitterY}
                  x2={pt.x}
                  y2={pt.y}
                  stroke={laserPrimary}
                  strokeWidth={isScanning ? "1.6" : "0.95"}
                  strokeOpacity={isScanning ? "0.92" : "0.52"}
                  strokeDasharray={i % 2 === 1 ? "none" : "6 4"}
                />

                {/* Top Axial-to-Core Vertical Laser Probe */}
                {i < 2 && (
                  <line
                    x1="120"
                    y1="2"
                    x2={pt.x}
                    y2={pt.y}
                    stroke={laserCore}
                    strokeWidth={isScanning ? "1.4" : "0.85"}
                    strokeOpacity="0.65"
                  />
                )}

                {/* Internal Anatomical Target Lock Ring Inside Body */}
                <g className="animate-laser-lock">
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isScanning ? "8" : "6"}
                    stroke={laserCore}
                    strokeWidth="1.2"
                    strokeDasharray="3 2"
                    fill="rgba(16, 185, 129, 0.08)"
                  />
                  <circle cx={pt.x} cy={pt.y} r="2.1" fill="#ffffff" />
                </g>
              </g>
            );
          })}
        </g>

        {/* Internal Volumetric Cross-Section Laser Depth Sheet */}
        <g className="animate-laser-depth" style={{ animationDuration: beamDuration }}>
          <rect x="24" y="132" width="192" height="16" fill="url(#maya-laser-sheet)" opacity="0.4" />
          <line
            x1="16"
            y1="140"
            x2="224"
            y2="140"
            stroke="#ffffff"
            strokeWidth={isScanning ? "2.1" : "1.3"}
            strokeOpacity="0.9"
          />
          <line
            x1="28"
            y1="145"
            x2="212"
            y2="145"
            stroke={laserCore}
            strokeWidth="0.9"
            strokeDasharray="4 4"
            strokeOpacity="0.8"
          />
        </g>
      </svg>

      {/* Internal Laser Depth HUD Badge */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/85 border border-emerald-400/45 text-[8.5px] font-mono text-emerald-200 tracking-wider whitespace-nowrap shadow-[0_0_12px_rgba(16,185,129,0.35)]">
        {isScanning
          ? "MULTI-LASER CORE SCANNING INSIDE BODY..."
          : `LASER CORE LOCK • ${targets[1]?.label || "INTERNAL"}`}
      </div>
    </div>
  );
};

export const BodyWellnessScannerModal: React.FC<BodyWellnessScannerModalProps> = ({
  isOpen,
  onClose,
  userName = "jaan",
  onAnnounceVoice,
  onSwitchToPriceScanner,
  initialScannerMode = "auto",
  voiceCommandAction = null,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const lastHandledVoiceIdRef = useRef<number>(0);

  const [isFullscreen, setIsFullscreen] = useState(true);
  const [showAllFeatures, setShowAllFeatures] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [zoom, setZoom] = useState<number>(1.0);
  const [scanIntensity, setScanIntensity] = useState<number>(5);
  const [showBoneLayer, setShowBoneLayer] = useState<boolean>(true);
  const [showRaysLayer, setShowRaysLayer] = useState<boolean>(true);
  const [streamResolution, setStreamResolution] = useState<string>("1920×1080 FHD");
  const [scannerMode, setScannerMode] = useState<ScannerModeType>(initialScannerMode);
  const [mriPlane, setMriPlane] = useState<"AXIAL" | "SAGITTAL" | "CORONAL">("AXIAL");
  const [mriSlice, setMriSlice] = useState<number>(12);
  const [lensMode, setLensMode] = useState<
    "xray_cyan" | "bone_contrast" | "mri_t1" | "mri_t2" | "doc_sharp" | "natural"
  >(initialScannerMode === "mri_machine" ? "mri_t2" : "xray_cyan");
  const [selectedRegion, setSelectedRegion] = useState<string>("Auto Detect");
  const [symptomNote, setSymptomNote] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [copiedResultId, setCopiedResultId] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<BodyWellnessScanResult | null>(null);
  const [history, setHistory] = useState<BodyWellnessScanResult[]>(() => {
    try {
      const saved = localStorage.getItem("maya_body_wellness_history_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("maya_body_wellness_history_v1", JSON.stringify(history.slice(0, 30)));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopStream();
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            frameRate: { ideal: 30 },
          },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraError(
          "Live camera access available nahi hai — aap Upload X-Ray / Body Photo button se koi bhi Full-HD photo scan kar sakte hain."
        );
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setLatestResult(null);
      setScanError(null);
      return;
    }
    startCamera(facingMode);
    return () => stopStream();
  }, [isOpen, facingMode, startCamera, stopStream]);

  // Apply clean hidden-controls defaults + initial scanner mode whenever opened
  useEffect(() => {
    if (!isOpen) return;
    setShowAllFeatures(false);
    setScannerMode(initialScannerMode);
    if (initialScannerMode === "mri_machine") {
      setSelectedRegion("Posture / Back");
      setLensMode("mri_t2");
      setMriPlane("AXIAL");
      setMriSlice(12);
      setShowRaysLayer(true);
      setShowBoneLayer(true);
    } else if (initialScannerMode === "lab_report") {
      setSelectedRegion("Hospital Lab Report");
      setLensMode("doc_sharp");
      setShowBoneLayer(false);
      setShowRaysLayer(true);
    } else if (initialScannerMode === "xray_film") {
      setSelectedRegion("Real X-Ray / Report");
      setLensMode("bone_contrast");
      setShowBoneLayer(false);
      setShowRaysLayer(true);
    } else {
      setSelectedRegion("Auto Detect");
      setLensMode("xray_cyan");
      setShowBoneLayer(true);
      setShowRaysLayer(true);
    }
  }, [isOpen, initialScannerMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const analyzeImageBase64 = useCallback(
    async (base64: string, mimeType: string) => {
      setIsScanning(true);
      setScanError(null);
      try {
        const resp = await fetch("/api/scan-body-wellness", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            bodyRegion: selectedRegion,
            scannerMode,
            mriPlane,
            mriSliceIndex: mriSlice,
            symptomNote: symptomNote.trim(),
            userName,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          const errMsg = data?.error || `Scan error (${resp.status})`;
          setScanError(errMsg);
          onAnnounceVoice?.(
            resp.status === 429
              ? "Abhi live vision requests thodi zyada ho gayi hain — kripya kuch seconds baad dubara scan karein."
              : "Photo clear nahi aa paaya — thodi roshni me dubara scan karein."
          );
          return;
        }

        const item: BodyWellnessScanResult = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          scanType: data.scanType || "Hospital Lab & Body Scanner",
          matchedAnatomyRegion: data.matchedAnatomyRegion || undefined,
          reportMetadata: data.reportMetadata || undefined,
          labFindings: Array.isArray(data.labFindings) ? data.labFindings : undefined,
          injuryDetected: typeof data.injuryDetected === "boolean" ? data.injuryDetected : undefined,
          injuryType: data.injuryType || undefined,
          areaDetected: data.areaDetected || selectedRegion,
          problemIdentified: data.problemIdentified || undefined,
          observedCondition: data.observedCondition || "Visible check completed.",
          possibleCauses: Array.isArray(data.possibleCauses) ? data.possibleCauses : undefined,
          severityLevel: data.severityLevel || "Normal / Wellness",
          howToSolveSteps: Array.isArray(data.howToSolveSteps)
            ? data.howToSolveSteps
            : ["Thoda rest karein aur area ko saaf rakhein."],
          whenToSeeDoctor:
            data.whenToSeeDoctor ||
            "Agar tez dard, sujan, ya bukhar ho to turant qualified doctor ko dikhayein.",
          disclaimer:
            data.disclaimer ||
            "Note: J.A.R.V.I.S. summarizes visible reports and external surface cues for guidance — please confirm results with a qualified doctor/lab.",
          mayaVoiceSummary: data.mayaVoiceSummary || "",
          bodyRegion: selectedRegion,
          scannedAt: Date.now(),
        };

        setLatestResult(item);
        setHistory((prev) => [item, ...prev].slice(0, 30));

        if (item.mayaVoiceSummary) {
          onAnnounceVoice?.(item.mayaVoiceSummary);
        } else {
          onAnnounceVoice?.(
            `${item.areaDetected} check ho gaya hai. ${item.problemIdentified || item.observedCondition} Zaroorat ho to doctor se checkup zaroor karwayein.`
          );
        }
      } catch (err: any) {
        setScanError(err?.message || "Network error during wellness scan.");
      } finally {
        setIsScanning(false);
      }
    },
    [onAnnounceVoice, scannerMode, mriPlane, mriSlice, selectedRegion, symptomNote, userName]
  );

  const handleCopyReportSummary = useCallback((res: BodyWellnessScanResult) => {
    const labLines = (res.labFindings || [])
      .map((f) => `- ${f.parameter}: ${f.measuredValue} (Ref: ${f.normalRange}) [${f.status}] — ${f.note}`)
      .join("\n");
    const summaryText = [
      `J.A.R.V.I.S. HOSPITAL LAB & X-RAY SUMMARY (${res.areaDetected})`,
      res.reportMetadata?.labOrHospitalName ? `Lab/Hospital: ${res.reportMetadata.labOrHospitalName}` : "",
      res.problemIdentified ? `Issue Found: ${res.problemIdentified}` : "",
      `Condition: ${res.observedCondition}`,
      labLines ? `\nLab Parameters:\n${labLines}` : "",
      `\nSolution / Care Steps:\n${res.howToSolveSteps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
      `\nDoctor Guidance: ${res.whenToSeeDoctor}`,
    ]
      .filter(Boolean)
      .join("\n");
    navigator.clipboard?.writeText(summaryText).catch(() => {});
    setCopiedResultId(res.id);
    setTimeout(() => setCopiedResultId(null), 2000);
  }, []);

  const handleCaptureAndScan = useCallback(() => {
    if (!videoRef.current || isScanning) return;
    const video = videoRef.current;
    const w = video.videoWidth || 1920;
    const h = video.videoHeight || 1080;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (zoom > 1.05) {
      const cropW = w / zoom;
      const cropH = h / zoom;
      const sx = (w - cropW) / 2;
      const sy = (h - cropH) / 2;
      ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, w, h);
    } else {
      ctx.drawImage(video, 0, 0, w, h);
    }

    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const base64 = dataUrl.split(",")[1];
    if (base64) {
      analyzeImageBase64(base64, "image/jpeg");
    }
  }, [analyzeImageBase64, isScanning, zoom]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const base64 = dataUrl.split(",")[1];
      if (base64) {
        analyzeImageBase64(base64, file.type || "image/jpeg");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const captureRef = useRef(handleCaptureAndScan);
  useEffect(() => {
    captureRef.current = handleCaptureAndScan;
  }, [handleCaptureAndScan]);

  // Execute Maya voice commands directly inside scanner even when manual features are hidden
  useEffect(() => {
    if (!isOpen || !voiceCommandAction) return;
    if (voiceCommandAction.id === lastHandledVoiceIdRef.current) return;
    lastHandledVoiceIdRef.current = voiceCommandAction.id;

    const cmd = voiceCommandAction.command.toLowerCase().trim();

    if (
      /\b(?:show|open|dikhao|unhide)\b/i.test(cmd) &&
      /\b(?:feature|features|control|controls|button|buttons|option|options|menu)\b/i.test(cmd)
    ) {
      setShowAllFeatures(true);
      onAnnounceVoice?.("Scanner ke saare hidden features aur controls screen par show kar diye hain!");
      return;
    }

    if (
      /\b(?:hide|chupao|chhupao|clean)\b/i.test(cmd) &&
      /\b(?:feature|features|control|controls|button|buttons|option|options|menu|view)\b/i.test(cmd)
    ) {
      setShowAllFeatures(false);
      onAnnounceVoice?.("Scanner ke extra features hide kar diye hain — saare functions voice par work karte rahenge!");
      return;
    }

    if (
      /\b(?:scan\s*karo|scan\s*now|start\s*scan|capture|photo\s*lo|check\s*karo|laser\s*scan|andar\s*scan|internal\s*scan|jism\s*scan)\b/i.test(
        cmd
      ) ||
      /^(?:(?:maya|jarvis)\s+)?scan(?:\s+mri|\s+body|\s+report|\s+laser)?$/i.test(cmd)
    ) {
      setShowRaysLayer(true);
      if (!cameraError) {
        onAnnounceVoice?.(
          "Internal multi-laser aur Full HD scan shuru kar rahi hoon — abhi andar ke structure, problem aur hal batati hoon!"
        );
        captureRef.current();
      } else {
        onAnnounceVoice?.("Gallery se X-Ray, MRI ya Lab Report upload window khol rahi hoon.");
        uploadInputRef.current?.click();
      }
      return;
    }

    if (/\baxial\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setMriPlane("AXIAL");
      setLensMode((prev) => (prev === "mri_t1" ? "mri_t1" : "mri_t2"));
      setShowRaysLayer(true);
      onAnnounceVoice?.("MRI Axial slice cross-section view active kar diya hai.");
      return;
    }

    if (/\bsagittal\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setMriPlane("SAGITTAL");
      setLensMode((prev) => (prev === "mri_t1" ? "mri_t1" : "mri_t2"));
      setShowRaysLayer(true);
      onAnnounceVoice?.("MRI Sagittal spine aur joint slice view active kar diya hai.");
      return;
    }

    if (/\bcoronal\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setMriPlane("CORONAL");
      setLensMode((prev) => (prev === "mri_t1" ? "mri_t1" : "mri_t2"));
      setShowRaysLayer(true);
      onAnnounceVoice?.("MRI Coronal front slice view active kar diya hai.");
      return;
    }

    const sliceNumMatch = cmd.match(/\bslice\s*(?:number|no\.?)?\s*(\d{1,2})\b/i);
    if (sliceNumMatch) {
      const targetSlice = Math.min(24, Math.max(1, parseInt(sliceNumMatch[1], 10)));
      setScannerMode("mri_machine");
      setMriSlice(targetSlice);
      onAnnounceVoice?.(`MRI slice ${targetSlice} by 24 par set kar diya hai.`);
      return;
    }

    if (/\bslice\b/i.test(cmd) && /\b(?:badha|up|next|agla|aage|zyada|increase)\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setMriSlice((prev) => {
        const next = Math.min(24, prev + 2);
        onAnnounceVoice?.(`MRI slice badha kar ${next} kar diya hai.`);
        return next;
      });
      return;
    }

    if (/\bslice\b/i.test(cmd) && /\b(?:kam|down|prev|previous|piche|pichla|decrease)\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setMriSlice((prev) => {
        const next = Math.max(1, prev - 2);
        onAnnounceVoice?.(`MRI slice kam karke ${next} kar diya hai.`);
        return next;
      });
      return;
    }

    if (/\bt1\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setLensMode("mri_t1");
      onAnnounceVoice?.("MRI T1 Dark contrast filter active.");
      return;
    }

    if (/\bt2\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setLensMode("mri_t2");
      onAnnounceVoice?.("MRI T2 Fluid contrast filter active.");
      return;
    }

    if (/\b(?:natural|normal\s*color)\b/i.test(cmd)) {
      setLensMode("natural");
      onAnnounceVoice?.("Natural full HD camera color active.");
      return;
    }

    if (/\b(?:rays?|beam|lasers?)\b/i.test(cmd) && /\b(?:off|band|hide|remove)\b/i.test(cmd)) {
      setShowRaysLayer(false);
      onAnnounceVoice?.("Scanner optical lasers aur rays off kar di hain.");
      return;
    }

    if (/\b(?:rays?|beam|lasers?)\b/i.test(cmd) && /\b(?:on|chalu|show|start)\b/i.test(cmd)) {
      setShowRaysLayer(true);
      onAnnounceVoice?.("Internal scanning lasers aur optical rays on kar di hain.");
      return;
    }

    if (/\b(?:bones?|haddi|haddiyan)\b/i.test(cmd) && /\b(?:off|band|hide)\b/i.test(cmd)) {
      setShowBoneLayer(false);
      onAnnounceVoice?.("Bones HUD layer hide kar diya hai.");
      return;
    }

    if (/\b(?:bones?|haddi|haddiyan)\b/i.test(cmd)) {
      setShowBoneLayer(true);
      if (scannerMode === "mri_machine") {
        setScannerMode("body_surface");
      }
      onAnnounceVoice?.("Radiographic Bones HUD overlay visible kar diya hai.");
      return;
    }

    const intensityMatch = cmd.match(/\b(?:intensity|speed)\s*(\d{1,2})\b/i);
    if (intensityMatch) {
      const nextInt = Math.min(10, Math.max(1, parseInt(intensityMatch[1], 10)));
      setScanIntensity(nextInt);
      onAnnounceVoice?.(`Scan intensity ${nextInt} of 10 set kar di hai.`);
      return;
    }

    if (/\b(?:intensity|speed|tez|fast)\b/i.test(cmd) && !/\b(?:slow|kam)\b/i.test(cmd)) {
      setScanIntensity((prev) => {
        const next = Math.min(10, prev + 2);
        onAnnounceVoice?.(`Scan intensity tez karke ${next} of 10 kar di hai.`);
        return next;
      });
      return;
    }

    if (/\b(?:slow|intensity\s*kam|speed\s*kam)\b/i.test(cmd)) {
      setScanIntensity((prev) => {
        const next = Math.max(1, prev - 2);
        onAnnounceVoice?.(`Scan intensity kam karke ${next} of 10 kar di hai.`);
        return next;
      });
      return;
    }

    if (/\bzoom\b/i.test(cmd)) {
      const zMatch = cmd.match(/(\d+(?:\.\d+)?)/);
      if (/\b(?:reset|normal|1x)\b/i.test(cmd)) {
        setZoom(1.0);
        onAnnounceVoice?.("Scanner zoom normal 1x kar diya hai.");
      } else if (/\b(?:out|kam|minus|piche|decrease)\b/i.test(cmd)) {
        setZoom((z) => {
          const next = zMatch ? Math.max(1, Math.min(6, parseFloat(zMatch[1]))) : Math.max(1, +(z - 1).toFixed(1));
          onAnnounceVoice?.(`Scanner zoom kam karke ${next.toFixed(1)}x kar diya hai.`);
          return next;
        });
      } else {
        setZoom((z) => {
          const next = zMatch ? Math.max(1, Math.min(6, parseFloat(zMatch[1]))) : Math.min(6, +(z + 1).toFixed(1));
          onAnnounceVoice?.(`Scanner zoom ${next.toFixed(1)}x set kar diya hai.`);
          return next;
        });
      }
      return;
    }

    if (/\b(?:flip|front\s*camera|back\s*camera|camera\s*ghumao)\b/i.test(cmd)) {
      setFacingMode((prev) => {
        const next = prev === "environment" ? "user" : "environment";
        onAnnounceVoice?.(next === "user" ? "Front selfie camera switch kar diya hai." : "Back HD camera switch kar diya hai.");
        return next;
      });
      return;
    }

    if (/\b(?:lab\s*report|blood\s*report|hospital\s*lab)\b/i.test(cmd)) {
      setScannerMode("lab_report");
      setSelectedRegion("Hospital Lab Report");
      setLensMode("doc_sharp");
      setShowBoneLayer(false);
      onAnnounceVoice?.("Hospital Lab Report mode active kar diya hai.");
      return;
    }

    if (/\b(?:x\s*-?\s*ray|xray)\b/i.test(cmd)) {
      setScannerMode("xray_film");
      setSelectedRegion("Real X-Ray / Report");
      setLensMode("bone_contrast");
      setShowRaysLayer(true);
      onAnnounceVoice?.("X-Ray Film aur contrast mode active kar diya hai.");
      return;
    }

    if (/\bmri\b/i.test(cmd)) {
      setScannerMode("mri_machine");
      setLensMode("mri_t2");
      setShowRaysLayer(true);
      onAnnounceVoice?.("MRI Machine mode active aur visible hai!");
      return;
    }

    if (/\b(?:chest|ribs|seena)\b/i.test(cmd)) {
      setSelectedRegion("Chest / Ribs");
      onAnnounceVoice?.("Chest aur Ribs view select kar diya hai.");
    } else if (/\b(?:hand|wrist|haath)\b/i.test(cmd)) {
      setSelectedRegion("Hand / Wrist");
      onAnnounceVoice?.("Hand aur Wrist anatomy select kar di hai.");
    } else if (/\b(?:knee|joint|ghutna)\b/i.test(cmd)) {
      setSelectedRegion("Knee / Joint");
      onAnnounceVoice?.("Knee aur Joint view select kar diya hai.");
    } else if (/\b(?:spine|back|kamar)\b/i.test(cmd)) {
      setSelectedRegion("Posture / Back");
      onAnnounceVoice?.("Spine aur Back MRI/Bone view select kar diya hai.");
    } else if (/\b(?:skull|head|sar)\b/i.test(cmd)) {
      setSelectedRegion("Head / Skull");
      onAnnounceVoice?.("Head aur Skull view select kar diya hai.");
    }
  }, [isOpen, voiceCommandAction, cameraError, scannerMode, onAnnounceVoice]);

  if (!isOpen) return null;

  const horizontalBeamDuration = `${Math.max(0.55, 3.6 - scanIntensity * 0.3).toFixed(2)}s`;
  const verticalBeamDuration = `${Math.max(0.75, 4.4 - scanIntensity * 0.35).toFixed(2)}s`;
  const reticleSweepDuration = `${Math.max(0.8, 3.8 - scanIntensity * 0.28).toFixed(2)}s`;
  const activeBoneRegion =
    selectedRegion === "Auto Detect" && latestResult?.matchedAnatomyRegion
      ? latestResult.matchedAnatomyRegion
      : selectedRegion;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-3 sm:p-6"
      } bg-slate-950/95 backdrop-blur-md animate-fade-in select-none`}
    >
      <div
        className={`relative w-full ${
          isFullscreen
            ? "h-full max-w-none max-h-none rounded-none border-none"
            : "max-w-5xl h-[92vh] rounded-3xl border border-cyan-500/35"
        } bg-black shadow-[0_0_60px_rgba(6,182,212,0.35)] overflow-hidden flex flex-col`}
      >
        {/* Top Bio-HUD Header */}
        <div className="relative z-20 px-4 sm:px-6 py-3 bg-gradient-to-b from-slate-950 via-slate-950/85 to-slate-950/60 border-b border-cyan-500/20 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl border flex items-center justify-center ${
                scannerMode === "mri_machine"
                  ? "bg-violet-500/20 border-violet-400/50 text-violet-300 shadow-[0_0_15px_rgba(139,92,246,0.4)]"
                  : "bg-cyan-500/20 border-cyan-400/50 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.35)]"
              }`}
            >
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {scannerMode === "mri_machine"
                    ? "J.A.R.V.I.S. MRI Machine Scanner"
                    : "J.A.R.V.I.S. Hospital Lab & X-Ray Scanner"}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 font-bold">
                  {streamResolution}
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                    scannerMode === "mri_machine"
                      ? "bg-violet-500/25 text-violet-200 border-violet-400/45"
                      : "bg-cyan-500/20 text-cyan-200 border-cyan-400/35"
                  }`}
                >
                  {scannerMode === "mri_machine"
                    ? `MRI ${mriPlane} • SLICE ${mriSlice}/24`
                    : "VOICE COMMAND ACTIVE"}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                {showAllFeatures
                  ? "Blood/CBC/Sugar Lab Reports, Real X-Ray & MRI Films ya body part scan karein — parameters, problem & hal paayein"
                  : 'J.A.R.V.I.S. voice se control karein: "Scan", "Axial", "Sagittal", "Slice 18", "Zoom in", "Features dikhao"'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {showAllFeatures && (
              <>
                {onSwitchToPriceScanner && (
                  <button
                    onClick={onSwitchToPriceScanner}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-400/40 text-xs font-semibold cursor-pointer"
                  >
                    Price & Profit Cam
                  </button>
                )}

                <button
                  onClick={() => setShowRaysLayer((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                    showRaysLayer
                      ? "bg-cyan-500/25 text-cyan-100 border-cyan-300/60 shadow-[0_0_12px_rgba(34,211,238,0.4)]"
                      : "bg-white/10 text-slate-300 border-white/15 hover:bg-white/20"
                  }`}
                  title="Toggle Visible X-Ray Emitter Beams & Scan Rays"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{showRaysLayer ? "Rays: ON" : "Rays: OFF"}</span>
                </button>

                <button
                  onClick={() => setShowBoneLayer((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                    showBoneLayer
                      ? "bg-sky-500/25 text-sky-100 border-sky-300/60 shadow-[0_0_12px_rgba(56,189,248,0.35)]"
                      : "bg-white/10 text-slate-300 border-white/15 hover:bg-white/20"
                  }`}
                  title="Toggle Radiographic Bone Anatomy Overlay"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{showBoneLayer ? "Bones HUD: ON" : "Bones HUD: OFF"}</span>
                </button>

                <button
                  onClick={() =>
                    setLensMode((prev) =>
                      prev === "xray_cyan"
                        ? "bone_contrast"
                        : prev === "bone_contrast"
                        ? "mri_t1"
                        : prev === "mri_t1"
                        ? "mri_t2"
                        : prev === "mri_t2"
                        ? "doc_sharp"
                        : prev === "doc_sharp"
                        ? "natural"
                        : "xray_cyan"
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                    lensMode !== "natural"
                      ? "bg-cyan-500/25 text-cyan-200 border-cyan-400/60 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                      : "bg-white/10 text-slate-300 border-white/15 hover:bg-white/20"
                  }`}
                  title="Cycle Lens: Cyan X-Ray / Bone Contrast / MRI T1 / MRI T2 / Doc Sharp / Natural"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>
                    {lensMode === "xray_cyan"
                      ? "Cyan X-Ray HUD"
                      : lensMode === "bone_contrast"
                      ? "Bone Contrast"
                      : lensMode === "mri_t1"
                      ? "MRI T1 Dark"
                      : lensMode === "mri_t2"
                      ? "MRI T2 Fluid"
                      : lensMode === "doc_sharp"
                      ? "Doc / Lab Sharp"
                      : "Natural Color"}
                  </span>
                </button>

                <button
                  onClick={() =>
                    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))
                  }
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  title="Flip Front / Back Camera"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </>
            )}

            <button
              onClick={() => setShowAllFeatures((prev) => !prev)}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                showAllFeatures
                  ? "bg-cyan-500/30 text-cyan-100 border-cyan-400/60"
                  : "bg-white/10 hover:bg-white/20 text-slate-200 border-white/20"
              }`}
              title={showAllFeatures ? "Hide Manual Feature Buttons" : "Show All Hidden Scanner Features"}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>{showAllFeatures ? "Hide Features" : "Features"}</span>
            </button>

            <button
              onClick={onClose}
              className="px-2.5 py-2 rounded-xl bg-rose-500/25 hover:bg-rose-500/50 border border-rose-400/60 text-white cursor-pointer flex items-center gap-1 text-xs font-bold shrink-0 shadow-[0_0_12px_rgba(244,63,94,0.3)]"
              title="Close Scanner & Return to J.A.R.V.I.S. Front"
              aria-label="Back to J.A.R.V.I.S. Front"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">J.A.R.V.I.S.</span>
            </button>
          </div>
        </div>

        {/* Honest Clinical Capability Notice (Visible when Features drawer is expanded) */}
        {showAllFeatures && (
          <div className="relative z-20 px-4 sm:px-6 py-1.5 bg-amber-950/60 border-b border-amber-500/25 text-[11px] text-amber-200 flex items-center gap-2">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>
              Note: Phone camera real X-ray radiation ya MRI magnet field nahi bana sakta — ye visible surface, hospital lab reports, aur real X-Ray/MRI film photos ko samjhane ke liye HUD companion hai.
            </span>
          </div>
        )}

        {/* Live Camera Stage */}
        <div className="relative flex-1 overflow-hidden flex items-center justify-center bg-slate-950">
          {/* Always-Available Floating Cross Option Back to J.A.R.V.I.S. Front */}
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-40 px-3 py-1.5 rounded-xl bg-slate-950/90 hover:bg-rose-600/80 border border-rose-400/70 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(244,63,94,0.45)] cursor-pointer backdrop-blur-md transition-colors"
            title="Wapis J.A.R.V.I.S. Front par jaayein"
            aria-label="Close Scanner to J.A.R.V.I.S. Front"
          >
            <X className="w-4 h-4 text-rose-300" />
            <span>J.A.R.V.I.S. Front</span>
          </button>
          {cameraError ? (
            <div className="p-6 max-w-md text-center space-y-4 z-30 rounded-3xl bg-slate-950/85 border border-cyan-400/35 backdrop-blur-md shadow-[0_0_40px_rgba(6,182,212,0.25)]">
              <HeartPulse className="w-12 h-12 text-cyan-400 mx-auto opacity-85" />
              <p className="text-xs text-slate-200 leading-relaxed">{cameraError}</p>
              <button
                onClick={() => uploadInputRef.current?.click()}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center gap-2 shadow-[0_0_20px_rgba(34,211,238,0.45)]"
              >
                <Upload className="w-4 h-4" />
                <span>Upload X-Ray / Report / Body Photo</span>
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (v.videoWidth && v.videoHeight) {
                  const tag = v.videoHeight >= 1080 ? "FULL HD" : v.videoHeight >= 720 ? "HD" : "CAM";
                  setStreamResolution(`${v.videoWidth}×${v.videoHeight} ${tag}`);
                }
              }}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center center",
                filter:
                  lensMode === "xray_cyan"
                    ? "contrast(1.65) brightness(0.92) invert(0.9) hue-rotate(175deg) saturate(1.5)"
                    : lensMode === "bone_contrast"
                    ? "grayscale(1) contrast(2.2) brightness(0.95) invert(0.92)"
                    : lensMode === "mri_t1"
                    ? "grayscale(1) contrast(2.35) brightness(0.9)"
                    : lensMode === "mri_t2"
                    ? "contrast(2.1) brightness(0.95) invert(0.88) hue-rotate(195deg) saturate(1.35)"
                    : lensMode === "doc_sharp"
                    ? "contrast(1.45) brightness(1.08) saturate(0.85)"
                    : "none",
                transition: "transform 220ms ease-out, filter 220ms ease-out",
              }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Visible Radiographic Emitter Fan Rays & Live Optical Scan Beams */}
          {(showRaysLayer || isScanning) && (
            <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">
              {/* Conical X-Ray Emitter Rays fanning from top emitter aperture across scanner */}
              <svg
                className="absolute inset-0 w-full h-full animate-xray-rays-pulse"
                style={{ animationDuration: reticleSweepDuration }}
                viewBox="0 0 1000 600"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="maya-ray-cone" x1="0.5" y1="0" x2="0.5" y2="1">
                    <stop offset="0%" stopColor="rgba(103, 232, 249, 0.36)" />
                    <stop offset="55%" stopColor="rgba(34, 211, 238, 0.14)" />
                    <stop offset="100%" stopColor="rgba(6, 182, 212, 0)" />
                  </linearGradient>
                  <linearGradient id="maya-ray-side" x1="0" y1="0.5" x2="1" y2="0.5">
                    <stop offset="0%" stopColor="rgba(56, 189, 248, 0.25)" />
                    <stop offset="50%" stopColor="rgba(103, 232, 249, 0.08)" />
                    <stop offset="100%" stopColor="rgba(56, 189, 248, 0.25)" />
                  </linearGradient>
                </defs>

                {/* Primary Emitter Cone Fill */}
                <polygon points="500,0 80,600 920,600" fill="url(#maya-ray-cone)" />

                {/* Diverging Visible Emitter Beam Rays */}
                {[90, 190, 290, 395, 500, 605, 710, 810, 910].map((targetX, idx) => (
                  <line
                    key={targetX}
                    x1="500"
                    y1="0"
                    x2={targetX}
                    y2="600"
                    stroke={idx === 4 ? "rgba(224, 242, 254, 0.65)" : "rgba(103, 232, 249, 0.42)"}
                    strokeWidth={idx === 4 ? "2" : "1.2"}
                    strokeDasharray={idx % 2 === 0 ? "none" : "10 8"}
                  />
                ))}

                {/* Cross Lateral Calibration Rays from Side Emitters */}
                {[120, 240, 360, 480].map((yPos) => (
                  <line
                    key={yPos}
                    x1="0"
                    y1={yPos}
                    x2="1000"
                    y2={yPos}
                    stroke="url(#maya-ray-side)"
                    strokeWidth="1"
                    strokeDasharray="14 10"
                  />
                ))}
              </svg>

              {/* Top Emitter Aperture Node */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <div className="w-24 h-1.5 rounded-b-full bg-cyan-300 shadow-[0_0_20px_6px_rgba(34,211,238,0.85)]" />
                <span className="mt-1 px-2 py-0.5 rounded bg-slate-950/80 border border-cyan-400/40 text-[9px] font-mono text-cyan-200 tracking-wider">
                  OPTICAL RAYS ACTIVE • {scanIntensity}/10
                </span>
              </div>

              {/* Continuous Visible Horizontal Sweep Ray (boosts brightness during active scan) */}
              <div
                className="absolute inset-x-0 animate-xray-sweep"
                style={{ animationDuration: horizontalBeamDuration }}
              >
                <div
                  className={`h-10 -mt-10 bg-gradient-to-b from-transparent ${
                    isScanning ? "via-cyan-400/35 to-cyan-200/75" : "via-cyan-400/15 to-cyan-300/45"
                  }`}
                />
                <div
                  className={`w-full bg-gradient-to-r from-cyan-400 via-white to-cyan-400 ${
                    isScanning
                      ? "h-[3px] shadow-[0_0_26px_7px_rgba(34,211,238,0.92)]"
                      : "h-[2px] shadow-[0_0_16px_3px_rgba(34,211,238,0.65)]"
                  }`}
                />
                <div
                  className={`h-8 bg-gradient-to-t from-transparent ${
                    isScanning ? "to-cyan-300/45" : "to-cyan-300/20"
                  }`}
                />
              </div>

              {/* Vertical Cross-Scan Ray */}
              <div
                className="absolute inset-y-0 w-10 animate-xray-sweep-x"
                style={{ animationDuration: verticalBeamDuration }}
              >
                <div
                  className={`h-full w-[2px] bg-gradient-to-b from-transparent via-sky-300 to-transparent ${
                    isScanning
                      ? "opacity-95 shadow-[0_0_18px_rgba(56,189,248,0.9)]"
                      : "opacity-55 shadow-[0_0_12px_rgba(56,189,248,0.55)]"
                  }`}
                />
              </div>
            </div>
          )}

          {/* Active Scan Matrix Tint & Telemetry Badge */}
          {isScanning && (
            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              <div
                className="absolute inset-0 bg-cyan-500/10 animate-pulse"
                style={{ animationDuration: horizontalBeamDuration }}
              />
              <div className="absolute bottom-16 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-xl bg-slate-950/90 border border-cyan-400/60 text-cyan-200 text-xs font-mono font-bold tracking-wider flex items-center gap-2 shadow-[0_0_24px_rgba(6,182,212,0.5)]">
                <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-spin" />
                <span>X-RAY HUD BEAM • {horizontalBeamDuration}</span>
              </div>
            </div>
          )}

          {/* Holographic Grid, MRI Tomography / Bone X-Ray Overlay & Reticle */}
          {(!cameraError || showBoneLayer || scannerMode === "mri_machine") && (
            <div
              className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center ${
                cameraError ? "opacity-35" : "opacity-100"
              }`}
            >
              <div className="absolute inset-0 bg-[radial-gradient(#06b6d418_1px,transparent_1px)] [background-size:28px_28px] opacity-60" />
              <div
                className={`relative w-72 h-80 sm:w-96 sm:h-[26rem] border-2 ${
                  scannerMode === "mri_machine"
                    ? "border-violet-400/65 shadow-[0_0_55px_rgba(139,92,246,0.3)]"
                    : "border-cyan-400/55 shadow-[0_0_50px_rgba(6,182,212,0.25)]"
                } rounded-3xl flex items-center justify-center overflow-hidden`}
              >
                <div className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-cyan-300 rounded-tl-xl" />
                <div className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-cyan-300 rounded-tr-xl" />
                <div className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-cyan-300 rounded-bl-xl" />
                <div className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-cyan-300 rounded-br-xl" />

                {/* MRI Cross-Section Tomography vs Radiographic Bone HUD */}
                {scannerMode === "mri_machine" ? (
                  <div className="w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
                    <MriCrossSectionOverlay
                      region={activeBoneRegion}
                      plane={mriPlane}
                      sliceIndex={mriSlice}
                      lensMode={lensMode}
                      isScanning={isScanning}
                    />
                  </div>
                ) : showBoneLayer ? (
                  <div className="w-64 h-72 sm:w-80 sm:h-92 flex items-center justify-center">
                    <AnatomicalBoneOverlay
                      region={activeBoneRegion}
                      lensMode={lensMode}
                      isScanning={isScanning}
                    />
                  </div>
                ) : (
                  <svg
                    className="w-44 h-44 opacity-40 text-cyan-300"
                    viewBox="0 0 120 120"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  >
                    <g strokeDasharray="4 3">
                      <circle cx="60" cy="60" r="38" />
                      <circle cx="60" cy="60" r="18" />
                      <line x1="60" y1="10" x2="60" y2="110" />
                      <line x1="10" y1="60" x2="110" y2="60" />
                    </g>
                  </svg>
                )}

                {/* Internal Multi-Laser Penetration & Anatomical Lock Overlay */}
                {(showRaysLayer || isScanning) && (
                  <InternalLaserBodyOverlay
                    region={activeBoneRegion}
                    scannerMode={scannerMode}
                    isScanning={isScanning}
                    beamDuration={horizontalBeamDuration}
                  />
                )}

                {/* Subtle reticle scan line when ready */}
                {!isScanning && (
                  <div
                    className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-300/75 to-transparent shadow-[0_0_12px_#22d3ee] animate-reticle-scan"
                    style={{ animationDuration: reticleSweepDuration }}
                  />
                )}

                <div className="absolute top-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-slate-950/80 border border-cyan-400/30 text-[9px] font-mono text-sky-200 whitespace-nowrap">
                  {scannerMode === "mri_machine"
                    ? `MRI SLICE SIM (${mriPlane} ${mriSlice}/24) • VISUAL HUD`
                    : showBoneLayer
                    ? "VISUAL BONE REF • NOT REAL RADIATION"
                    : "OPTICAL RETICLE HUD"}
                </div>

                <div className="absolute bottom-2 px-2.5 py-0.5 rounded bg-slate-950/80 border border-cyan-400/30 text-[10px] font-mono text-cyan-200 whitespace-nowrap">
                  {activeBoneRegion.toUpperCase()} • {lensMode.replace("_", " ").toUpperCase()}
                </div>
              </div>
            </div>
          )}

          {/* FRONT FLOATING RESULT HUD CARD */}
          <div className="absolute top-3 left-3 right-3 sm:left-6 sm:right-auto sm:w-[26rem] z-20 space-y-2 pointer-events-auto">
            {scanError && (
              <div className="p-3 rounded-2xl bg-rose-950/90 border border-rose-400/50 text-rose-100 text-xs flex items-start gap-2 backdrop-blur-md">
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{scanError}</span>
              </div>
            )}

            {latestResult && (
              <div className="p-4 rounded-2xl bg-slate-950/92 border border-cyan-400/55 backdrop-blur-xl shadow-[0_0_40px_rgba(6,182,212,0.35)] space-y-3 max-h-[64vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
                      {latestResult.scanType}
                    </span>
                    <h3 className="text-base font-bold text-white leading-tight">
                      {latestResult.areaDetected}
                    </h3>
                    {(latestResult.reportMetadata?.labOrHospitalName ||
                      latestResult.reportMetadata?.testCategory ||
                      latestResult.reportMetadata?.reportDate) && (
                      <div className="text-[10px] text-slate-300 mt-0.5">
                        {[
                          latestResult.reportMetadata.labOrHospitalName,
                          latestResult.reportMetadata.testCategory,
                          latestResult.reportMetadata.reportDate,
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        latestResult.severityLevel.includes("Doctor")
                          ? "bg-rose-500/20 text-rose-200 border-rose-400/45"
                          : latestResult.severityLevel.includes("Mild")
                          ? "bg-amber-500/20 text-amber-200 border-amber-400/45"
                          : "bg-emerald-500/20 text-emerald-200 border-emerald-400/45"
                      }`}
                    >
                      {latestResult.severityLevel}
                    </span>
                    <button
                      onClick={() => handleCopyReportSummary(latestResult)}
                      className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-cyan-500/30 text-cyan-200 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                      title="Copy Lab & Care Summary"
                    >
                      {copiedResultId === latestResult.id ? (
                        <Check className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      onClick={() => setLatestResult(null)}
                      className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-rose-500/40 text-slate-200 text-[10px] font-bold cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Extracted Hospital Lab Biomarkers / Radiology Readings Table */}
                {latestResult.labFindings && latestResult.labFindings.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-cyan-400/40 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                      <span className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Hospital Lab & Scan Biomarkers ({latestResult.labFindings.length})</span>
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {latestResult.labFindings.map((finding, idx) => {
                        const statusUpper = (finding.status || "Needs Review").toUpperCase();
                        const badgeClass =
                          statusUpper === "NORMAL"
                            ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                            : statusUpper === "HIGH" || statusUpper === "LOW"
                            ? "bg-rose-500/20 text-rose-200 border-rose-400/45"
                            : "bg-amber-500/20 text-amber-200 border-amber-400/45";
                        return (
                          <div
                            key={idx}
                            className="p-2 rounded-lg bg-slate-950/80 border border-white/10 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{finding.parameter}</span>
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${badgeClass}`}>
                                {statusUpper}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-mono">
                              <span className="text-cyan-200 font-bold">{finding.measuredValue}</span>
                              <span className="text-slate-400">Ref: {finding.normalRange}</span>
                            </div>
                            {finding.note && (
                              <p className="text-[11px] text-slate-300 leading-snug">{finding.note}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Visible Injury / Choot Status Pill */}
                {(typeof latestResult.injuryDetected === "boolean" || latestResult.injuryType) && (
                  <div
                    className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                      latestResult.injuryDetected
                        ? "bg-amber-500/15 border-amber-400/50 text-amber-200"
                        : "bg-emerald-500/15 border-emerald-400/45 text-emerald-200"
                    }`}
                  >
                    <span>
                      {latestResult.injuryDetected
                        ? "Choot / Visible Injury Spotted"
                        : "Koi Badi Bahri Choot Nahi Dikhi"}
                    </span>
                    {latestResult.injuryType && (
                      <span className="text-[11px] font-semibold text-white text-right">
                        {latestResult.injuryType}
                      </span>
                    )}
                  </div>
                )}

                {/* Problem Identified Section */}
                {latestResult.problemIdentified && (
                  <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/45 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      Problem Kya Hai (Detected Issue)
                    </div>
                    <p className="text-xs font-semibold text-white leading-relaxed">
                      {latestResult.problemIdentified}
                    </p>
                  </div>
                )}

                {/* Condition Observation */}
                <div className="p-2.5 rounded-xl bg-cyan-500/12 border border-cyan-400/35 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                    Full HD Visual Observation
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">
                    {latestResult.observedCondition}
                  </p>
                </div>

                {/* Possible Causes / Context */}
                {latestResult.possibleCauses && latestResult.possibleCauses.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-400/30 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                      Possible Reasons / Context
                    </div>
                    <ul className="space-y-0.5">
                      {latestResult.possibleCauses.map((cause, idx) => (
                        <li key={idx} className="text-[11px] text-slate-200 leading-snug flex items-start gap-1.5">
                          <span className="text-sky-300 shrink-0">•</span>
                          <span>{cause}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* How It Is Solved / Care Steps (Hal) */}
                <div className="p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-400/35 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Is Ka Hal / Solution (Care Steps)</span>
                  </div>
                  <ul className="space-y-1">
                    {latestResult.howToSolveSteps.map((step, i) => (
                      <li key={i} className="text-xs text-slate-200 leading-snug flex items-start gap-1.5">
                        <span className="text-emerald-300 font-bold shrink-0">{i + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* When To See Doctor */}
                <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-400/35 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-rose-200 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                    <span>Doctor / Clinic Guidance</span>
                  </div>
                  <p className="text-[11px] text-rose-100 leading-snug">
                    {latestResult.whenToSeeDoctor}
                  </p>
                </div>

                <p className="text-[10px] text-slate-400 italic leading-snug">
                  {latestResult.disclaimer}
                </p>
              </div>
            )}
          </div>

          {/* Desktop Recent Body/Report Checks */}
          {history.length > 0 && (
            <div className="hidden lg:flex flex-col gap-2 absolute top-3 right-6 w-72 max-h-[58vh] overflow-y-auto z-20 p-3 rounded-2xl bg-slate-950/85 border border-white/15 backdrop-blur-lg">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Wellness Log ({history.length})</span>
                </span>
                <button
                  onClick={() => {
                    setHistory([]);
                    setLatestResult(null);
                  }}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  title="Clear Wellness History"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {history.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setLatestResult(item)}
                  className="text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-white truncate">{item.areaDetected}</div>
                  <div className="text-[10px] text-cyan-300 truncate">{item.severityLevel}</div>
                </button>
              ))}
            </div>
          )}

          {/* Zoom & Scan Intensity Live HUD Strip (Hidden by default, voice-controlled or toggle Features) */}
          {showAllFeatures && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-2xl bg-slate-950/90 border border-cyan-400/40 backdrop-blur-xl flex flex-wrap items-center justify-center gap-3 max-w-[95%]">
              {!cameraError && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.5) * 10) / 10))}
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5 text-cyan-300" />
                  </button>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-20 sm:w-28 accent-cyan-400 cursor-pointer"
                    aria-label="Body Scanner Zoom"
                  />
                  <button
                    onClick={() => setZoom((z) => Math.min(6, Math.round((z + 0.5) * 10) / 10))}
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5 text-cyan-300" />
                  </button>
                  <span className="text-[11px] font-mono font-bold text-cyan-200 px-1">
                    {zoom.toFixed(1)}x
                  </span>
                </div>
              )}

              <div className={`flex items-center gap-2 ${!cameraError ? "border-l border-white/15 pl-3" : ""}`}>
                <label
                  htmlFor="xray-scan-intensity"
                  className="text-[11px] font-mono font-bold text-sky-200 whitespace-nowrap"
                >
                  Scan Intensity
                </label>
                <input
                  id="xray-scan-intensity"
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={scanIntensity}
                  onChange={(e) => setScanIntensity(parseInt(e.target.value, 10))}
                  className="w-20 sm:w-28 accent-sky-400 cursor-pointer"
                  aria-label="Scan Intensity"
                />
                <span className="text-[11px] font-mono font-bold text-cyan-300 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 min-w-[3.2rem] text-center">
                  {scanIntensity}/10
                </span>
              </div>

              {scannerMode === "mri_machine" && (
                <div className="flex flex-wrap items-center gap-2 border-l border-white/15 pl-3">
                  <div className="flex items-center gap-1">
                    {(["AXIAL", "SAGITTAL", "CORONAL"] as const).map((plane) => (
                      <button
                        key={plane}
                        onClick={() => setMriPlane(plane)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                          mriPlane === plane
                            ? "bg-violet-500/35 text-violet-100 border-violet-300/70"
                            : "bg-white/5 text-slate-300 border-white/15 hover:bg-white/15"
                        }`}
                      >
                        {plane}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label
                      htmlFor="mri-slice-slider"
                      className="text-[10px] font-mono font-bold text-violet-200 whitespace-nowrap"
                    >
                      Slice
                    </label>
                    <input
                      id="mri-slice-slider"
                      type="range"
                      min={1}
                      max={24}
                      step={1}
                      value={mriSlice}
                      onChange={(e) => setMriSlice(parseInt(e.target.value, 10))}
                      className="w-16 sm:w-24 accent-violet-400 cursor-pointer"
                      aria-label="MRI Slice Depth"
                    />
                    <span className="text-[10px] font-mono font-bold text-violet-200">
                      {mriSlice}/24
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Controls Bar */}
        <div className="relative z-20 px-4 sm:px-5 py-3 bg-slate-950/95 border-t border-white/10 space-y-2.5">
          {showAllFeatures && (
            <>
              {/* Hospital Lab & MRI Mode Presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "auto", label: "Auto Hospital Scanner" },
                    { id: "mri_machine", label: "MRI Machine (1.5T/3.0T Slice & Report)" },
                    { id: "lab_report", label: "Hospital Lab Report (CBC / Sugar / LFT)" },
                    { id: "xray_film", label: "X-Ray Film Reader" },
                    { id: "body_surface", label: "Body & Bones HUD" },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      setScannerMode(preset.id);
                      if (preset.id === "mri_machine") {
                        setSelectedRegion("Posture / Back");
                        setLensMode("mri_t2");
                        setShowRaysLayer(true);
                      } else if (preset.id === "lab_report") {
                        setSelectedRegion("Hospital Lab Report");
                        setLensMode("doc_sharp");
                        setShowBoneLayer(false);
                      } else if (preset.id === "xray_film") {
                        setSelectedRegion("Real X-Ray / Report");
                        setLensMode("bone_contrast");
                        setShowBoneLayer(false);
                      } else if (preset.id === "body_surface") {
                        setSelectedRegion("Full Body HUD (Visual Ref)");
                        setLensMode("xray_cyan");
                        setShowBoneLayer(true);
                        setShowRaysLayer(true);
                      } else {
                        setSelectedRegion("Auto Detect");
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                      scannerMode === preset.id
                        ? preset.id === "mri_machine"
                          ? "bg-violet-500/30 text-violet-100 border-violet-400/70"
                          : "bg-emerald-500/25 text-emerald-100 border-emerald-400/60"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Body Part / Document Mode Selector */}
              <div className="flex flex-wrap items-center gap-1.5">
                {BODY_REGIONS.map((region) => (
                  <button
                    key={region}
                    onClick={() => {
                      setSelectedRegion(region);
                      if (
                        region === "Hospital Lab Report" ||
                        region === "Blood / CBC / Sugar" ||
                        region === "Prescription / Meds"
                      ) {
                        setScannerMode("lab_report");
                        setLensMode("doc_sharp");
                        setShowBoneLayer(false);
                      } else if (region === "Real X-Ray / Report") {
                        setScannerMode("xray_film");
                        setLensMode("bone_contrast");
                        setShowBoneLayer(false);
                      } else if (region === "Choot / Injury Check" || region === "Skin / Surface") {
                        setScannerMode("body_surface");
                        setLensMode("natural");
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border transition-colors ${
                      selectedRegion === region
                        ? "bg-cyan-500/25 text-cyan-100 border-cyan-400/60"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => uploadInputRef.current?.click()}
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Upload className="w-4 h-4 text-cyan-300" />
                <span>{scannerMode === "mri_machine" ? "Upload MRI / Film" : "Upload X-Ray / Photo"}</span>
              </button>
              {showAllFeatures && (
                <input
                  type="text"
                  value={symptomNote}
                  onChange={(e) => setSymptomNote(e.target.value)}
                  placeholder="Dard ya symptom likhein (optional)..."
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-400"
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/40 border border-rose-400/50 text-rose-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                title="Back to J.A.R.V.I.S. Front"
              >
                <X className="w-4 h-4" />
                <span>J.A.R.V.I.S.</span>
              </button>

              <button
                onClick={handleCaptureAndScan}
                disabled={isScanning || Boolean(cameraError)}
                className={`px-6 py-2.5 rounded-xl disabled:opacity-45 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer active:scale-95 transition-all ${
                  scannerMode === "mri_machine"
                    ? "bg-gradient-to-r from-violet-400 to-cyan-400 hover:from-violet-300 hover:to-cyan-300 shadow-[0_0_25px_rgba(139,92,246,0.5)]"
                    : "bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 shadow-[0_0_25px_rgba(34,211,238,0.45)]"
                }`}
              >
                <ScanLine className="w-4 h-4" />
                <span>
                  {isScanning
                    ? "Scanning..."
                    : scannerMode === "mri_machine"
                    ? "Scan MRI / Film"
                    : "Scan Body / Report"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
