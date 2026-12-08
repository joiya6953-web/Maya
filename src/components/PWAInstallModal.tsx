import React, { useState } from "react";
import {
  X,
  Download,
  Smartphone,
  Laptop,
  CheckCircle2,
  Share,
  PlusSquare,
  FolderArchive,
  Loader2,
} from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import {
  triggerCompleteAppZipDownload,
  triggerMayaAndroidZipDownload,
} from "../utils/downloadZip";

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnnounceVoice?: (text: string) => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  onAnnounceVoice,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [downloadingTarget, setDownloadingTarget] = useState<"complete" | "android" | null>(
    null
  );
  const [downloadFeedback, setDownloadFeedback] = useState<string>("");

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    const success = await install();
    if (success) {
      onAnnounceVoice?.(
        "J.A.R.V.I.S. app aapke device par install ho gayi hai! Ab aap direct home screen icon se open kar sakte hain."
      );
      onClose();
    }
  };

  const handleCompleteZipDownload = async () => {
    setDownloadingTarget("complete");
    setDownloadFeedback("");
    const ok = await triggerCompleteAppZipDownload();
    setDownloadingTarget(null);
    const msg = ok
      ? "Complete app ZIP (JARVIS-MAYA-Complete-App.zip) download shuru ho gayi hai!"
      : "Download start nahi ho saka, dobara try karein.";
    setDownloadFeedback(msg);
    onAnnounceVoice?.(msg);
  };

  const handleAndroidZipDownload = async () => {
    setDownloadingTarget("android");
    setDownloadFeedback("");
    const ok = await triggerMayaAndroidZipDownload();
    setDownloadingTarget(null);
    const msg = ok
      ? "Android Studio APK project ZIP (MAYA-AI-Android-Project.zip) download shuru ho gayi hai!"
      : "Android ZIP download nahi ho saki, dobara try karein.";
    setDownloadFeedback(msg);
    onAnnounceVoice?.(msg);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in select-none">
      <div className="relative w-full max-w-md bg-slate-900 border border-cyan-500/30 rounded-3xl shadow-[0_0_50px_rgba(6,182,212,0.25)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-cyan-500/20 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 p-2 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Download &amp; Install App
              </h2>
              <p className="text-xs text-slate-400">
                1-Click App Install, Full Bundle ZIP &amp; Android Project
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* App Preview Card */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-cyan-500/30 flex items-center gap-4 shadow-inner">
            <img
              src="/pwa-192x192.png"
              alt="J.A.R.V.I.S. App Icon"
              className="w-14 h-14 rounded-2xl border border-cyan-400/40 shadow-[0_0_15px_rgba(6,182,212,0.35)] shrink-0"
            />
            <div>
              <h3 className="font-bold text-white text-sm">J.A.R.V.I.S. &amp; M.A.Y.A.</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Standalone Mobile &amp; Desktop App · Dual Companion · Offline Ready
              </p>
              <div className="flex items-center gap-1.5 mt-1 text-[11px] text-cyan-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>PWA Installable + Complete Source ZIP</span>
              </div>
            </div>
          </div>

          {/* Already Installed / Native Install State */}
          {isInstalled ? (
            <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">App is Already Installed!</h4>
              <p className="text-xs text-slate-400">
                Aap app ko directly apne home screen app icon se standalone mode mein chala rahe hain.
              </p>
            </div>
          ) : isInstallable ? (
            /* Android / Chrome / Edge 1-Click Install */
            <div className="space-y-3">
              <p className="text-xs text-slate-300 text-center">
                Ek click mein app ko apne phone ya PC par install karein (bina URL bar ke full-screen app ki tarah open hogi).
              </p>
              <button
                onClick={handleInstallClick}
                className="w-full py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4" />
                <span>Install App on Mobile / Desktop</span>
              </button>
            </div>
          ) : isIOS ? (
            /* iOS Safari Instructions */
            <div className="space-y-3 p-4 rounded-2xl bg-slate-950/70 border border-white/10">
              <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <span>iPhone / iPad Installation:</span>
              </h4>
              <ol className="text-xs text-slate-300 space-y-2.5 pl-1">
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px] font-bold">
                    1
                  </span>
                  <span>
                    Safari toolbar mein <strong>Share</strong> button{" "}
                    <Share className="w-3.5 h-3.5 inline mx-1 text-cyan-400" /> tap karein.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px] font-bold">
                    2
                  </span>
                  <span>
                    Scroll karke <strong>Add to Home Screen</strong>{" "}
                    <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-cyan-400" /> select karein.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px] font-bold">
                    3
                  </span>
                  <span>
                    Top right par <strong>Add</strong> tap karein. App icon home screen par aa jayega!
                  </span>
                </li>
              </ol>
            </div>
          ) : (
            /* Desktop / General Browser Prompt */
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Laptop className="w-4 h-4" />
                <span>Install from Browser Menu</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Chrome/Edge ke address bar mein <strong>Install</strong> icon par click karein ya browser menu se{" "}
                <strong>&quot;Add to Home screen&quot; / &quot;Install app&quot;</strong> select karein.
              </p>
            </div>
          )}

          {/* Direct ZIP Downloads */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <button
              type="button"
              disabled={downloadingTarget !== null}
              onClick={handleCompleteZipDownload}
              className="w-full py-3.5 rounded-2xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold text-xs shadow-[0_0_20px_rgba(6,182,212,0.28)] transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {downloadingTarget === "complete" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FolderArchive className="w-4 h-4" />
              )}
              <span>Download Complete App Bundle (.zip)</span>
            </button>

            <button
              type="button"
              disabled={downloadingTarget !== null}
              onClick={handleAndroidZipDownload}
              className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {downloadingTarget === "android" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download Android Studio APK Project (.zip)</span>
            </button>

            {downloadFeedback && (
              <p className="text-[11px] text-center text-emerald-300 font-medium">
                {downloadFeedback}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
