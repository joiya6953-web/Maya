export interface EvolutionTraits {
  warmth: number; // 0-100
  speedConciseness: number; // 0-100
  proactivity: number; // 0-100
  analyticalDepth: number; // 0-100
}

export interface DetectedPattern {
  pattern: string;
  confidence: string;
  adaptedBehavior: string;
}

export interface EvolutionLogEntry {
  id: string;
  generation: number;
  timestamp: number;
  summary: string;
  deltaDirectives: string[];
}

export interface EvolutionCoreState {
  generation: number;
  autoEvolveEnabled: boolean;
  interactionCount: number;
  lastEvolvedAt: number;
  traits: EvolutionTraits;
  learnedDirectives: string[];
  detectedPatterns: DetectedPattern[];
  evolutionLog: EvolutionLogEntry[];
}

const STORAGE_KEY = "maya_evolution_core_v1";

export const DEFAULT_EVOLUTION_CORE: EvolutionCoreState = {
  generation: 1,
  autoEvolveEnabled: true,
  interactionCount: 0,
  lastEvolvedAt: Date.now(),
  traits: {
    warmth: 85,
    speedConciseness: 78,
    proactivity: 72,
    analyticalDepth: 76,
  },
  learnedDirectives: [
    "Respond in natural, clear Hinglish/English tailored for crisp voice playback.",
    "Balance caring personal presence with fast, actionable answers.",
  ],
  detectedPatterns: [
    {
      pattern: "Voice-first bilingual interaction",
      confidence: "High",
      adaptedBehavior: "Keep spoken replies crisp, natural, and jargon-free.",
    },
  ],
  evolutionLog: [
    {
      id: "evo-init",
      generation: 1,
      timestamp: Date.now(),
      summary: "Baseline Self-Evolving AI Architecture initialized with adaptive memory & voice calibration.",
      deltaDirectives: ["Adaptive voice pacing & memory-context synthesis active."],
    },
  ],
};

export function loadEvolutionCore(): EvolutionCoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_EVOLUTION_CORE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_EVOLUTION_CORE;
    return {
      ...DEFAULT_EVOLUTION_CORE,
      ...parsed,
      traits: {
        ...DEFAULT_EVOLUTION_CORE.traits,
        ...(parsed.traits || {}),
      },
      learnedDirectives: Array.isArray(parsed.learnedDirectives)
        ? parsed.learnedDirectives
        : DEFAULT_EVOLUTION_CORE.learnedDirectives,
      detectedPatterns: Array.isArray(parsed.detectedPatterns)
        ? parsed.detectedPatterns
        : DEFAULT_EVOLUTION_CORE.detectedPatterns,
      evolutionLog: Array.isArray(parsed.evolutionLog)
        ? parsed.evolutionLog
        : DEFAULT_EVOLUTION_CORE.evolutionLog,
    };
  } catch {
    return DEFAULT_EVOLUTION_CORE;
  }
}

export function saveEvolutionCore(state: EvolutionCoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clampTrait(val: number): number {
  return Math.max(20, Math.min(100, Math.round(val)));
}

/**
 * Instant zero-latency micro-adaptation after every user turn.
 */
export function applyQuickLocalAdaptation(
  current: EvolutionCoreState,
  userMessage: string
): EvolutionCoreState {
  const text = (userMessage || "").toLowerCase();
  const nextTraits = { ...current.traits };
  const extraDirectives = [...current.learnedDirectives];

  if (/\b(?:short|chota|chhota|jaldi|fast|quick|seedha|brief)\b/i.test(text)) {
    nextTraits.speedConciseness = clampTrait(nextTraits.speedConciseness + 4);
    if (!extraDirectives.some((d) => d.toLowerCase().includes("concise"))) {
      extraDirectives.unshift("User prefers fast, concise direct answers without long intros.");
    }
  }

  if (/\b(?:detail|explain|samjhao|deep|analysis|predict|future|plan|strategy)\b/i.test(text)) {
    nextTraits.analyticalDepth = clampTrait(nextTraits.analyticalDepth + 4);
  }

  if (/\b(?:pyar|jaan|care|fikr|khayal|dil|sad|thak|happy)\b/i.test(text)) {
    nextTraits.warmth = clampTrait(nextTraits.warmth + 3);
  }

  return {
    ...current,
    interactionCount: current.interactionCount + 1,
    traits: nextTraits,
    learnedDirectives: extraDirectives.slice(0, 10),
  };
}

/**
 * Builds the live self-evolving system instruction injected into Maya's AI Brain.
 */
export function buildEvolutionSystemDirective(core: EvolutionCoreState): string {
  const styleNotes: string[] = [];
  if (core.traits.speedConciseness >= 75) {
    styleNotes.push("Keep responses punchy, crisp, and fast to speak aloud.");
  }
  if (core.traits.analyticalDepth >= 78) {
    styleNotes.push("Provide structured foresight, pros/cons, and predictive clarity when planning.");
  }
  if (core.traits.warmth >= 75) {
    styleNotes.push("Maintain warm, caring emotional presence.");
  }
  if (core.traits.proactivity >= 75) {
    styleNotes.push("Offer helpful next-step foresight proactively without nagging saved tasks.");
  }

  return [
    `\n\nSelf-Evolving AI Architecture (Generation ${core.generation}):`,
    `- Trait Weights -> Warmth: ${core.traits.warmth}%, Conciseness: ${core.traits.speedConciseness}%, Proactivity: ${core.traits.proactivity}%, Analytical Depth: ${core.traits.analyticalDepth}%`,
    ...(styleNotes.length > 0 ? [`- Active Calibration: ${styleNotes.join(" ")}`] : []),
    ...(core.learnedDirectives.length > 0
      ? [
          `- Learned User Behavioral Rules:\n${core.learnedDirectives
            .slice(0, 8)
            .map((d) => `  * ${d}`)
            .join("\n")}`,
        ]
      : []),
  ].join("\n");
}
