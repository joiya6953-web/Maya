import React from "react";
import {
  X,
  BookOpen,
  Video,
  Eye,
  Camera,
  Activity,
  Gem,
  Compass,
  MessageCircle,
  CheckSquare,
  SunMedium,
  Smartphone,
  BellOff,
  Bell,
  Bot,
  Search,
  History,
  BrainCircuit,
  LayoutGrid,
  FolderOpen,
} from "lucide-react";

interface SkillsHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTaskRemindersMuted: boolean;
  onToggleTaskRemindersMuted: () => void;
  onOpenVideoPost: () => void;
  onOpenLiveVision: () => void;
  onOpenPriceScanner: () => void;
  onOpenMriScanner: () => void;
  onOpenXrayHud: () => void;
  onOpenWealthIntel: () => void;
  onOpenFutureOracle: () => void;
  onOpenWhatsApp: () => void;
  onOpenTasks: () => void;
  onOpenBriefing: () => void;
  onOpenPwaInstall: () => void;
  onOpenMultiAgent: () => void;
  onOpenWebSearch: () => void;
  onOpenChatHistory: () => void;
  onOpenEvolutionCore: () => void;
  onOpenAppDrawer?: () => void;
  onOpenFileManager?: () => void;
  onOpenAndroidLauncher?: () => void;
}

