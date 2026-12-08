import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Search,
  Youtube,
  Music,
  Camera,
  CloudSun,
  Calculator,
  Timer,
  CheckSquare,
  Database,
  SunMedium,
  MapPin,
  MessageCircle,
  BookOpen,
  Newspaper,
  Settings,
  Sparkles,
  Mic,
  MicOff,
  ExternalLink,
  Video,
  Smartphone,
  ShieldCheck,
  Maximize2,
  Minimize2,
  ArrowRight,
  Compass,
  HeartPulse,
  FolderOpen,
  Film,
  Layers,
} from "lucide-react";
import { LAUNCHER_APPS } from "../constants";
import { AppId } from "../types";
import {
  POPULAR_EXTERNAL_APPS,
  ExternalAppTarget,
  resolveExternalAppTarget,
} from "./UniversalAppPortalModal";
import { getBestNativeDeepLink, triggerNativeUri } from "../utils/nativeAppLauncher";

interface AppDrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchApp: (appId: AppId) => void;
  onLaunchExternalApp?: (target: ExternalAppTarget) => void;
  onOpenAndroidLauncher?: () => void;
  onAnnounceVoice?: (text: string) => void;
}

export const AppDrawerModal: React.FC<AppDrawerModalProps> = ({
  isOpen,
  onClose,
  onLaunchApp,
  onLaunchExternalApp,
  onOpenAndroidLauncher,
  onAnnounceVoice,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsVoiceListening(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const iconMap: Record<string, React.ElementType> = {
    Youtube,
    Search,
    Music,
    Camera,
    CloudSun,
    Calculator,
    Timer,
    CheckSquare,
    Database,
    SunMedium,
    MapPin,
    MessageCircle,
    BookOpen,
    Newspaper,
    Settings,
    Video,
    Smartphone,
    ShieldCheck,
    Compass,
    HeartPulse,
    FolderOpen,
    Film,
  };

  const launchBySpokenName = (spoken: string) => {
    const clean = spoken.toLowerCase().trim();
    if (!clean) return;

    // 0. Back to Jarvis / Open Jarvis -> Close drawer and return straight to Jarvis Core
    const norm = clean.replace(/[.,!?]+/g, " ").replace(/\s+/g, " ").trim();
    if (
      /\b(?:back\s+to\s+(?:maya|jarvis)|return\s+to\s+(?:maya|jarvis)|go\s+back\s+to\s+(?:maya|jarvis)|wapas\s+(?:maya|jarvis)|(?:maya|jarvis)\s+wapas)\b/i.test(norm) ||
      /^(?:(?:maya|jarvis)\s+)?(?:back|wapas|home)(?:\s+(?:to\s+)?(?:maya|jarvis))?$/i.test(norm) ||
      /^(?:(?:maya|jarvis)\s+)?(?:open|launch|kholo|show)\s+(?:maya|jarvis)(?:\s+(?:app|aap|home))?$/i.test(norm)
    ) {
      onAnnounceVoice?.("Main wapas aa gaya hoon! J.A.R.V.I.S. open ho gaya hai.");
      onClose();
      return;
    }

    // 1. Match built-in apps first
    for (const app of LAUNCHER_APPS.filter((a) => !a.externalUrl)) {
      if (
        app.name.toLowerCase().includes(clean) ||
        clean.includes(app.name.toLowerCase()) ||
        app.voiceCommands.some((cmd) => clean.includes(cmd))
      ) {
        onAnnounceVoice?.(`Bina type kiye ${app.name} complete open kar rahi hoon.`);
        onLaunchApp(app.id);
        onClose();
        return;
      }
    }

    // 2. Match popular external mobile/web apps -> Trigger native app + interactive launch dock
    for (const ext of POPULAR_EXTERNAL_APPS) {
      if (ext.keywords.some((k) => clean.includes(k)) || clean.includes(ext.name.toLowerCase())) {
        const nativeHref = getBestNativeDeepLink(ext.id, ext.deepLink, ext.url);
        onAnnounceVoice?.(`Seedha ${ext.name} app open kar rahi hoon.`);
        triggerNativeUri(nativeHref);
        onLaunchExternalApp?.({
          name: ext.name,
          url: ext.url,
          deepLink: nativeHref,
          embedUrl: ext.embeddableUrl,
          category: ext.category,
          description: `Direct app launcher for ${ext.name}`,
        });
        onClose();
        return;
      }
    }

    // 3. Fallback universal direct app launch
    const resolved = resolveExternalAppTarget(spoken);
    onAnnounceVoice?.(`Seedha ${resolved.name} app open kar rahi hoon.`);
    if (resolved.deepLink) {
      triggerNativeUri(resolved.deepLink);
    }
    onLaunchExternalApp?.(resolved);
    onClose();
  };

  const handleToggleVoiceLaunch = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceHint("Voice browser support available nahi hai — direct app par tap karein.");
      return;
    }

    if (isVoiceListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsVoiceListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;

    rec.onstart = () => {
      setIsVoiceListening(true);
      setVoiceHint("Bolo kaunsa app kholna hai (e.g. WhatsApp, Instagram, YouTube)...");
    };

    rec.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join(" ")
        .trim();
      setSearchQuery(transcript);
      if (event.results[event.results.length - 1].isFinal) {
        setIsVoiceListening(false);
        setVoiceHint(`Detected: "${transcript}" — Opening...`);
        launchBySpokenName(transcript);
      }
    };

    rec.onerror = () => {
      setIsVoiceListening(false);
      setVoiceHint("Dobara Mic par tap karke app ka naam bolein.");
    };

    rec.onend = () => {
      setIsVoiceListening(false);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const filteredApps = LAUNCHER_APPS.filter((app) => {
    const matchesSearch =
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.voiceCommands.some((cmd) => cmd.includes(searchQuery.toLowerCase()));

    const matchesCategory = activeCategory === "all" || app.category === activeCategory;

    return matchesSearch && matchesCategory;
  });

  const filteredExternalApps = POPULAR_EXTERNAL_APPS.filter((ext) => {
    const matchesSearch =
      ext.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ext.keywords.some((k) => k.includes(searchQuery.toLowerCase())) ||
      ext.category.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeCategory === "all" || activeCategory === "mobile") {
      return matchesSearch;
    }
    return false;
  });

  const handleOpenCustomQuery = () => {
    if (!searchQuery.trim() || !onLaunchExternalApp) return;
    onLaunchExternalApp(resolveExternalAppTarget(searchQuery));
    onClose();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-3 sm:p-6"
      } bg-slate-950/85 backdrop-blur-md animate-fade-in`}
    >
      <div
        className={`relative w-full ${
          isFullscreen
            ? "h-full max-w-none max-h-none rounded-none border-none"
            : "max-w-5xl max-h-[90vh] rounded-3xl border border-white/15"
        } bg-slate-900/95 shadow-2xl overflow-hidden flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-linear-to-tr from-violet-600 via-indigo-600 to-pink-500 p-0.5 shadow-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  J.A.R.V.I.S. Universal App Center
                </h2>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  1-Tap Complete Open
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Bina type kiye kisi bhi app par tap karein ya Mic se app ka naam bolkar direct poora app kholein
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleVoiceLaunch}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                isVoiceListening
                  ? "bg-rose-500 text-white animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.5)]"
                  : "bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-300 border border-cyan-400/40"
              }`}
              title="Bina type kiye sirf bolkar koi bhi complete app open karein"
            >
              {isVoiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isVoiceListening ? "Listening..." : "Speak App Name"}</span>
            </button>

            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Full Screen"}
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

        {/* Search, Voice & Categories Bar */}
        <div className="p-4 border-b border-white/10 bg-slate-950/20 space-y-2">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-96 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Optional search — ya bina type kiye Mic / card tap karein"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleOpenCustomQuery();
                  }}
                  className="w-full pl-9 pr-10 py-2 text-xs bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-400 focus:outline-hidden focus:border-violet-500 transition-colors"
                />
                <button
                  onClick={handleToggleVoiceLaunch}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg cursor-pointer ${
                    isVoiceListening
                      ? "bg-rose-500 text-white"
                      : "text-cyan-300 hover:bg-white/10"
                  }`}
                  title="Speak app name to open directly"
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>
              </div>
              {searchQuery.trim() && onLaunchExternalApp && (
                <button
                  onClick={handleOpenCustomQuery}
                  className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 self-start sm:self-auto overflow-x-auto w-full sm:w-auto">
              {[
                { id: "all", label: "All Apps" },
                { id: "mobile", label: "Mobile & Social" },
                { id: "media", label: "Media & Sound" },
                { id: "tools", label: "Tools" },
                { id: "productivity", label: "Productivity" },
                { id: "search", label: "Web & Info" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                    activeCategory === cat.id
                      ? "bg-violet-600 text-white shadow-xs"
                      : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {voiceHint && (
            <div className="text-[11px] text-cyan-300 font-medium px-1">{voiceHint}</div>
          )}
        </div>

        {/* Apps Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Direct Connected Core Apps (YouTube, Facebook, WhatsApp, Instagram, VN, File Manager + Android Bridge) */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-400/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-200">
                  Direct Connected Core Apps
                </h3>
              </div>
              {onOpenAndroidLauncher && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenAndroidLauncher();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Android Intent & Workflows</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {[
                { id: "youtube", label: "YouTube", emoji: "▶️", builtin: "youtube" as AppId, color: "from-red-600 to-rose-600" },
                { id: "facebook", label: "Facebook", emoji: "📘", builtin: "facebook" as AppId, color: "from-blue-600 to-indigo-700" },
                { id: "tiktok", label: "TikTok", emoji: "🎵", builtin: "tiktok" as AppId, color: "from-pink-600 via-rose-500 to-cyan-500" },
                { id: "whatsapp", label: "WhatsApp", emoji: "💬", builtin: "whatsapp" as AppId, color: "from-emerald-600 to-green-500" },
                { id: "instagram", label: "Instagram", emoji: "📸", builtin: "instagram" as AppId, color: "from-pink-500 to-amber-500" },
                { id: "vn", label: "VN Editor", emoji: "🎞️", url: "https://www.vlognow.me/", deepLink: "vn://", color: "from-violet-600 to-fuchsia-600" },
                { id: "filemanager", label: "File Manager", emoji: "📁", builtin: "filemanager" as AppId, color: "from-amber-500 to-orange-600" },
              ].map((core) => (
                <button
                  key={core.id}
                  onClick={() => {
                    if (core.builtin) {
                      onAnnounceVoice?.(`Direct ${core.label} connect aur open ho raha hai.`);
                      onLaunchApp(core.builtin);
                      onClose();
                      return;
                    }
                    const nativeHref = getBestNativeDeepLink(core.id, core.deepLink, core.url);
                    onAnnounceVoice?.(`Direct ${core.label} connect aur open ho raha hai.`);
                    triggerNativeUri(nativeHref);
                    onLaunchExternalApp?.({
                      name: core.label,
                      url: core.url || "https://www.google.com",
                      deepLink: nativeHref,
                      platformId: core.id,
                      description: `Direct connection with ${core.label}`,
                    });
                    onClose();
                  }}
                  className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400/50 transition-all flex items-center gap-2.5 cursor-pointer text-left"
                >
                  <div className={`w-9 h-9 rounded-xl bg-linear-to-tr ${core.color} flex items-center justify-center text-base shrink-0`}>
                    {core.emoji}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{core.label}</div>
                    <div className="text-[10px] text-emerald-300">Connected</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {filteredApps.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filteredApps.map((app) => {
                const Icon = iconMap[app.iconName] || Sparkles;
                return (
                  <div
                    key={app.id}
                    onClick={() => {
                      onAnnounceVoice?.(`Opening ${app.name} in complete fullscreen.`);
                      if (app.externalUrl && onLaunchExternalApp) {
                        const nativeHref = getBestNativeDeepLink(app.id, undefined, app.externalUrl);
                        triggerNativeUri(nativeHref);
                        onLaunchExternalApp({
                          name: app.name,
                          url: app.externalUrl,
                          deepLink: nativeHref,
                          platformId: app.id,
                          description: app.description,
                        });
                      } else {
                        onLaunchApp(app.id);
                      }
                      onClose();
                    }}
                    className="group relative flex flex-col p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-violet-500/50 transition-all duration-200 cursor-pointer hover:scale-[1.02] active:scale-[0.98] shadow-sm justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-11 h-11 rounded-2xl bg-linear-to-tr ${app.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-300">
                          1-TAP
                        </span>
                      </div>

                      <h3 className="font-semibold text-sm text-white group-hover:text-violet-300 transition-colors">
                        {app.name}
                      </h3>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">
                        {app.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center gap-1.5 text-[10px] text-violet-400 font-mono">
                      <Mic className="w-3 h-3 text-violet-400 shrink-0" />
                      <span className="truncate">"{app.voiceCommands[0]}"</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredExternalApps.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Mobile, Social, Shopping & Payment Apps (1-Tap Direct Complete Launch)
                </h3>
                <span className="text-[11px] text-slate-400">Tap card = Direct Open</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredExternalApps.map((ext) => {
                  const nativeHref = getBestNativeDeepLink(ext.id, ext.deepLink, ext.url);
                  return (
                    <a
                      key={ext.id}
                      href={nativeHref}
                      target="_top"
                      rel="noopener noreferrer"
                      onClick={() => {
                        onAnnounceVoice?.(`Seedha ${ext.name} app open kar rahi hoon.`);
                        setTimeout(() => {
                          if (!document.hidden && onLaunchExternalApp) {
                            onLaunchExternalApp({
                              name: ext.name,
                              url: ext.url,
                              deepLink: nativeHref,
                              embedUrl: ext.embeddableUrl,
                              category: ext.category,
                              description: `Direct app launcher for ${ext.name}`,
                            });
                          }
                          onClose();
                        }, 500);
                      }}
                      className="group p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400/50 transition-all flex items-center gap-3 cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-xl bg-linear-to-tr ${ext.color} flex items-center justify-center text-lg shadow-md shrink-0 group-hover:scale-110 transition-transform`}
                      >
                        {ext.emoji}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="font-semibold text-xs text-white truncate group-hover:text-cyan-300">
                            {ext.name}
                          </h4>
                          <Smartphone className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                        </div>
                        <span className="text-[10px] text-emerald-300">{ext.category} • Direct App</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-6 py-3.5 bg-slate-950/60 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Zero-typing ready: Tap any card directly or speak "[App Name] kholo"</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
