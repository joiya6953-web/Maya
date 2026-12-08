import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  ExternalLink,
  Maximize2,
  Minimize2,
  Smartphone,
  Globe,
  Sparkles,
  Search,
  ArrowRight,
  UserPlus,
  Video,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  Compass,
  Link as LinkIcon,
} from "lucide-react";
import { getBestNativeDeepLink, triggerNativeUri } from "../utils/nativeAppLauncher";
import {
  UNIVERSAL_PLATFORMS,
  resolveUniversalWorkPlan,
  UniversalWorkActionType,
} from "../utils/universalWebAgent";
import { sanitizeNavigationUrl } from "../utils/safeUrl";

export interface ExternalAppTarget {
  name: string;
  url: string;
  deepLink?: string;
  embedUrl?: string;
  category?: string;
  description?: string;
  taskQuery?: string;
  actionType?: UniversalWorkActionType | "launch";
  platformId?: string;
  signupUrl?: string;
  uploadUrl?: string;
  autoInspectWeb?: boolean;
}

export interface KnownExternalApp {
  id: string;
  name: string;
  keywords: string[];
  url: string;
  deepLink: string;
  embeddableUrl?: string;
  color: string;
  emoji: string;
  category: string;
}

export const POPULAR_EXTERNAL_APPS: KnownExternalApp[] = [
  {
    id: "instagram",
    name: "Instagram",
    keywords: ["instagram", "insta", "reels"],
    url: "https://www.instagram.com",
    deepLink: "instagram://app",
    color: "from-pink-500 via-rose-500 to-amber-500",
    emoji: "📸",
    category: "Social",
  },
  {
    id: "facebook",
    name: "Facebook",
    keywords: ["facebook", "fb"],
    url: "https://www.facebook.com",
    deepLink: "fb://feed",
    color: "from-blue-600 to-indigo-700",
    emoji: "📘",
    category: "Social",
  },
  {
    id: "vn",
    name: "VN Video Editor",
    keywords: ["vn", "vn editor", "vn video editor", "vn app", "vlognow"],
    url: "https://www.vlognow.me/",
    deepLink: "vn://",
    color: "from-violet-600 to-fuchsia-600",
    emoji: "🎞️",
    category: "Video Editor",
  },
  {
    id: "filemanager",
    name: "File Manager",
    keywords: ["file manager", "filemanager", "files", "my files", "file explorer"],
    url: "https://files.google.com/",
    deepLink: "content://com.android.externalstorage.documents/root/primary",
    color: "from-amber-500 to-yellow-600",
    emoji: "📁",
    category: "System",
  },
  {
    id: "spotify",
    name: "Spotify",
    keywords: ["spotify", "songs app", "gaane"],
    url: "https://open.spotify.com",
    deepLink: "spotify://",
    color: "from-emerald-500 to-green-600",
    emoji: "🎧",
    category: "Music",
  },
  {
    id: "telegram",
    name: "Telegram",
    keywords: ["telegram", "tg"],
    url: "https://web.telegram.org",
    deepLink: "tg://resolve",
    color: "from-sky-500 to-blue-600",
    emoji: "✈️",
    category: "Chat",
  },
  {
    id: "gmail",
    name: "Gmail",
    keywords: ["gmail", "email", "mail"],
    url: "https://mail.google.com",
    deepLink: "mailto:",
    color: "from-red-500 to-orange-500",
    emoji: "✉️",
    category: "Productivity",
  },
  {
    id: "maps",
    name: "Google Maps",
    keywords: ["maps", "google maps", "map", "navigation", "rasta", "directions", "location"],
    url: "https://www.google.com/maps",
    deepLink: "geo:0,0",
    embeddableUrl: "https://www.openstreetmap.org/export/embed.html",
    color: "from-teal-500 to-emerald-600",
    emoji: "🗺️",
    category: "Navigation",
  },
  {
    id: "google",
    name: "Google Search",
    keywords: ["google", "browser", "chrome", "search"],
    url: "https://www.google.com",
    deepLink: "googlechrome://",
    embeddableUrl: "https://www.wikipedia.org",
    color: "from-blue-500 to-cyan-500",
    emoji: "🔍",
    category: "Web",
  },
  {
    id: "wikipedia",
    name: "Wikipedia",
    keywords: ["wikipedia", "wiki", "encyclopedia"],
    url: "https://www.wikipedia.org",
    deepLink: "https://www.wikipedia.org",
    embeddableUrl: "https://en.m.wikipedia.org/wiki/Main_Page",
    color: "from-slate-600 to-slate-800",
    emoji: "📚",
    category: "Knowledge",
  },
  {
    id: "news",
    name: "Live News",
    keywords: ["news", "khabar", "headlines", "samachar"],
    url: "https://news.google.com",
    deepLink: "https://news.google.com",
    color: "from-indigo-600 to-blue-700",
    emoji: "📰",
    category: "News",
  },
  {
    id: "amazon",
    name: "Amazon",
    keywords: ["amazon", "shopping"],
    url: "https://www.amazon.in",
    deepLink: "com.amazon.mobile.shopping://",
    color: "from-amber-500 to-orange-600",
    emoji: "🛒",
    category: "Shopping",
  },
  {
    id: "flipkart",
    name: "Flipkart",
    keywords: ["flipkart"],
    url: "https://www.flipkart.com",
    deepLink: "flipkart://",
    color: "from-blue-600 to-yellow-500",
    emoji: "🛍️",
    category: "Shopping",
  },
  {
    id: "netflix",
    name: "Netflix",
    keywords: ["netflix", "movies", "series"],
    url: "https://www.netflix.com",
    deepLink: "nflx://",
    color: "from-red-600 to-rose-800",
    emoji: "🎬",
    category: "Media",
  },
  {
    id: "snapchat",
    name: "Snapchat",
    keywords: ["snapchat", "snap"],
    url: "https://web.snapchat.com",
    deepLink: "snapchat://",
    color: "from-yellow-400 to-amber-500",
    emoji: "👻",
    category: "Social",
  },
  {
    id: "twitter",
    name: "X / Twitter",
    keywords: ["twitter", "x app"],
    url: "https://x.com",
    deepLink: "twitter://",
    color: "from-slate-700 to-slate-950",
    emoji: "𝕏",
    category: "Social",
  },
  {
    id: "playstore",
    name: "Play Store",
    keywords: ["play store", "playstore", "app store"],
    url: "https://play.google.com/store",
    deepLink: "market://search?q=",
    color: "from-emerald-500 to-cyan-600",
    emoji: "▶️",
    category: "Apps",
  },
  {
    id: "github",
    name: "GitHub",
    keywords: ["github", "git"],
    url: "https://github.com",
    deepLink: "https://github.com",
    color: "from-slate-800 to-zinc-900",
    emoji: "💻",
    category: "Dev",
  },
  {
    id: "paytm",
    name: "Paytm",
    keywords: ["paytm", "upi"],
    url: "https://paytm.com",
    deepLink: "paytmmp://",
    color: "from-sky-500 to-indigo-600",
    emoji: "💳",
    category: "Payments",
  },
  {
    id: "phonepe",
    name: "PhonePe",
    keywords: ["phonepe", "phone pe"],
    url: "https://www.phonepe.com",
    deepLink: "phonepe://",
    color: "from-purple-600 to-indigo-700",
    emoji: "💸",
    category: "Payments",
  },
];

