import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Smartphone,
  Search,
  RefreshCw,
  Play,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Layers,
  Compass,
  Mic,
  Sparkles,
  Code2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ShieldCheck,
  Download,
} from "lucide-react";
import {
  ANDROID_COMPATIBLE_APPS,
  ANDROID_MANIFEST_QUERIES_XML,
  AndroidAvailabilityStatus,
  AndroidCompatibleApp,
  AndroidLaunchResult,
  AndroidMultiAppWorkflow,
  AndroidWorkflowStep,
  buildAndroidIntentUri,
  discoverAllCompatibleApps,
  findAndroidAppByIdOrName,
  launchAndroidAppWithResult,
} from "../utils/androidLauncherBridge";
import { sanitizeNavigationUrl } from "../utils/safeUrl";
import { triggerMayaAndroidZipDownload } from "../utils/downloadZip";

export type AndroidLauncherTab = "launcher" | "discovery" | "workflows";

interface WorkflowStepLog {
  stepId: string;
  appName: string;
  status: "pending" | "running" | "success" | "unavailable" | "error";
  detail: string;
}

interface AndroidLauncherModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: AndroidLauncherTab;
  userName: string;
  selectedAppIds: string[];
  onUpdateSelectedAppIds: (ids: string[]) => void;
  availabilityMap: Record<string, AndroidAvailabilityStatus>;
  onUpdateAvailabilityMap: (map: Record<string, AndroidAvailabilityStatus>) => void;
  workflows: AndroidMultiAppWorkflow[];
  onUpdateWorkflows: (workflows: AndroidMultiAppWorkflow[]) => void;
  onAnnounceVoice: (text: string) => void;
  onToggleVoiceMic: () => void;
  isListening: boolean;
  onRunAiFunctionCommand: (command: string) => Promise<void>;
  lastErrorBanner?: AndroidLaunchResult | null;
  onClearErrorBanner?: () => void;
  pendingAutoWorkflowId?: string | null;
  onConsumePendingWorkflow?: () => void;
}

const KOTLIN_BRIDGE_SNIPPET = `class MayaAndroidBridge(private val context: Context) {
  @JavascriptInterface
  fun isAppInstalled(packageName: String): Boolean {
    return try {
      context.packageManager.getPackageInfo(packageName, 0)
      true
    } catch (_: PackageManager.NameNotFoundException) { false }
  }

  @JavascriptInterface
  fun launchApp(packageName: String, intentUri: String?): Boolean {
    return try {
      val intent = context.packageManager.getLaunchIntentForPackage(packageName)
        ?: return launchIntentUri(intentUri ?: return false)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
      true
    } catch (_: ActivityNotFoundException) { false }
  }

  @JavascriptInterface
  fun launchIntentUri(intentUri: String): Boolean {
    return try {
      val intent = Intent.parseUri(intentUri, Intent.URI_INTENT_SCHEME)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
      true
    } catch (_: Exception) { false }
  }
}`;