export const SkillsHubModal: React.FC<SkillsHubModalProps> = ({
  isOpen,
  onClose,
  isTaskRemindersMuted,
  onToggleTaskRemindersMuted,
  onOpenVideoPost,
  onOpenLiveVision,
  onOpenPriceScanner,
  onOpenMriScanner,
  onOpenXrayHud,
  onOpenWealthIntel,
  onOpenFutureOracle,
  onOpenWhatsApp,
  onOpenTasks,
  onOpenBriefing,
  onOpenPwaInstall,
  onOpenMultiAgent,
  onOpenWebSearch,
  onOpenChatHistory,
  onOpenEvolutionCore,
  onOpenAppDrawer,
  onOpenFileManager,
  onOpenAndroidLauncher,
}) => {
  if (!isOpen) return null;

  const skills = [
    ...(onOpenAppDrawer
      ? [
          {
            title: "All Connected Apps Hub",
            desc: "YouTube, Facebook, WhatsApp, Instagram, VN & all apps",
            icon: LayoutGrid,
            accent: "border-cyan-400/45 hover:border-cyan-300 text-cyan-300",
            onClick: onOpenAppDrawer,
          },
        ]
      : []),
    ...(onOpenFileManager
      ? [
          {
            title: "Device File Manager",
            desc: "Browse folders, preview media & send files to AI",
            icon: FolderOpen,
            accent: "border-amber-400/40 hover:border-amber-300 text-amber-300",
            onClick: onOpenFileManager,
          },
        ]
      : []),
    ...(onOpenAndroidLauncher
      ? [
          {
            title: "Android Intent Bridge",
            desc: "Direct native Android app intents & multi-app workflows",
            icon: Smartphone,
            accent: "border-emerald-400/40 hover:border-emerald-300 text-emerald-300",
            onClick: onOpenAndroidLauncher,
          },
        ]
      : []),
    {
      title: "Future Prediction Engine",
      desc: "Tomorrow, 7-day, 30-day & 1-year scenario predictions",
      icon: Compass,
      accent: "border-fuchsia-400/35 hover:border-fuchsia-400 text-fuchsia-300",
      onClick: onOpenFutureOracle,
    },
    {
      title: "Self-Evolving AI Core",
      desc: "Adaptive tone, learned rules & cognitive upgrades",
      icon: BrainCircuit,
      accent: "border-cyan-400/35 hover:border-cyan-400 text-cyan-300",
      onClick: onOpenEvolutionCore,
    },
    {
      title: "Multi-Agent & Automation",
      desc: "Planner, Researcher & Executor goals automate karein",
      icon: Bot,
      accent: "border-cyan-400/35 hover:border-cyan-400 text-cyan-300",
      onClick: onOpenMultiAgent,
    },
    {
      title: "Live Web Search",
      desc: "Real-time Google Search facts aur voice reply",
      icon: Search,
      accent: "border-emerald-400/35 hover:border-emerald-400 text-emerald-300",
      onClick: onOpenWebSearch,
    },
    {
      title: "Chat History & Console",
      desc: "Purani chats, live typing aur voice replay",
      icon: History,
      accent: "border-sky-400/35 hover:border-sky-400 text-sky-300",
      onClick: onOpenChatHistory,
    },
    {
      title: "Video Edit, Song & Post",
      desc: "Edit video, mix song & post TikTok, YouTube, Instagram",
      icon: Video,
      accent: "border-cyan-400/35 hover:border-cyan-400 text-cyan-300",
      onClick: onOpenVideoPost,
    },
    {
      title: "Live Vision Eye",
      desc: "Jarvis aapko camera se live dekhe",
      icon: Eye,
      accent: "border-emerald-400/35 hover:border-emerald-400 text-emerald-300",
      onClick: onOpenLiveVision,
    },
    {
      title: "WhatsApp Assistant",
      desc: "Direct message & voice reply",
      icon: MessageCircle,
      accent: "border-green-400/35 hover:border-green-400 text-green-300",
      onClick: onOpenWhatsApp,
    },
    {
      title: "Camera Price Scan",
      desc: "Scan karke rate, profit & market value dekhein",
      icon: Camera,
      accent: "border-teal-400/35 hover:border-teal-400 text-teal-300",
      onClick: onOpenPriceScanner,
    },
    {
      title: "Wealth & Market Hub",
      desc: "Person wealth & full market prices",
      icon: Gem,
      accent: "border-amber-400/35 hover:border-amber-400 text-amber-300",
      onClick: onOpenWealthIntel,
    },
    {
      title: "MRI Scanner",
      desc: "Slice & cross-section body scanner",
      icon: Activity,
      accent: "border-violet-400/35 hover:border-violet-400 text-violet-300",
      onClick: onOpenMriScanner,
    },
    {
      title: "X-Ray Wellness HUD",
      desc: "X-Ray film & wellness analysis",
      icon: Activity,
      accent: "border-sky-400/35 hover:border-sky-400 text-sky-300",
      onClick: onOpenXrayHud,
    },
    {
      title: "Kal & Future Oracle",
      desc: "Aane wale kal & future insights",
      icon: Compass,
      accent: "border-fuchsia-400/35 hover:border-fuchsia-400 text-fuchsia-300",
      onClick: onOpenFutureOracle,
    },
    {
      title: "Tasks & Schedule",
      desc: "Apne saved kaam dekhein aur manage karein",
      icon: CheckSquare,
      accent: "border-slate-400/35 hover:border-cyan-400 text-slate-200",
      onClick: onOpenTasks,
    },
    {
      title: "Daily Briefing",
      desc: "Aaj ka weather, news aur summary",
      icon: SunMedium,
      accent: "border-yellow-400/35 hover:border-yellow-400 text-yellow-300",
      onClick: onOpenBriefing,
    },
    {
      title: "Install J.A.R.V.I.S. App",
      desc: "Phone home screen par app install karein",
      icon: Smartphone,
      accent: "border-purple-400/35 hover:border-purple-400 text-purple-300",
      onClick: onOpenPwaInstall,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl rounded-2xl border border-emerald-500/35 bg-[#040d11]/95 text-slate-100 shadow-[0_0_45px_rgba(16,185,129,0.2)] overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-emerald-500/20 flex items-center justify-between bg-gradient-to-r from-emerald-500/12 via-slate-900/70 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 cyber-chamfer-badge bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-wider uppercase text-emerald-100">
                J.A.R.V.I.S. Skills & Tools
              </h2>
              <p className="text-xs text-slate-400">
                Web automation, account tools, scanners & connected apps
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Anti-Repeat Task Reminder Lock Banner */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {isTaskRemindersMuted ? (
                <BellOff className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Bell className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-white">No Repeat Task Reminders</div>
                <div className="text-[11px] text-slate-400">
                  Baar-baar task remind na kare — sirf poochhne par bataye
                </div>
              </div>
            </div>
            <button
              onClick={onToggleTaskRemindersMuted}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer shrink-0 ${
                isTaskRemindersMuted
                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/50"
                  : "bg-slate-800 text-slate-300 border-white/15"
              }`}
            >
              {isTaskRemindersMuted ? "Muted (Clean)" : "Enabled"}
            </button>
          </div>

          {/* Clean Skills Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {skills.map((skill) => {
              const Icon = skill.icon;
              return (
                <button
                  key={skill.title}
                  onClick={() => {
                    onClose();
                    skill.onClick();
                  }}
                  className={`p-3.5 rounded-xl bg-slate-900/75 hover:bg-slate-900 border text-left transition-all cursor-pointer active:scale-[0.98] ${skill.accent}`}
                >
                  <div className="flex items-center gap-2.5 mb-1">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold text-white truncate">{skill.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{skill.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
