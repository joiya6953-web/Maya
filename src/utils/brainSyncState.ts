import { MemoryItem } from "../types";
import { EvolutionCoreState } from "./selfEvolvingCore";

export type BrainSyncPhase = "idle" | "pending" | "syncing" | "synced" | "error";

export interface BrainSyncState {
  phase: BrainSyncPhase;
  generation: number;
  memoryCount: number;
  memoryDigest: string;
  lastSyncedAt: number | null;
  lastSummary: string;
  syncCount: number;
  errorMessage?: string;
}

export interface BrainSyncPresentation {
  label: string;
  metrics: string;
  isAnimating: boolean;
  toneClass: string;
  ringColor: string;
}

const BRAIN_SYNC_STORAGE_KEY = "maya_brain_sync_v1";

/**
 * Computes a deterministic digest of Maya's internal memory state so changes
 * (added, edited, or deleted memories) trigger server evolution synchronization.
 */
export function computeMemoryDigest(memories: MemoryItem[]): string {
  const normalized = memories
    .map((m) => `${m.id}:${m.category}:${m.content.trim()}`)
    .join("|");
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${memories.length}-${(hash >>> 0).toString(16)}`;
}

export function createInitialBrainSyncState(
  memories: MemoryItem[],
  evolutionCore: EvolutionCoreState
): BrainSyncState {
  const currentDigest = computeMemoryDigest(memories);
  try {
    const raw = localStorage.getItem(BRAIN_SYNC_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const storedDigest =
          typeof parsed.memoryDigest === "string" ? parsed.memoryDigest : "";
        const hasUnsyncedDiff = Boolean(storedDigest && storedDigest !== currentDigest);
        return {
          phase: hasUnsyncedDiff ? "pending" : "idle",
          generation: evolutionCore.generation,
          memoryCount: memories.length,
          memoryDigest: hasUnsyncedDiff ? storedDigest : currentDigest,
          lastSyncedAt:
            typeof parsed.lastSyncedAt === "number" ? parsed.lastSyncedAt : null,
          lastSummary:
            typeof parsed.lastSummary === "string" ? parsed.lastSummary : "",
          syncCount: typeof parsed.syncCount === "number" ? parsed.syncCount : 0,
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }

  return {
    phase: "idle",
    generation: evolutionCore.generation,
    memoryCount: memories.length,
    memoryDigest: currentDigest,
    lastSyncedAt: evolutionCore.lastEvolvedAt || null,
    lastSummary: "",
    syncCount: 0,
  };
}

export function saveBrainSyncState(state: BrainSyncState): void {
  try {
    localStorage.setItem(
      BRAIN_SYNC_STORAGE_KEY,
      JSON.stringify({
        generation: state.generation,
        memoryCount: state.memoryCount,
        memoryDigest: state.memoryDigest,
        lastSyncedAt: state.lastSyncedAt,
        lastSummary: state.lastSummary,
        syncCount: state.syncCount,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function markBrainSyncPending(
  prev: BrainSyncState,
  memories: MemoryItem[]
): BrainSyncState {
  if (prev.phase === "syncing") return prev;
  return {
    ...prev,
    phase: "pending",
    memoryCount: memories.length,
    errorMessage: undefined,
  };
}

export function markBrainSyncing(
  prev: BrainSyncState,
  memories: MemoryItem[],
  generation: number
): BrainSyncState {
  return {
    ...prev,
    phase: "syncing",
    generation,
    memoryCount: memories.length,
    errorMessage: undefined,
  };
}

export function markBrainSynced(
  prev: BrainSyncState,
  memories: MemoryItem[],
  generation: number,
  summary?: string
): BrainSyncState {
  return {
    ...prev,
    phase: "synced",
    generation,
    memoryCount: memories.length,
    memoryDigest: computeMemoryDigest(memories),
    lastSyncedAt: Date.now(),
    lastSummary: (summary || prev.lastSummary || "").trim(),
    syncCount: prev.syncCount + 1,
    errorMessage: undefined,
  };
}

export function markBrainSyncError(
  prev: BrainSyncState,
  errorMessage?: string
): BrainSyncState {
  return {
    ...prev,
    phase: "error",
    errorMessage: errorMessage || "Evolution sync interrupted",
  };
}

export function hasUnsyncedMemoryChanges(
  syncState: BrainSyncState,
  memories: MemoryItem[]
): boolean {
  return computeMemoryDigest(memories) !== syncState.memoryDigest;
}

export function getBrainSyncPresentation(
  syncState: BrainSyncState,
  isPostSyncFlashActive: boolean
): BrainSyncPresentation {
  const metrics = `G${syncState.generation} · ${syncState.memoryCount}M`;

  if (syncState.phase === "syncing") {
    return {
      label: "Syncing Brain",
      metrics,
      isAnimating: true,
      toneClass:
        "border-amber-400/75 bg-amber-500/15 text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.35)]",
      ringColor: "#fbbf24",
    };
  }

  if (syncState.phase === "synced" && isPostSyncFlashActive) {
    return {
      label: "Brain Synced",
      metrics,
      isAnimating: true,
      toneClass:
        "border-emerald-400/75 bg-emerald-500/15 text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.35)]",
      ringColor: "#34d399",
    };
  }

  if (syncState.phase === "pending") {
    return {
      label: "Sync Queued",
      metrics,
      isAnimating: true,
      toneClass:
        "border-cyan-400/60 bg-cyan-500/12 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.22)]",
      ringColor: "#22d3ee",
    };
  }

  if (syncState.phase === "error") {
    return {
      label: "Sync Retry",
      metrics,
      isAnimating: false,
      toneClass:
        "border-rose-400/65 bg-rose-500/15 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.25)]",
      ringColor: "#fb7185",
    };
  }

  return {
    label: syncState.syncCount > 0 ? "Brain Synced" : "Brain Sync",
    metrics,
    isAnimating: false,
    toneClass:
      "border-cyan-400/30 bg-[#03101c]/90 text-cyan-200/90 hover:border-cyan-300/60 hover:bg-cyan-500/10",
    ringColor: "#38bdf8",
  };
}
