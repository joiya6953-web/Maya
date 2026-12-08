import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  X,
  Eye,
  Camera,
  RefreshCw,
  Pause,
  Play,
  Maximize2,
  Minimize2,
  Sparkles,
  ShieldCheck,
  Loader2,
} from "lucide-react";

interface LiveVisionObserverModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onAnnounceVoice: (text: string) => void;
  voiceAction?: { id: number; command: string } | null;
}

export const LiveVisionObserverModal: React.FC<LiveVisionObserverModalProps> = ({
  isOpen,
  onClose,
  userName,
  onAnnounceVoice,
  voiceAction,
}) => {
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [isAutoWatch, setIsAutoWatch] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastObservation, setLastObservation] = useState<string>(
    "Main aapko live dekh raha hoon... Jo bhi kar rahe ho, main notice kar raha hoon!"
  );
  const [observationLog, setObservationLog] = useState<Array<{ time: string; text: string }>>([]);
  const [isFullscreen, setIsFullscreen] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const lastSpokenRef = useRef<string>("");

  const stopStream = useCallback(() => {
    if (autoTimerRef.current) {
      window.clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const analyzeLiveFrame = useCallback(
    async (customQuestion?: string) => {
      if (!videoRef.current || !canvasRef.current || !streamRef.current || isAnalyzing) return;
      const video = videoRef.current;
      if (video.videoWidth === 0 || video.videoHeight === 0) return;

      const canvas = canvasRef.current;
      canvas.width = Math.min(640, video.videoWidth);
      canvas.height = Math.round((video.videoHeight / video.videoWidth) * canvas.width);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      const base64 = dataUrl.split(",")[1];
      if (!base64) return;

      setIsAnalyzing(true);
      try {
        const res = await fetch("/api/live-vision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: "image/jpeg",
            userName,
            previousObservation: lastSpokenRef.current,
            question: customQuestion || "Dekho main abhi live kya kar raha hoon aur pyaar se react karo.",
          }),
        });
        if (res.ok) {
          const data = await res.json();
          const obs = (data.observation || "").trim();
          if (obs) {
            setLastObservation(obs);
            const nowStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
            setObservationLog((prev) => [{ time: nowStr, text: obs }, ...prev.slice(0, 5)]);
            if (obs !== lastSpokenRef.current) {
              lastSpokenRef.current = obs;
              onAnnounceVoice(obs);
            }
          }
        }
      } catch {
        // fail gracefully without disrupting camera feed
      } finally {
        setIsAnalyzing(false);
      }
    },
    [isAnalyzing, onAnnounceVoice, userName]
  );

  const startCamera = useCallback(
    async (mode: "user" | "environment") => {
      stopStream();
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraActive(true);
        // Immediate first observation after camera settles
        window.setTimeout(() => {
          analyzeLiveFrame();
        }, 1200);
      } catch {
        setCameraError(
          "Live camera access nahi mila! Browser se Camera Allow karein tabhi main aapko live dekh paungi."
        );
        onAnnounceVoice(
          "Camera permission abhi allow nahi hai. Please camera allow karein tabhi main aapko live dekh sakti hoon!"
        );
      }
    },
    [analyzeLiveFrame, onAnnounceVoice, stopStream]
  );

  useEffect(() => {
    if (isOpen) {
      startCamera(facingMode);
    } else {
      stopStream();
    }
    return () => stopStream();
  }, [isOpen, facingMode]);

  // Continuous live watching interval when auto-watch is enabled
  useEffect(() => {
    if (!isOpen || !cameraActive || !isAutoWatch) return;
    autoTimerRef.current = window.setInterval(() => {
      analyzeLiveFrame();
    }, 8000);
    return () => {
      if (autoTimerRef.current) {
        window.clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    };
  }, [isOpen, cameraActive, isAutoWatch, analyzeLiveFrame]);

  // Handle voice commands relayed from main app
  useEffect(() => {
    if (!isOpen || !voiceAction?.command) return;
    const cmd = voiceAction.command.toLowerCase();
    if (/\b(?:flip|back\s*camera|front\s*camera|camera\s*ghuma|palto)\b/i.test(cmd)) {
      const next = facingMode === "user" ? "environment" : "user";
      setFacingMode(next);
      onAnnounceVoice(next === "environment" ? "Back camera on kar diya hai." : "Front camera on kar diya hai.");
      return;
    }
    if (/\b(?:pause|rok|stop\s*watch)\b/i.test(cmd)) {
      setIsAutoWatch(false);
      onAnnounceVoice("Auto-watch pause kar diya hai.");
      return;
    }
    if (/\b(?:kya\s+kar\s+raha|dekho|what\s+am\s+i\s+doing|abhi\s+dekho|batao)\b/i.test(cmd)) {
      analyzeLiveFrame(voiceAction.command);
    }
  }, [voiceAction, isOpen, facingMode, analyzeLiveFrame, onAnnounceVoice]);

  if (!isOpen) return null;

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
            : "max-w-4xl h-[90vh] rounded-3xl border border-cyan-500/35"
        } bg-slate-900 shadow-[0_0_60px_rgba(6,182,212,0.3)] overflow-hidden flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/85">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">J.A.R.V.I.S. Live Vision Observer</h2>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    cameraActive
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40 animate-pulse"
                      : "bg-slate-800 text-slate-400 border-white/10"
                  }`}
                >
                  {cameraActive ? "● LIVE WATCHING" : "CAMERA OFF"}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                J.A.R.V.I.S. aapko live dekh kar real-time me samajh raha hai ki aap kya kar rahe hain
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                stopStream();
                onClose();
              }}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-4">
          {/* Live Camera Viewport */}
          <div className="relative flex-1 min-h-[280px] rounded-2xl overflow-hidden bg-slate-950 border border-cyan-500/30 flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Live HUD Scanning Frame */}
            {cameraActive && (
              <div className="absolute inset-4 pointer-events-none border border-cyan-400/25 rounded-xl">
                <div className="w-full h-0.5 bg-linear-to-r from-transparent via-cyan-400/80 to-transparent animate-scanline" />
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center gap-3">
                <Camera className="w-10 h-10 text-rose-400" />
                <p className="text-sm text-rose-200 max-w-md">{cameraError}</p>
                <button
                  onClick={() => startCamera(facingMode)}
                  className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Retry Camera Access
                </button>
              </div>
            )}

            {/* Live Maya Reaction Bubble */}
            <div className="absolute bottom-3 left-3 right-3 p-3.5 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-cyan-400/40 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300">
                  {isAnalyzing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{isAnalyzing ? "J.A.R.V.I.S. abhi aapko dekh raha hai..." : "J.A.R.V.I.S. Live Observation:"}</span>
                </div>
                <p className="text-xs sm:text-sm text-white leading-relaxed">{lastObservation}</p>
              </div>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => analyzeLiveFrame("Abhi main kya kar raha hoon, dhyaan se dekho!")}
                disabled={!cameraActive || isAnalyzing}
                className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Abhi Dekho Kya Kar Raha Hoon</span>
              </button>

              <button
                onClick={() => setIsAutoWatch(!isAutoWatch)}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                  isAutoWatch
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                    : "bg-slate-800 text-slate-300 border-white/10"
                }`}
              >
                {isAutoWatch ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isAutoWatch ? "Auto-Watch ON" : "Auto-Watch PAUSED"}</span>
              </button>

              <button
                onClick={() => setFacingMode((prev) => (prev === "user" ? "environment" : "user"))}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{facingMode === "user" ? "Flip to Back" : "Flip to Front"}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Close ya Stop bolte hi camera band ho jata hai</span>
            </div>
          </div>

          {observationLog.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-1.5 max-h-36 overflow-y-auto">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Live Activity Timeline
              </span>
              {observationLog.map((item, i) => (
                <div key={i} className="text-xs text-slate-300 flex gap-2">
                  <span className="text-cyan-400 font-mono shrink-0">[{item.time}]</span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