export const AndroidLauncherModal: React.FC<AndroidLauncherModalProps> = ({
  isOpen,
  onClose,
  initialTab = "launcher",
  selectedAppIds,
  onUpdateSelectedAppIds,
  availabilityMap,
  onUpdateAvailabilityMap,
  workflows,
  onUpdateWorkflows,
  onAnnounceVoice,
  onToggleVoiceMic,
  isListening,
  onRunAiFunctionCommand,
  lastErrorBanner = null,
  onClearErrorBanner,
  pendingAutoWorkflowId = null,
  onConsumePendingWorkflow,
}) => {
  const [activeTab, setActiveTab] = useState<AndroidLauncherTab>(initialTab);
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [actionQueryInput, setActionQueryInput] = useState("");
  const [voiceAiInput, setVoiceAiInput] = useState("");
  const [isAiRouting, setIsAiRouting] = useState(false);
  const [isScanningApps, setIsScanningApps] = useState(false);
  const [localResultBanner, setLocalResultBanner] = useState<AndroidLaunchResult | null>(null);
  const [showNativeSpec, setShowNativeSpec] = useState(false);

  // Workflow builder & runner state
  const [newWorkflowName, setNewWorkflowName] = useState("");
  const [newWorkflowSteps, setNewWorkflowSteps] = useState<AndroidWorkflowStep[]>([
    { id: "st-1", appId: "whatsapp", actionNote: "Check chats", delaySeconds: 3 },
    { id: "st-2", appId: "chrome", actionNote: "Open browser", delaySeconds: 3 },
  ]);
  const [draftStepAppId, setDraftStepAppId] = useState("youtube");
  const [draftStepNote, setDraftStepNote] = useState("");
  const [draftStepDelay, setDraftStepDelay] = useState(3);
  const [runningWorkflowId, setRunningWorkflowId] = useState<string | null>(null);
  const [workflowLogs, setWorkflowLogs] = useState<WorkflowStepLog[]>([]);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (lastErrorBanner) {
      setLocalResultBanner(lastErrorBanner);
    }
  }, [lastErrorBanner]);

  const categories = ["All", "Communication", "Browser", "Media", "Social", "System", "Navigation", "Productivity"];

  const enabledApps = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return ANDROID_COMPATIBLE_APPS.filter((app) => {
      if (!selectedAppIds.includes(app.id)) return false;
      if (categoryFilter !== "All" && app.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [selectedAppIds, categoryFilter, searchText]);

  const discoveryApps = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return ANDROID_COMPATIBLE_APPS.filter((app) => {
      if (categoryFilter !== "All" && app.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.packageName.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchText]);

  const installedCount = useMemo(
    () =>
      ANDROID_COMPATIBLE_APPS.filter((a) => availabilityMap[a.id] === "installed").length,
    [availabilityMap]
  );

  const unavailableCount = useMemo(
    () =>
      ANDROID_COMPATIBLE_APPS.filter((a) => availabilityMap[a.id] === "unavailable").length,
    [availabilityMap]
  );

  const handleScanCompatibleApps = async () => {
    setIsScanningApps(true);
    try {
      const updated = await discoverAllCompatibleApps(availabilityMap);
      onUpdateAvailabilityMap(updated);
      const foundInstalled = Object.values(updated).filter((v) => v === "installed").length;
      const msg = foundInstalled > 0
        ? `App discovery complete: ${foundInstalled} native Android apps detected.`
        : `App discovery complete: Targeted <queries> verified for ${ANDROID_COMPATIBLE_APPS.length} apps with Android Intent dispatch ready.`;
      onAnnounceVoice(msg);
    } finally {
      setIsScanningApps(false);
    }
  };

  const handleLaunchSingleApp = async (app: AndroidCompatibleApp) => {
    setLocalResultBanner(null);
    onClearErrorBanner?.();
    const res = await launchAndroidAppWithResult(app, {
      actionQuery: app.supportsQuery ? actionQueryInput.trim() || undefined : undefined,
      selectedAppIds,
      availabilityMap,
      onAvailabilityObserved: (appId, status) => {
        onUpdateAvailabilityMap({ ...availabilityMap, [appId]: status });
      },
    });
    setLocalResultBanner(res);
    if (res.ok) {
      onAnnounceVoice(`${app.name} Android Intent launch kar diya hai.`);
    } else if (res.errorMessage) {
      onAnnounceVoice(res.errorMessage);
    }
  };

  const handleToggleAppSelection = (appId: string) => {
    if (selectedAppIds.includes(appId)) {
      onUpdateSelectedAppIds(selectedAppIds.filter((id) => id !== appId));
    } else {
      onUpdateSelectedAppIds([...selectedAppIds, appId]);
    }
  };

  const handleToggleMockAvailability = (appId: string) => {
    const current = availabilityMap[appId] || "unknown";
    const next: AndroidAvailabilityStatus =
      current === "unavailable" ? "installed" : current === "installed" ? "unavailable" : "installed";
    onUpdateAvailabilityMap({ ...availabilityMap, [appId]: next });
  };

  const handleSubmitAiCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = voiceAiInput.trim();
    if (!cmd || isAiRouting) return;
    setIsAiRouting(true);
    try {
      await onRunAiFunctionCommand(cmd);
      setVoiceAiInput("");
    } finally {
      setIsAiRouting(false);
    }
  };

  const handleRunWorkflow = async (workflow: AndroidMultiAppWorkflow) => {
    if (runningWorkflowId || workflow.steps.length === 0) return;
    setRunningWorkflowId(workflow.id);
    setLocalResultBanner(null);

    const initialLogs: WorkflowStepLog[] = workflow.steps.map((s) => {
      const app = findAndroidAppByIdOrName(s.appId);
      return {
        stepId: s.id,
        appName: app?.name || s.appId,
        status: "pending",
        detail: s.actionNote || "Queued",
      };
    });
    setWorkflowLogs(initialLogs);
    onAnnounceVoice(`Multi-app workflow "${workflow.name}" shuru kar rahi hoon.`);

    for (let i = 0; i < workflow.steps.length; i++) {
      const step = workflow.steps[i];
      const app = findAndroidAppByIdOrName(step.appId);

      setWorkflowLogs((prev) =>
        prev.map((l) =>
          l.stepId === step.id ? { ...l, status: "running", detail: "Dispatching Android Intent..." } : l
        )
      );

      if (!app) {
        setWorkflowLogs((prev) =>
          prev.map((l) =>
            l.stepId === step.id
              ? { ...l, status: "error", detail: `Unknown app "${step.appId}"` }
              : l
          )
        );
        continue;
      }

      const res = await launchAndroidAppWithResult(app, {
        actionQuery: app.supportsQuery ? step.actionNote : undefined,
        selectedAppIds,
        availabilityMap,
        onAvailabilityObserved: (id, st) => {
          onUpdateAvailabilityMap({ ...availabilityMap, [id]: st });
        },
      });

      setWorkflowLogs((prev) =>
        prev.map((l) =>
          l.stepId === step.id
            ? {
                ...l,
                status: res.ok ? "success" : res.errorCode === "APP_UNAVAILABLE" ? "unavailable" : "error",
                detail: res.ok
                  ? `Launched via ${res.method}${step.actionNote ? ` (${step.actionNote})` : ""}`
                  : res.errorMessage || "Launch error",
              }
            : l
        )
      );

      if (i < workflow.steps.length - 1) {
        const waitMs = Math.min(Math.max((step.delaySeconds || 2) * 350, 500), 2500);
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }

    onUpdateWorkflows(
      workflows.map((w) => (w.id === workflow.id ? { ...w, lastRunAt: Date.now() } : w))
    );
    setRunningWorkflowId(null);
  };

  useEffect(() => {
    if (isOpen && activeTab === "workflows" && pendingAutoWorkflowId) {
      const wf = workflows.find((w) => w.id === pendingAutoWorkflowId);
      onConsumePendingWorkflow?.();
      if (wf) {
        handleRunWorkflow(wf);
      }
    }
  }, [isOpen, activeTab, pendingAutoWorkflowId]);

  const handleAddDraftStep = () => {
    setNewWorkflowSteps((prev) => [
      ...prev,
      {
        id: "st-" + Date.now(),
        appId: draftStepAppId,
        actionNote: draftStepNote.trim() || undefined,
        delaySeconds: Math.max(1, Math.min(15, draftStepDelay)),
      },
    ]);
    setDraftStepNote("");
  };

  const handleCreateWorkflow = () => {
    const cleanName = newWorkflowName.trim();
    if (!cleanName || newWorkflowSteps.length === 0) return;
    const summaryDesc = newWorkflowSteps
      .map((s) => findAndroidAppByIdOrName(s.appId)?.name || s.appId)
      .join(" -> ");

    const created: AndroidMultiAppWorkflow = {
      id: "wf-" + Date.now(),
      name: cleanName,
      description: summaryDesc,
      steps: newWorkflowSteps,
      createdAt: Date.now(),
    };
    onUpdateWorkflows([created, ...workflows]);
    setNewWorkflowName("");
    onAnnounceVoice(`Workflow "${cleanName}" save ho gaya hai!`);
  };

  const renderAvailabilityStatusText = (appId: string) => {
    const status = availabilityMap[appId] || "unknown";
    if (status === "installed") {
      return <span className="text-[11px] font-mono text-emerald-300">Installed</span>;
    }
    if (status === "unavailable") {
      return <span className="text-[11px] font-mono text-rose-400">Unavailable</span>;
    }
    if (status === "web-fallback") {
      return <span className="text-[11px] font-mono text-amber-300">Web Fallback</span>;
    }
    return <span className="text-[11px] font-mono text-cyan-300">Intent Ready</span>;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4">
      <div className="w-full max-w-4xl rounded-xl border border-cyan-500/35 bg-[#030b12]/98 text-slate-100 shadow-[0_0_48px_rgba(6,182,212,0.18)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-cyan-500/20 flex items-center justify-between bg-[#04111b]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 cyber-chamfer-badge bg-cyan-500/15 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase text-cyan-100 truncate">
                Android Native App Launcher
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Intent Dispatch, App Discovery, Multi-App Workflows & J.A.R.V.I.S. AI Function Calling
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const ok = await triggerMayaAndroidZipDownload();
                onAnnounceVoice(
                  ok
                    ? "MAYA AI Android Studio project zip download shuru ho gayi hai!"
                    : "Zip download link se directly try karein."
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              title="Download MAYA AI Standalone Android Project (.zip)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download ZIP</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs & AI Function Command Bar */}
        <div className="px-5 pt-3 pb-3 border-b border-white/10 bg-[#02080e] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 border border-cyan-500/25 rounded-lg p-1 bg-[#04101a]">
              <button
                onClick={() => setActiveTab("launcher")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "launcher"
                    ? "bg-cyan-500/20 text-cyan-100 border border-cyan-400/45"
                    : "text-slate-400 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>App Launcher</span>
              </button>
              <button
                onClick={() => setActiveTab("discovery")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "discovery"
                    ? "bg-cyan-500/20 text-cyan-100 border border-cyan-400/45"
                    : "text-slate-400 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>App Discovery & Selection</span>
              </button>
              <button
                onClick={() => setActiveTab("workflows")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  activeTab === "workflows"
                    ? "bg-cyan-500/20 text-cyan-100 border border-cyan-400/45"
                    : "text-slate-400 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Multi-App Task Manager</span>
              </button>
            </div>

            <div className="text-[11px] font-mono text-slate-400 tabular-nums flex items-center gap-3">
              <span>Selected: {selectedAppIds.length}/{ANDROID_COMPATIBLE_APPS.length}</span>
              <span>Installed: {installedCount}</span>
              {unavailableCount > 0 && <span className="text-rose-400">Unavailable: {unavailableCount}</span>}
            </div>
          </div>

          {/* Maya AI Function Calling Command Input (Urdu + English) */}
          <form onSubmit={handleSubmitAiCommand} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={voiceAiInput}
                onChange={(e) => setVoiceAiInput(e.target.value)}
                placeholder='Urdu/English command: e.g. "YouTube kholo lo-fi music", "واٹس ایپ کھولو", "Run workflow gallery instagram"'
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#05121d] border border-cyan-500/25 focus:border-cyan-400 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={onToggleVoiceMic}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                isListening
                  ? "bg-rose-500/20 border-rose-400/60 text-rose-200"
                  : "bg-[#05121d] border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/15"
              }`}
              title="Speak Urdu or English Voice Command"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{isListening ? "Listening" : "Voice"}</span>
            </button>
            <button
              type="submit"
              disabled={isAiRouting || !voiceAiInput.trim()}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors cursor-pointer shrink-0"
            >
              {isAiRouting ? "Routing..." : "Run AI Function"}
            </button>
          </form>
        </div>

        {/* Structured Launch Error / Intent Result Banner */}
        {localResultBanner && (
          <div
            className={`mx-5 mt-3 px-4 py-3 rounded-lg border flex flex-wrap items-center justify-between gap-3 ${
              localResultBanner.ok
                ? "bg-emerald-950/35 border-emerald-500/40 text-emerald-100"
                : "bg-rose-950/40 border-rose-500/45 text-rose-100"
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              {localResultBanner.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  {localResultBanner.ok
                    ? `${localResultBanner.app?.name || "App"} Intent Dispatched (${localResultBanner.method})`
                    : `Launch Error [${localResultBanner.errorCode || "FAILED"}]`}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5 break-all">
                  {localResultBanner.ok
                    ? `Target URI: ${localResultBanner.intentUri}`
                    : localResultBanner.errorMessage}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {localResultBanner.app && (
                <a
                  href={sanitizeNavigationUrl(localResultBanner.app.webFallbackUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Web Fallback</span>
                </a>
              )}
              {localResultBanner.intentUri && localResultBanner.ok && (
                <a
                  href={sanitizeNavigationUrl(localResultBanner.intentUri, true)}
                  target="_top"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-xs font-bold text-slate-950 flex items-center gap-1"
                >
                  <span>Fire Intent</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                onClick={() => {
                  setLocalResultBanner(null);
                  onClearErrorBanner?.();
                }}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {activeTab !== "workflows" && (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search app name, Urdu alias, or Android package..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#05121d] border border-white/10 focus:border-cyan-400 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              {activeTab === "launcher" && (
                <input
                  type="text"
                  value={actionQueryInput}
                  onChange={(e) => setActionQueryInput(e.target.value)}
                  placeholder="Optional query / place / message for Intent..."
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#05121d] border border-white/10 focus:border-cyan-400 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              )}

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#05121d] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* TAB 1: LAUNCHER */}
          {activeTab === "launcher" && (
            <div className="space-y-3">
              {enabledApps.length === 0 ? (
                <div className="p-6 rounded-xl border border-white/10 bg-[#05101a] text-center text-xs text-slate-400">
                  No matching apps enabled. Check filters or open App Discovery & Selection to enable apps.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {enabledApps.map((app) => {
                    const status = availabilityMap[app.id] || "unknown";
                    const intentPreview = buildAndroidIntentUri(
                      app,
                      app.supportsQuery ? actionQueryInput.trim() || undefined : undefined
                    );
                    return (
                      <div
                        key={app.id}
                        className="p-3.5 rounded-xl bg-[#05111c] border border-cyan-500/20 hover:border-cyan-400/50 transition-colors flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                                <span>{app.name}</span>
                              </h3>
                              <div className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                                {app.packageName}
                              </div>
                            </div>
                            {renderAvailabilityStatusText(app.id)}
                          </div>
                          <p className="text-xs text-slate-400 mt-2 line-clamp-2">{app.description}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                          <span className="text-[10px] font-mono text-slate-500 truncate">
                            {app.category}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {status === "unavailable" && (
                              <a
                                href={sanitizeNavigationUrl(app.webFallbackUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-slate-200"
                              >
                                Web
                              </a>
                            )}
                            <button
                              onClick={() => handleLaunchSingleApp(app)}
                              className="px-3 py-1.5 rounded-md bg-cyan-500/20 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-400/45 text-cyan-200 text-xs font-bold transition-colors cursor-pointer"
                              title={intentPreview}
                            >
                              Launch Intent
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: APP DISCOVERY & SELECTION */}
          {activeTab === "discovery" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#05111c] border border-cyan-500/25 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Targeted Package Discovery (Android 11+ &lt;queries&gt;)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Scans only explicitly declared compatible packages without QUERY_ALL_PACKAGES or bypassing device locks.
                  </p>
                </div>
                <button
                  onClick={handleScanCompatibleApps}
                  disabled={isScanningApps}
                  className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanningApps ? "animate-spin" : ""}`} />
                  <span>{isScanningApps ? "Scanning..." : "Scan Installed Apps"}</span>
                </button>
              </div>

              <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#05101a] overflow-hidden">
                {discoveryApps.map((app) => {
                  const isEnabled = selectedAppIds.includes(app.id);
                  const status = availabilityMap[app.id] || "unknown";
                  return (
                    <div
                      key={app.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-white/[0.02]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-bold text-white">{app.name}</span>
                          {app.coreRequired && (
                            <span className="text-[10px] font-mono text-cyan-300">CORE</span>
                          )}
                          <span className="text-[11px] font-mono text-slate-500 truncate">
                            {app.packageName}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Intent: <span className="font-mono text-slate-300">{app.androidAction || app.intentScheme}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          onClick={() => handleToggleMockAvailability(app.id)}
                          className="text-left cursor-pointer hover:underline"
                          title="Verify or toggle availability state for testing error handling"
                        >
                          {renderAvailabilityStatusText(app.id)}
                        </button>

                        <button
                          onClick={() => handleToggleAppSelection(app.id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                            isEnabled
                              ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                              : "bg-slate-800 border-white/15 text-slate-400"
                          }`}
                        >
                          {isEnabled ? "Enabled" : "Disabled"}
                        </button>

                        {status === "unavailable" && (
                          <button
                            onClick={() => handleLaunchSingleApp(app)}
                            className="px-2.5 py-1.5 rounded-md bg-rose-500/15 border border-rose-400/40 text-rose-200 text-[11px] font-semibold cursor-pointer"
                          >
                            Test Error
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Standalone Android Studio Project (.zip) for Independent Signed APK Build */}
              <div className="p-4 rounded-xl bg-[#05121d] border border-emerald-500/35 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
                    Standalone MAYA AI Android Studio Project (Kotlin + Jetpack Compose)
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Includes full Gradle config, AndroidManifest &lt;queries&gt;, PackageManager launcher, SpeechRecognizer, TextToSpeech, Gemini Function Calling, Reminders &amp; Release APK Signing setup — runs completely independently of Google AI Studio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await triggerMayaAndroidZipDownload();
                    onAnnounceVoice(
                      ok
                        ? "MAYA AI Android Studio project zip download ho rahi hai!"
                        : "Direct ZIP download try karein."
                    );
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Android Project (.zip)</span>
                </button>
              </div>

              {/* Native Android Requirements Reference Panel */}
              <div className="rounded-xl border border-white/10 bg-[#040d15] overflow-hidden">
                <button
                  onClick={() => setShowNativeSpec((prev) => !prev)}
                  className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-cyan-200 hover:bg-white/[0.03] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-cyan-400" />
                    <span>AndroidManifest &lt;queries&gt; & Kotlin MayaAndroidBridge Implementation</span>
                  </span>
                  {showNativeSpec ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showNativeSpec && (
                  <div className="px-4 pb-4 space-y-3 border-t border-white/10 pt-3">
                    <div>
                      <div className="text-[11px] font-semibold text-slate-300 mb-1">
                        1. AndroidManifest.xml (Targeted Package Visibility — Zero QUERY_ALL_PACKAGES)
                      </div>
                      <pre className="p-3 rounded-lg bg-black/60 border border-white/10 text-[11px] font-mono text-cyan-200 overflow-x-auto">
                        {ANDROID_MANIFEST_QUERIES_XML}
                      </pre>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-slate-300 mb-1">
                        2. Kotlin WebView Native Bridge (window.MayaAndroidBridge)
                      </div>
                      <pre className="p-3 rounded-lg bg-black/60 border border-white/10 text-[11px] font-mono text-emerald-200 overflow-x-auto">
                        {KOTLIN_BRIDGE_SNIPPET}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: MULTI-APP WORKFLOW TASK MANAGER */}
          {activeTab === "workflows" && (
            <div className="space-y-4">
              {/* Active Execution Stepper Log */}
              {workflowLogs.length > 0 && (
                <div className="p-4 rounded-xl bg-[#05121d] border border-cyan-500/35 space-y-2">
                  <div className="text-xs font-bold text-cyan-200 uppercase tracking-wider">
                    Workflow Execution Status
                  </div>
                  <div className="space-y-1.5">
                    {workflowLogs.map((log, idx) => (
                      <div
                        key={log.stepId}
                        className="px-3 py-2 rounded-lg bg-black/30 border border-white/10 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-slate-500 tabular-nums">{idx + 1}.</span>
                          <span className="font-bold text-white">{log.appName}</span>
                          <span className="text-slate-400 truncate">{log.detail}</span>
                        </div>
                        <span
                          className={`font-mono text-[11px] shrink-0 ${
                            log.status === "success"
                              ? "text-emerald-300"
                              : log.status === "running"
                              ? "text-cyan-300"
                              : log.status === "unavailable" || log.status === "error"
                              ? "text-rose-400"
                              : "text-slate-400"
                          }`}
                        >
                          {log.status.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Saved Multi-App Workflows */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {workflows.map((wf) => {
                  const isRunning = runningWorkflowId === wf.id;
                  return (
                    <div
                      key={wf.id}
                      className="p-4 rounded-xl bg-[#05111c] border border-cyan-500/25 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white">{wf.name}</h3>
                          <button
                            onClick={() =>
                              onUpdateWorkflows(workflows.filter((item) => item.id !== wf.id))
                            }
                            className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                            title="Delete Workflow"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{wf.description}</p>

                        <div className="mt-3 space-y-1">
                          {wf.steps.map((step, i) => {
                            const app = findAndroidAppByIdOrName(step.appId);
                            const st = availabilityMap[step.appId] || "unknown";
                            return (
                              <div
                                key={step.id}
                                className="text-[11px] flex items-center justify-between gap-2 text-slate-300 bg-black/25 px-2.5 py-1.5 rounded border border-white/5"
                              >
                                <span className="truncate">
                                  <span className="font-mono text-slate-500 mr-1.5">{i + 1}.</span>
                                  <strong className="text-white">{app?.name || step.appId}</strong>
                                  {step.actionNote ? ` — ${step.actionNote}` : ""}
                                </span>
                                <span
                                  className={`font-mono shrink-0 ${
                                    st === "unavailable" ? "text-rose-400" : "text-cyan-300"
                                  }`}
                                >
                                  {step.delaySeconds}s
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {wf.steps.length} Apps
                        </span>
                        <button
                          onClick={() => handleRunWorkflow(wf)}
                          disabled={Boolean(runningWorkflowId)}
                          className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{isRunning ? "Running..." : "Run Workflow"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Create Custom Multi-App Workflow */}
              <div className="p-4 rounded-xl bg-[#040e18] border border-white/10 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                  Create Multi-App Workflow
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={newWorkflowName}
                    onChange={(e) => setNewWorkflowName(e.target.value)}
                    placeholder="Workflow name (e.g. Evening Social & Maps)"
                    className="px-3 py-2 rounded-lg bg-[#061522] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      value={draftStepAppId}
                      onChange={(e) => setDraftStepAppId(e.target.value)}
                      className="flex-1 px-2.5 py-2 rounded-lg bg-[#061522] border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
                    >
                      {ANDROID_COMPATIBLE_APPS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={draftStepDelay}
                      onChange={(e) => setDraftStepDelay(Number(e.target.value) || 2)}
                      className="w-16 px-2 py-2 rounded-lg bg-[#061522] border border-white/10 text-xs text-white text-center font-mono"
                      title="Delay seconds"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={draftStepNote}
                    onChange={(e) => setDraftStepNote(e.target.value)}
                    placeholder="Step action note / search query (optional)"
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#061522] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftStep}
                    className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Step</span>
                  </button>
                </div>

                {newWorkflowSteps.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {newWorkflowSteps.map((st, idx) => (
                      <div
                        key={st.id}
                        className="px-2.5 py-1 rounded bg-[#061522] border border-cyan-500/25 text-xs flex items-center gap-2"
                      >
                        <span className="font-mono text-slate-400">{idx + 1}.</span>
                        <span className="font-semibold text-white">
                          {findAndroidAppByIdOrName(st.appId)?.name || st.appId}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setNewWorkflowSteps((prev) => prev.filter((x) => x.id !== st.id))
                          }
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleCreateWorkflow}
                    disabled={!newWorkflowName.trim() || newWorkflowSteps.length === 0}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Save Multi-App Workflow
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