export function resolveExternalAppTarget(rawAppNameOrCommand: string): ExternalAppTarget {
  const lower = rawAppNameOrCommand
    .toLowerCase()
    .replace(/\b(?:play\s*store|playstore)\s*(?:me|mein|par|pe)?\s*(?:koi\s+)?(?:app|aap)?\s*(?:open\s+)?(?:nahi|mat|not)\b/gi, " ")
    .trim();

  for (const app of POPULAR_EXTERNAL_APPS) {
    if (app.id === "playstore") {
      if (!/^(?:maya\s+)?(?:open|launch|kholo)?\s*(?:google\s+)?(?:play\s*store|playstore)/i.test(lower)) {
        continue;
      }
    }
    if (app.keywords.some((k) => lower.includes(k))) {
      const plan = resolveUniversalWorkPlan(rawAppNameOrCommand);
      return {
        name: app.name,
        url: plan.actionUrl || app.url,
        deepLink: plan.nativeUri || getBestNativeDeepLink(app.id, app.deepLink, app.url),
        embedUrl: app.embeddableUrl,
        category: app.category,
        description: `Direct native app launcher for ${app.name}`,
        taskQuery: plan.taskQuery,
        platformId: app.id,
        signupUrl: plan.signupUrl,
        uploadUrl: plan.uploadUrl,
      };
    }
  }

  const plan = resolveUniversalWorkPlan(rawAppNameOrCommand);
  if (plan.detectedDomain) {
    return {
      name: plan.targetName,
      url: plan.actionUrl,
      deepLink: plan.nativeUri,
      category: plan.category,
      description: `Live Website & App Portal for ${plan.targetName}`,
      taskQuery: plan.taskQuery,
      actionType: plan.actionType,
      platformId: plan.platformId,
      signupUrl: plan.signupUrl,
      uploadUrl: plan.uploadUrl,
      autoInspectWeb: true,
    };
  }

  const cleanedName = lower
    .replace(
      /\b(?:maya|please|open|kholo|chalao|karo|kare|kre|start|launch|app|aap|mere liye|jao|mein|me|real|balke|nahi|koi|website|link|sidha|seedha|directly|direct)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
  const displayName = cleanedName
    ? cleanedName.charAt(0).toUpperCase() + cleanedName.slice(1)
    : "Native App";
  const domainGuess = cleanedName.toLowerCase().replace(/[^a-z0-9]/g, "");

  return {
    name: displayName,
    url: domainGuess
      ? `https://www.google.com/search?q=${encodeURIComponent(displayName + " official")}`
      : "https://www.google.com",
    deepLink: getBestNativeDeepLink(domainGuess || displayName),
    category: "Native App",
    description: `Direct Native Launcher for ${displayName}`,
  };
}

interface WebAgentResult {
  accessible: boolean;
  url: string;
  pageTitle: string;
  summary: string;
  detectedActions: Array<{ label: string; url: string }>;
}

interface SavedAccountDraft {
  platform: string;
  displayName: string;
  username: string;
  emailOrPhone: string;
  bio: string;
  signupUrl: string;
  savedAt: number;
}

interface UniversalAppPortalModalProps {
  target: ExternalAppTarget | null;
  onClose: () => void;
  onAnnounceVoice?: (text: string) => void;
  onOpenVideoUploader?: (platformName?: string) => void;
}

const ACCOUNTS_DRAFT_STORAGE_KEY = "maya_account_setup_drafts_v1";

export const UniversalAppPortalModal: React.FC<UniversalAppPortalModalProps> = ({
  target,
  onClose,
  onAnnounceVoice,
  onOpenVideoUploader,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [activeTab, setActiveTab] = useState<"work" | "account">("work");
  const [quickQuery, setQuickQuery] = useState("");
  const [targetWebUrl, setTargetWebUrl] = useState("");
  const [webTaskText, setWebTaskText] = useState("");
  const [isInspectingWeb, setIsInspectingWeb] = useState(false);
  const [webResult, setWebResult] = useState<WebAgentResult | null>(null);
  const [isListeningSearch, setIsListeningSearch] = useState(false);

  // Account setup assistant states
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>("instagram");
  const [customSiteInput, setCustomSiteInput] = useState("");
  const [accountName, setAccountName] = useState("J.A.R.V.I.S. Creator");
  const [accountHandle, setAccountHandle] = useState(() => `jarvis_user_${Math.floor(100 + Math.random() * 899)}`);
  const [accountContact, setAccountContact] = useState("");
  const [accountBio, setAccountBio] = useState("Creating daily updates, vlogs & smart tech content ✨");
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [savedDrafts, setSavedDrafts] = useState<SavedAccountDraft[]>(() => {
    try {
      const raw = localStorage.getItem(ACCOUNTS_DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const runLiveWebInspection = useCallback(
    async (urlToInspect: string, taskToRun: string) => {
      if (!urlToInspect.trim()) return;
      setIsInspectingWeb(true);
      try {
        const res = await fetch("/api/web-agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: urlToInspect.trim(), task: taskToRun.trim() }),
        });
        if (res.ok) {
          const data: WebAgentResult = await res.json();
          setWebResult(data);
          if (data.summary) {
            onAnnounceVoice?.(data.summary);
          }
        }
      } catch {
        // fallback cleanly
      } finally {
        setIsInspectingWeb(false);
      }
    },
    [onAnnounceVoice]
  );

  useEffect(() => {
    if (!target) return;
    setActiveTab(target.actionType === "create_account" ? "account" : "work");
    setTargetWebUrl(target.url || "");
    setWebTaskText(target.taskQuery || "");
    setQuickQuery(target.taskQuery || "");
    setWebResult(null);

    if (target.platformId && UNIVERSAL_PLATFORMS.some((p) => p.id === target.platformId)) {
      setSelectedPlatformId(target.platformId);
    }

    if (target.deepLink && !target.deepLink.startsWith("http")) {
      triggerNativeUri(target.deepLink);
    }

    if (target.autoInspectWeb && target.url) {
      runLiveWebInspection(target.url, target.taskQuery || "");
    }
  }, [target, runLiveWebInspection]);

  if (!target) return null;

  const activeAccountPlatform =
    UNIVERSAL_PLATFORMS.find((p) => p.id === selectedPlatformId) || UNIVERSAL_PLATFORMS[1];

  const resolvedSignupUrl = customSiteInput.trim()
    ? `https://${customSiteInput.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "")}/signup`
    : target.actionType === "create_account" && target.signupUrl
    ? target.signupUrl
    : activeAccountPlatform.signupUrl;

  const resolvedPlatformLabel = customSiteInput.trim()
    ? customSiteInput.trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "")
    : activeAccountPlatform.name;

  const activeSearchHref = quickQuery.trim()
    ? target.name.toLowerCase().includes("wikipedia")
      ? `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(quickQuery.trim())}`
      : activeAccountPlatform.searchUrlTemplate && target.platformId === activeAccountPlatform.id
      ? activeAccountPlatform.searchUrlTemplate(quickQuery.trim())
      : `https://www.google.com/search?q=${encodeURIComponent(quickQuery.trim())}`
    : targetWebUrl || target.url;

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(key);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleSaveAccountDraft = () => {
    const newDraft: SavedAccountDraft = {
      platform: resolvedPlatformLabel,
      displayName: accountName.trim() || "J.A.R.V.I.S. User",
      username: accountHandle.trim(),
      emailOrPhone: accountContact.trim(),
      bio: accountBio.trim(),
      signupUrl: resolvedSignupUrl,
      savedAt: Date.now(),
    };
    const updated = [newDraft, ...savedDrafts.filter((d) => d.platform !== resolvedPlatformLabel)].slice(0, 8);
    setSavedDrafts(updated);
    try {
      localStorage.setItem(ACCOUNTS_DRAFT_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
    handleCopyText("all", `${accountName}\n@${accountHandle}\n${accountBio}`);
    onAnnounceVoice?.(
      `${resolvedPlatformLabel} account ka naam, username aur bio copy aur save kar liya hai. Ab Sign-Up page open kar rahi hoon — aap bas OTP ya CAPTCHA confirm kar dena.`
    );
  };

  const handleVoiceQuickSearch = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onstart = () => setIsListeningSearch(true);
    rec.onresult = (e: any) => {
      const spoken = e.results?.[0]?.[0]?.transcript?.trim() || "";
      if (spoken) {
        const norm = spoken.toLowerCase().replace(/[.,!?]+/g, " ").replace(/\s+/g, " ").trim();
        if (
          /\b(?:back\s+to\s+(?:maya|jarvis)|return\s+to\s+(?:maya|jarvis)|go\s+back\s+to\s+(?:maya|jarvis)|wapas\s+(?:maya|jarvis)|(?:maya|jarvis)\s+wapas)\b/i.test(norm) ||
          /^(?:(?:maya|jarvis)\s+)?(?:back|wapas|home)(?:\s+(?:to\s+)?(?:maya|jarvis))?$/i.test(norm) ||
          /^(?:(?:maya|jarvis)\s+)?(?:open|launch|kholo|show)\s+(?:maya|jarvis)(?:\s+(?:app|aap|home))?$/i.test(norm)
        ) {
          onAnnounceVoice?.("Main wapas aa gaya! J.A.R.V.I.S. open ho gaya hai.");
          setIsListeningSearch(false);
          onClose();
          return;
        }
        setQuickQuery(spoken);
        setWebTaskText(spoken);
        onAnnounceVoice?.(`${spoken} ke liye kaam ready hai.`);
      }
      setIsListeningSearch(false);
    };
    rec.onerror = () => setIsListeningSearch(false);
    rec.onend = () => setIsListeningSearch(false);
    rec.start();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-3 sm:p-6"
      } bg-slate-950/90 backdrop-blur-md animate-fade-in`}
    >
      <div
        className={`relative w-full ${
          isFullscreen
            ? "h-full max-w-none max-h-none rounded-none border-none"
            : "max-w-4xl h-[88vh] rounded-3xl border border-cyan-500/30"
        } bg-slate-900 shadow-2xl overflow-hidden flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-slate-950/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">{target.name}</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  WEB & APP AGENT
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {target.description || `Kisi bhi website, app action aur account setup ke liye ready`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Switch Tabs */}
            <div className="flex bg-slate-900 border border-white/10 rounded-xl p-0.5 text-xs">
              <button
                onClick={() => setActiveTab("work")}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "work"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>App & Web Work</span>
              </button>
              <button
                onClick={() => setActiveTab("account")}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === "account"
                    ? "bg-cyan-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>

            {onOpenVideoUploader && (
              <button
                onClick={() => onOpenVideoUploader(resolvedPlatformLabel)}
                className="px-3 py-1.5 rounded-xl bg-purple-600/90 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Open Video Upload Studio"
              >
                <Video className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Upload Video</span>
              </button>
            )}

            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col overflow-y-auto p-6 space-y-5">
          {activeTab === "work" ? (
            <>
              {/* Any Website Live Agent Executor */}
              <div className="p-4 rounded-2xl bg-slate-950/75 border border-cyan-500/25 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Kisi Bhi Website Par Ja Kar Kaam Karein</span>
                  </span>
                  <span className="text-[11px] text-slate-400">Live fetch + direct launch</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={targetWebUrl}
                    onChange={(e) => setTargetWebUrl(e.target.value)}
                    placeholder="Website URL (e.g. wikipedia.org, amazon.in, github.com)"
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-400"
                  />
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={webTaskText}
                        onChange={(e) => {
                          setWebTaskText(e.target.value);
                          setQuickQuery(e.target.value);
                        }}
                        placeholder="Kaam likhein ya bolein..."
                        className="w-full pl-8 pr-9 py-2.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-400"
                      />
                      <button
                        onClick={handleVoiceQuickSearch}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                          isListeningSearch
                            ? "bg-rose-500 text-white animate-pulse"
                            : "bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/35"
                        }`}
                      >
                        🎙️
                      </button>
                    </div>
                    <button
                      onClick={() => runLiveWebInspection(targetWebUrl, webTaskText)}
                      disabled={isInspectingWeb || !targetWebUrl.trim()}
                      className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      {isInspectingWeb ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5" />
                      )}
                      <span>Run Work</span>
                    </button>
                  </div>
                </div>

                {/* Live Web Agent Summary Output */}
                    {webResult && (
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/25 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {webResult.pageTitle}
                      </span>
                      <a
                        href={sanitizeNavigationUrl(webResult.url, false)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 shrink-0"
                      >
                        <span>Open Page</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{webResult.summary}</p>
                    {webResult.detectedActions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {webResult.detectedActions.map((act, i) => (
                          <a
                            key={i}
                            href={sanitizeNavigationUrl(act.url, false)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/30 text-[11px] font-medium text-cyan-200 flex items-center gap-1"
                          >
                            <LinkIcon className="w-3 h-3" />
                            <span>{act.label}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Embedded live preview when available */}
              {target.embedUrl && (
                <div className="flex-1 min-h-[280px] rounded-2xl overflow-hidden border border-white/15 bg-white">
                  <iframe
                    src={target.embedUrl}
                    title={target.name}
                    className="w-full h-full border-0"
                    sandbox="allow-scripts allow-same-origin allow-forms"
                  />
                </div>
              )}

              {/* Direct Native App & Action Launch Card */}
              <div className="p-6 rounded-2xl bg-slate-950/70 border border-white/10 flex flex-col items-center text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-linear-to-tr from-cyan-500 to-violet-600 flex items-center justify-center text-white shadow-lg">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{target.name} Direct Action Portal</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-md">
                    Phone me installed <strong>{target.name}</strong> app ke andar seedha jaane ya targeted webpage par kaam karne ke liye niche tap karein.
                  </p>
                </div>

                <div className="flex flex-wrap justify-center gap-3 w-full max-w-lg pt-2">
                  {target.deepLink && (
                    <a
                      href={sanitizeNavigationUrl(target.deepLink, true)}
                      target="_top"
                      rel="noopener noreferrer"
                      onClick={() => {
                        onAnnounceVoice?.(`Seedha ${target.name} app ke andar open kar rahi hoon.`);
                      }}
                      className="flex-1 min-w-[180px] py-3.5 px-5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(6,182,212,0.45)]"
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Go Inside {target.name} App</span>
                    </a>
                  )}

                  <a
                    href={sanitizeNavigationUrl(activeSearchHref, false)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onAnnounceVoice?.(`Opening ${target.name} website.`)}
                    className="flex-1 min-w-[160px] py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 border border-white/15 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open Target Website</span>
                  </a>
                </div>
              </div>
            </>
          ) : (
            /* CREATE ANY ACCOUNT ASSISTANT TAB */
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-2.5 text-xs text-amber-200">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Honest Real-Account Setup:</span> Har asli app ya website account banane par OTP, password ya CAPTCHA verification maangti hai. J.A.R.V.I.S. aapka <strong>Naam, Unique Username, Bio aur Profile</strong> ready aur copy karke seedha official <strong>Sign-Up page</strong> kholta hai!
                </div>
              </div>

              {/* Platform Selector */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">
                  Select Platform ya Custom Website Likhein:
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {UNIVERSAL_PLATFORMS.slice(0, 11).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedPlatformId(p.id);
                        setCustomSiteInput("");
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                        !customSiteInput && selectedPlatformId === p.id
                          ? "bg-cyan-500 text-slate-950 border-cyan-400"
                          : "bg-slate-950/70 text-slate-300 border-white/10 hover:border-cyan-400/50"
                      }`}
                    >
                      <span>{p.emoji}</span>
                      <span>{p.name}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={customSiteInput}
                  onChange={(e) => setCustomSiteInput(e.target.value)}
                  placeholder="Ya kisi bhi website ka naam likhein (e.g. canva.com, reddit.com, threads.net)"
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-950 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-400"
                />
              </div>

              {/* Profile Fields with 1-Click Copy */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-950/75 border border-white/10">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[11px] font-semibold text-slate-400">Full Name</span>
                    <button
                      onClick={() => handleCopyText("name", accountName)}
                      className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === "name" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === "name" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[11px] font-semibold text-slate-400">Unique Username / Handle</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setAccountHandle(
                            `${accountName.toLowerCase().replace(/[^a-z0-9]/g, "") || "jarvis"}_${Math.floor(1000 + Math.random() * 8999)}`
                          )
                        }
                        className="text-[11px] text-purple-300 hover:text-purple-200 cursor-pointer"
                      >
                        Auto Generate
                      </button>
                      <button
                        onClick={() => handleCopyText("handle", accountHandle)}
                        className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === "handle" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedField === "handle" ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={accountHandle}
                    onChange={(e) => setAccountHandle(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                  />
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                    Email or Phone Number (for OTP)
                  </span>
                  <input
                    type="text"
                    value={accountContact}
                    onChange={(e) => setAccountContact(e.target.value)}
                    placeholder="Optional: aapka email ya mobile number"
                    className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[11px] font-semibold text-slate-400">Account Bio</span>
                    <button
                      onClick={() => handleCopyText("bio", accountBio)}
                      className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === "bio" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === "bio" ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={accountBio}
                    onChange={(e) => setAccountBio(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <a
                  href={sanitizeNavigationUrl(resolvedSignupUrl, false)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleSaveAccountDraft}
                  className="flex-1 min-w-[220px] py-3.5 px-5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(6,182,212,0.4)]"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Copy Profile & Open {resolvedPlatformLabel} Sign-Up</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Saved Draft Profiles */}
              {savedDrafts.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 space-y-2">
                  <span className="text-xs font-bold text-slate-300 block">
                    Saved Account Setups ({savedDrafts.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {savedDrafts.map((d, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {d.platform} — @{d.username}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{d.displayName}</div>
                        </div>
                        <a
                          href={sanitizeNavigationUrl(d.signupUrl, false)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 font-semibold text-[11px] shrink-0"
                        >
                          Open
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
