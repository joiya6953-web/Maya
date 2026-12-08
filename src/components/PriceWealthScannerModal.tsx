import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Camera,
  ScanLine,
  RefreshCw,
  IndianRupee,
  TrendingUp,
  Sparkles,
  Upload,
  Maximize2,
  Minimize2,
  AlertCircle,
  Layers,
  Trash2,
  ZoomIn,
  ZoomOut,
  Mic,
  MicOff,
  ShieldCheck,
  ArrowRight,
  BadgePercent,
  Users,
} from "lucide-react";

export interface ScannedWealthItem {
  id: string;
  itemName: string;
  category: string;
  conditionGrade?: string;
  conditionScore?: number;
  conditionNotes?: string;
  brandNewPriceInr?: string;
  estimatedPriceInr: string;
  estimatedPriceUsd: string;
  numericValueInr: number;
  wholesaleOrBuyCostInr?: string;
  estimatedProfitInr?: string;
  profitVerdict?: string;
  bestForWho?: string;
  bestForReason?: string;
  wealthTier: string;
  wealthScore: number;
  wealthInsight: string;
  futureOutlook?: string;
  mayaVoiceSummary: string;
  scannedAt: number;
  barcodeText?: string;
}

interface PriceWealthScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  onAnnounceVoice?: (text: string) => void;
  zoomLevel?: number;
  onZoomChange?: (nextZoom: number) => void;
  onPauseMainMic?: () => void;
  onOpenFutureOracle?: (initialTopic?: string) => void;
  onSwitchToBodyScanner?: () => void;
  voiceAction?: { id: number; command: string } | null;
}

export const PriceWealthScannerModal: React.FC<PriceWealthScannerModalProps> = ({
  isOpen,
  onClose,
  userName = "jaan",
  onAnnounceVoice,
  zoomLevel: controlledZoom,
  onZoomChange,
  onPauseMainMic,
  onOpenFutureOracle,
  onSwitchToBodyScanner,
  voiceAction = null,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const camRecognitionRef = useRef<any>(null);

  const [isFullscreen, setIsFullscreen] = useState(true);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [internalZoom, setInternalZoom] = useState<number>(1.0);
  const [hardwareZoomRange, setHardwareZoomRange] = useState<{
    min: number;
    max: number;
    step: number;
  } | null>(null);
  const [appliedHardwareZoom, setAppliedHardwareZoom] = useState<number>(1.0);
  const [isVoiceCamActive, setIsVoiceCamActive] = useState<boolean>(false);
  const [voiceCamStatus, setVoiceCamStatus] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [autoRemoveAfterView, setAutoRemoveAfterView] = useState(true);
  const [removeCountdown, setRemoveCountdown] = useState<number | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<ScannedWealthItem | null>(null);
  const [history, setHistory] = useState<ScannedWealthItem[]>(() => {
    try {
      const saved = localStorage.getItem("maya_wealth_scan_history_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [detectedBarcode, setDetectedBarcode] = useState<string | null>(null);

  const zoom = controlledZoom !== undefined ? controlledZoom : internalZoom;
  const setZoom = useCallback(
    (updater: number | ((prev: number) => number)) => {
      const clamp = (v: number) => Math.round(Math.min(8.0, Math.max(1.0, v)) * 10) / 10;
      if (typeof updater === "function") {
        const next = clamp(updater(zoom));
        setInternalZoom(next);
        onZoomChange?.(next);
      } else {
        const next = clamp(updater);
        setInternalZoom(next);
        onZoomChange?.(next);
      }
    },
    [zoom, onZoomChange]
  );

  useEffect(() => {
    try {
      localStorage.setItem("maya_wealth_scan_history_v1", JSON.stringify(history.slice(0, 50)));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setHardwareZoomRange(null);
    setAppliedHardwareZoom(1.0);
  }, []);

  const applyCameraZoom = useCallback(
    async (targetZoom: number) => {
      const track = streamRef.current?.getVideoTracks()?.[0];
      if (!track || typeof track.getCapabilities !== "function") {
        setAppliedHardwareZoom(1.0);
        return;
      }
      try {
        const caps = track.getCapabilities() as any;
        if (caps?.zoom) {
          const minZ = Number(caps.zoom.min) || 1;
          const maxZ = Number(caps.zoom.max) || 1;
          const clampedHw = Math.min(maxZ, Math.max(minZ, targetZoom));
          await track.applyConstraints({
            advanced: [{ zoom: clampedHw } as any],
          });
          setAppliedHardwareZoom(clampedHw);
          return;
        }
      } catch {
        // fallback cleanly to digital scale zoom
      }
      setAppliedHardwareZoom(1.0);
    },
    []
  );

  const startCamera = useCallback(
    async (mode: "environment" | "user") => {
      stopStream();
      setCameraError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        const track = stream.getVideoTracks()?.[0];
        if (track && typeof track.getCapabilities === "function") {
          const caps = track.getCapabilities() as any;
          if (caps?.zoom) {
            setHardwareZoomRange({
              min: Number(caps.zoom.min) || 1,
              max: Number(caps.zoom.max) || 4,
              step: Number(caps.zoom.step) || 0.1,
            });
          }
        }
      } catch {
        setCameraError(
          "Live camera access available nahi hai — aap niche Upload Photo button se kisi bhi cheez ki photo scan kar sakte hain."
        );
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      if (camRecognitionRef.current) {
        try {
          camRecognitionRef.current.abort();
        } catch {}
        camRecognitionRef.current = null;
      }
      setIsVoiceCamActive(false);
      setVoiceCamStatus(null);
      setAutoScan(false);
      setLatestResult(null);
      setScanError(null);
      setRemoveCountdown(null);
      return;
    }
    startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, startCamera, stopStream]);

  useEffect(() => {
    if (!isOpen || !streamRef.current) return;
    applyCameraZoom(zoom);
  }, [isOpen, zoom, applyCameraZoom]);

  // Auto-remove displayed Price & Wealth overlay after 10 seconds ("Value dakhne ke baad ose remove bhi kardiya kre")
  useEffect(() => {
    if (!isOpen || !latestResult || !autoRemoveAfterView) {
      setRemoveCountdown(null);
      return;
    }

    setRemoveCountdown(10);
    const intervalId = setInterval(() => {
      setRemoveCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(intervalId);
          setLatestResult(null);
          setDetectedBarcode(null);
          setScanError(null);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isOpen, latestResult, autoRemoveAfterView]);

  // Passive Barcode/QR hint detector on live video
  useEffect(() => {
    if (!isOpen) return;
    const BarcodeDetectorCtor = (window as any).BarcodeDetector;
    if (!BarcodeDetectorCtor) return;
    const detector = new BarcodeDetectorCtor({
      formats: ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code", "code_128"],
    });
    const timer = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;
      try {
        const codes = await detector.detect(videoRef.current);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          setDetectedBarcode(codes[0].rawValue);
        }
      } catch {
        // ignore transient detection failures
      }
    }, 900);
    return () => clearInterval(timer);
  }, [isOpen]);

  const analyzeImageBase64 = useCallback(
    async (base64: string, mimeType: string) => {
      setIsScanning(true);
      setScanError(null);
      try {
        const resp = await fetch("/api/scan-price-wealth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType,
            barcodeHint: detectedBarcode || undefined,
            userName,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          const errMsg = data?.error || `Scan error (${resp.status})`;
          setScanError(errMsg);
          onAnnounceVoice?.(
            resp.status === 429
              ? "Abhi live vision requests thodi zyada ho gayi hain — kripya thodi der baad dubara scan karein."
              : "Camera frame clear nahi aa paaya — kripya thodi roshni me dubara scan karein."
          );
          return;
        }

        const item: ScannedWealthItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemName: data.itemName || "Detected Item",
          category: data.category || "General",
          conditionGrade: data.conditionGrade || "Good Used",
          conditionScore:
            typeof data.conditionScore === "number"
              ? Math.min(100, Math.max(1, Math.round(data.conditionScore)))
              : undefined,
          conditionNotes: data.conditionNotes || undefined,
          brandNewPriceInr: data.brandNewPriceInr || undefined,
          estimatedPriceInr: data.estimatedPriceInr || "₹—",
          estimatedPriceUsd: data.estimatedPriceUsd || "$—",
          numericValueInr: Number(data.numericValueInr) || 0,
          wholesaleOrBuyCostInr: data.wholesaleOrBuyCostInr || undefined,
          estimatedProfitInr: data.estimatedProfitInr || undefined,
          profitVerdict: data.profitVerdict || undefined,
          bestForWho: data.bestForWho || undefined,
          bestForReason: data.bestForReason || undefined,
          wealthTier: data.wealthTier || "Standard Asset",
          wealthScore: Math.min(100, Math.max(1, Number(data.wealthScore) || 50)),
          wealthInsight: data.wealthInsight || "",
          futureOutlook: data.futureOutlook || undefined,
          mayaVoiceSummary: data.mayaVoiceSummary || "",
          scannedAt: Date.now(),
          barcodeText: detectedBarcode || undefined,
        };

        setLatestResult(item);
        setHistory((prev) => [item, ...prev].slice(0, 50));

        if (item.mayaVoiceSummary) {
          onAnnounceVoice?.(item.mayaVoiceSummary);
        } else {
          onAnnounceVoice?.(
            `Ye ${item.itemName} hai! Iski estimated price ${item.estimatedPriceInr} hai aur wealth category ${item.wealthTier} hai.`
          );
        }
      } catch (err: any) {
        setScanError(err?.message || "Network error during scan.");
      } finally {
        setIsScanning(false);
      }
    },
    [detectedBarcode, onAnnounceVoice, userName]
  );

  const digitalScaleFactor = Math.max(1, zoom / Math.max(1, appliedHardwareZoom));

  const handleCaptureAndScan = useCallback(() => {
    if (!videoRef.current || isScanning) return;
    const video = videoRef.current;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Crop centered zoomed area so Vision AI analyzes the zoomed close-up object
    if (digitalScaleFactor > 1.05) {
      const cropW = w / digitalScaleFactor;
      const cropH = h / digitalScaleFactor;
      const sx = (w - cropW) / 2;
      const sy = (h - cropH) / 2;
      ctx.drawImage(video, sx, sy, cropW, cropH, 0, 0, w, h);
    } else {
      ctx.drawImage(video, 0, 0, w, h);
    }

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const base64 = dataUrl.split(",")[1];
    if (base64) {
      analyzeImageBase64(base64, "image/jpeg");
    }
  }, [analyzeImageBase64, isScanning, digitalScaleFactor]);

  const lastHandledGlobalVoiceIdRef = useRef<number>(0);
  const priceCaptureRef = useRef(handleCaptureAndScan);
  useEffect(() => {
    priceCaptureRef.current = handleCaptureAndScan;
  }, [handleCaptureAndScan]);

  useEffect(() => {
    if (!isOpen || !voiceAction) return;
    if (voiceAction.id === lastHandledGlobalVoiceIdRef.current) return;
    lastHandledGlobalVoiceIdRef.current = voiceAction.id;

    const cmd = voiceAction.command.toLowerCase().trim();
    if (/\b(?:scan|capture|photo|price|wealth|rate|value|keemat|check)\b/i.test(cmd)) {
      if (!cameraError) {
        onAnnounceVoice?.("Laser scan karke item ki price aur wealth check kar rahi hoon!");
        priceCaptureRef.current();
      } else {
        uploadInputRef.current?.click();
      }
    }
  }, [isOpen, voiceAction, cameraError, onAnnounceVoice]);

  const stopCamVoice = useCallback(() => {
    if (camRecognitionRef.current) {
      try {
        camRecognitionRef.current.abort();
      } catch {}
      camRecognitionRef.current = null;
    }
    setIsVoiceCamActive(false);
  }, []);

  const handleToggleCamVoice = useCallback(() => {
    if (isVoiceCamActive) {
      stopCamVoice();
      setVoiceCamStatus(null);
      return;
    }

    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceCamStatus("Browser voice support available nahi hai — side Zoom slider use karein.");
      return;
    }

    onPauseMainMic?.();
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = false;

    rec.onstart = () => {
      setIsVoiceCamActive(true);
      setVoiceCamStatus("🎙️ Voice Active: Bolein 'zooming badha do', 'zoom 4x', 'zoom kam karo', 'scan karo'");
    };

    rec.onresult = (event: any) => {
      const last = event.results?.[event.results.length - 1];
      if (!last?.isFinal) return;
      const spoken = String(last[0]?.transcript || "").toLowerCase().trim();
      if (!spoken) return;

      const numMatch = spoken.match(/(\d+(?:\.\d+)?)\s*(?:x|times|guna)?/i);

      if (
        /(?:full|max|maximum)\s*zoom/i.test(spoken)
      ) {
        setZoom(8.0);
        setVoiceCamStatus("🔍 Max Zoom: 8.0x");
        onAnnounceVoice?.("Camera full zoom 8x kar diya hai!");
      } else if (/(?:reset|normal|1x)\s*zoom|zoom\s*(?:normal|reset|1x)/i.test(spoken)) {
        setZoom(1.0);
        setVoiceCamStatus("🔍 Zoom Reset: 1.0x");
        onAnnounceVoice?.("Camera zoom normal 1x kar diya hai.");
      } else if (
        /(?:zoom|zooming).*(?:badha|bada|zyada|in|plus|up|double|increase|paas|nazdeek)|(?:badha|bada|aur|thoda aur).*(?:zoom|zooming)|paas karo|nazdeek karo/i.test(
          spoken
        )
      ) {
        const nextVal = numMatch ? Math.min(8, Math.max(1, parseFloat(numMatch[1]))) : Math.min(8, zoom + 1.5);
        setZoom(nextVal);
        setVoiceCamStatus(`🔍 Zoom: ${nextVal.toFixed(1)}x`);
        onAnnounceVoice?.(`Camera zooming badha kar ${nextVal.toFixed(1)}x kar di hai!`);
      } else if (
        /(?:zoom|zooming).*(?:kam|ghata|out|minus|down|decrease|piche|door)|(?:kam|ghata).*(?:zoom|zooming)/i.test(
          spoken
        )
      ) {
        const nextVal = numMatch ? Math.min(8, Math.max(1, parseFloat(numMatch[1]))) : Math.max(1, zoom - 1.5);
        setZoom(nextVal);
        setVoiceCamStatus(`🔍 Zoom: ${nextVal.toFixed(1)}x`);
        onAnnounceVoice?.(`Camera zoom kam karke ${nextVal.toFixed(1)}x kar diya hai.`);
      } else if (numMatch && /zoom|x/i.test(spoken)) {
        const val = Math.min(8, Math.max(1, parseFloat(numMatch[1])));
        setZoom(val);
        setVoiceCamStatus(`🔍 Zoom: ${val.toFixed(1)}x`);
        onAnnounceVoice?.(`Camera zoom ${val.toFixed(1)}x set kar diya hai!`);
      } else if (/scan|photo|capture|price|wealth/i.test(spoken)) {
        setVoiceCamStatus("📸 Scanning item...");
        handleCaptureAndScan();
      } else if (/remove|hatao|saaf|clear/i.test(spoken)) {
        setLatestResult(null);
        setRemoveCountdown(null);
        setVoiceCamStatus("🧹 Value overlay remove kar diya!");
      } else if (/flip|palt|front|back/i.test(spoken)) {
        setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
        onAnnounceVoice?.("Camera flip kar diya hai.");
      } else if (/band|close|exit/i.test(spoken)) {
        stopCamVoice();
        onClose();
      }
    };

    rec.onerror = () => {
      setIsVoiceCamActive(false);
    };
    rec.onend = () => {
      setIsVoiceCamActive(false);
    };

    camRecognitionRef.current = rec;
    rec.start();
  }, [
    isVoiceCamActive,
    stopCamVoice,
    onPauseMainMic,
    setZoom,
    zoom,
    onAnnounceVoice,
    handleCaptureAndScan,
    onClose,
  ]);

  useEffect(() => {
    if (!isOpen || !autoScan || cameraError) return;
    const id = setInterval(() => {
      if (!isScanning) {
        handleCaptureAndScan();
      }
    }, 5000);
    return () => clearInterval(id);
  }, [isOpen, autoScan, cameraError, isScanning, handleCaptureAndScan]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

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

  if (!isOpen) return null;

  const totalPortfolioWealth = history.reduce((sum, item) => sum + (item.numericValueInr || 0), 0);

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
            : "max-w-5xl h-[90vh] rounded-3xl border border-cyan-500/30"
        } bg-black shadow-[0_0_60px_rgba(6,182,212,0.3)] overflow-hidden flex flex-col`}
      >
        {/* Top Holographic Header Over Camera */}
        <div className="relative z-20 px-4 sm:px-6 py-3.5 bg-gradient-to-b from-slate-950/95 via-slate-950/75 to-transparent flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.35)]">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white">
                  J.A.R.V.I.S. Price, Profit & Buyer Camera
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  FRONT HUD
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Kisi bhi cheez par camera rakhein — J.A.R.V.I.S. Price, Profit aur Kis Ke Liye Acha Hai front par batayega
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSwitchToBodyScanner && (
              <button
                onClick={onSwitchToBodyScanner}
                className="px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/45 text-xs font-semibold cursor-pointer"
                title="Switch to Body & X-Ray Wellness HUD"
              >
                🩻 Body & X-Ray HUD
              </button>
            )}

            {/* Cumulative Scanned Wealth Counter */}
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-amber-300" />
              <span>Scanned Wealth: ₹{totalPortfolioWealth.toLocaleString("en-IN")}</span>
            </div>

            <button
              onClick={() =>
                setFacingMode((prev) => (prev === "environment" ? "user" : "environment"))
              }
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs cursor-pointer"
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

        {/* Fullscreen Live Camera Stage with FRONT Floating HUD */}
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
            <div className="p-6 max-w-md text-center space-y-4 z-10">
              <Camera className="w-12 h-12 text-cyan-400 mx-auto opacity-80" />
              <p className="text-xs text-slate-300">{cameraError}</p>
              <button
                onClick={() => uploadInputRef.current?.click()}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer inline-flex items-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Photo for Price & Wealth</span>
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                transform: `scale(${digitalScaleFactor})`,
                transformOrigin: "center center",
                transition: "transform 220ms ease-out",
              }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}

          {/* Target Reticle & Optical Lasers Overlay */}
          {!cameraError && (
            <div className="pointer-events-none relative z-10 w-60 h-60 sm:w-72 sm:h-72 border-2 border-cyan-400/50 rounded-3xl flex items-center justify-center overflow-hidden shadow-[0_0_40px_rgba(34,211,238,0.2)]">
              <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-cyan-300 rounded-tl-xl" />
              <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-cyan-300 rounded-tr-xl" />
              <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-cyan-300 rounded-bl-xl" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-cyan-300 rounded-br-xl" />

              {/* Multi-Angle Optical Lasers Converging to Center Target */}
              <svg className="absolute inset-0 w-full h-full opacity-75" viewBox="0 0 240 240" fill="none">
                <line x1="6" y1="6" x2="120" y2="120" stroke="#34d399" strokeWidth="1.2" strokeDasharray="5 3" />
                <line x1="234" y1="6" x2="120" y2="120" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 3" />
                <line x1="6" y1="234" x2="120" y2="120" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 3" />
                <line x1="234" y1="234" x2="120" y2="120" stroke="#34d399" strokeWidth="1.2" strokeDasharray="5 3" />
                <circle cx="120" cy="120" r="18" stroke="#34d399" strokeWidth="1.3" strokeDasharray="4 2" />
                <circle cx="120" cy="120" r="3" fill="#ffffff" />
              </svg>

              {/* Sweeping Horizontal Laser Beam */}
              <div className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_18px_4px_rgba(52,211,153,0.85)] animate-reticle-scan" />

              {/* Sweeping Vertical Laser Beam */}
              <div className="absolute inset-y-0 w-[2px] bg-gradient-to-b from-transparent via-cyan-300 to-transparent shadow-[0_0_16px_3px_rgba(34,211,238,0.7)] animate-xray-sweep-x" />

              {isScanning && (
                <div className="relative z-10 px-3 py-1 rounded-full bg-cyan-500/85 text-slate-950 text-xs font-bold flex items-center gap-1.5 animate-pulse shadow-[0_0_18px_rgba(34,211,238,0.65)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Laser Scanning Price & Wealth...</span>
                </div>
              )}
            </div>
          )}

          {/* FRONT FLOATING PRICE & WEALTH HUD CARD (Right on top of Camera!) */}
          <div className="absolute top-3 left-3 right-3 sm:left-6 sm:right-auto sm:w-96 z-20 space-y-2 pointer-events-auto">
            {detectedBarcode && (
              <div className="px-3 py-1.5 rounded-xl bg-slate-950/85 border border-cyan-400/40 text-[11px] font-mono text-cyan-200 flex items-center justify-between">
                <span>Barcode/QR: {detectedBarcode}</span>
                <button
                  onClick={() => setDetectedBarcode(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  ×
                </button>
              </div>
            )}

            {scanError && (
              <div className="p-3 rounded-2xl bg-rose-950/90 border border-rose-400/50 text-rose-100 text-xs flex items-start gap-2 backdrop-blur-md">
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{scanError}</span>
              </div>
            )}

            {latestResult && (
              <div className="p-4 rounded-2xl bg-slate-950/90 border border-cyan-400/50 backdrop-blur-xl shadow-[0_0_35px_rgba(6,182,212,0.35)] space-y-2.5 max-h-[68vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 font-bold">
                      {latestResult.category} • EXACT CONDITION VALUATION
                    </span>
                    <h3 className="text-base font-bold text-white leading-tight">
                      {latestResult.itemName}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40 text-[10px] font-bold">
                      {latestResult.wealthTier}
                    </span>
                    <button
                      onClick={() => {
                        setLatestResult(null);
                        setRemoveCountdown(null);
                        setDetectedBarcode(null);
                      }}
                      className="px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-200 border border-rose-400/40 text-[10px] font-bold cursor-pointer"
                      title="Remove value overlay now"
                    >
                      Remove {removeCountdown !== null ? `(${removeCountdown}s)` : ""} ×
                    </button>
                  </div>
                </div>

                {/* Condition Grade Badge & Visual Wear Inspection */}
                {(latestResult.conditionGrade || latestResult.conditionNotes) && (
                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Halat / Condition</span>
                      </span>
                      {latestResult.conditionGrade && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            (latestResult.conditionScore ?? 75) >= 85
                              ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                              : (latestResult.conditionScore ?? 75) >= 65
                              ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/40"
                              : (latestResult.conditionScore ?? 75) >= 45
                              ? "bg-amber-500/20 text-amber-200 border-amber-400/40"
                              : "bg-rose-500/20 text-rose-200 border-rose-400/40"
                          }`}
                        >
                          {latestResult.conditionGrade}
                          {typeof latestResult.conditionScore === "number"
                            ? ` • ${latestResult.conditionScore}%`
                            : ""}
                        </span>
                      )}
                    </div>
                    {latestResult.conditionNotes && (
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {latestResult.conditionNotes}
                      </p>
                    )}
                  </div>
                )}

                {/* Big Exact-Condition Price & Wealth Metrics Front Display */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40">
                    <div className="text-[10px] text-emerald-200 uppercase font-semibold flex items-center gap-1">
                      <IndianRupee className="w-3 h-3" />
                      <span>Exact Price (Is Halat Me)</span>
                    </div>
                    <div className="text-sm font-extrabold text-white mt-0.5">
                      {latestResult.estimatedPriceInr}
                    </div>
                    <div className="text-[10px] text-emerald-300 font-mono">
                      {latestResult.estimatedPriceUsd}
                    </div>
                    {latestResult.brandNewPriceInr && (
                      <div className="text-[10px] text-slate-300 mt-0.5">
                        New Market: {latestResult.brandNewPriceInr}
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40">
                    <div className="text-[10px] text-amber-200 uppercase font-semibold flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      <span>Wealth Score</span>
                    </div>
                    <div className="text-sm font-extrabold text-white mt-0.5">
                      {latestResult.wealthScore} / 100
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                        style={{ width: `${latestResult.wealthScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Profit Margin & Wholesale/Buy Target Card */}
                {(latestResult.estimatedProfitInr || latestResult.profitVerdict || latestResult.wholesaleOrBuyCostInr) && (
                  <div className="p-2.5 rounded-xl bg-teal-500/15 border border-teal-400/40 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-200 flex items-center gap-1">
                        <BadgePercent className="w-3.5 h-3.5 text-teal-300" />
                        <span>Profit & Deal Margin</span>
                      </span>
                      {latestResult.profitVerdict && (
                        <span className="px-2 py-0.5 rounded-md bg-teal-400/20 text-teal-100 border border-teal-300/40 text-[10px] font-bold">
                          {latestResult.profitVerdict}
                        </span>
                      )}
                    </div>
                    {latestResult.estimatedProfitInr && (
                      <div className="text-sm font-extrabold text-white">
                        {latestResult.estimatedProfitInr}
                      </div>
                    )}
                    {latestResult.wholesaleOrBuyCostInr && (
                      <div className="text-[10px] text-teal-200/90 font-mono">
                        Target Buy / Wholesale: {latestResult.wholesaleOrBuyCostInr}
                      </div>
                    )}
                  </div>
                )}

                {/* Kis Ke Liye Acha Hai (Best Buyer / Ideal Use-Case) */}
                {(latestResult.bestForWho || latestResult.bestForReason) && (
                  <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/40 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-sky-300" />
                        <span>Kis Ke Liye Acha Hai</span>
                      </span>
                      {latestResult.bestForWho && (
                        <span className="text-[11px] font-bold text-white text-right">
                          {latestResult.bestForWho}
                        </span>
                      )}
                    </div>
                    {latestResult.bestForReason && (
                      <p className="text-[11px] text-sky-100/90 leading-snug">
                        {latestResult.bestForReason}
                      </p>
                    )}
                  </div>
                )}

                {latestResult.wealthInsight && (
                  <p className="text-[11px] text-slate-200 leading-relaxed bg-white/5 p-2.5 rounded-xl border border-white/10">
                    {latestResult.wealthInsight}
                  </p>
                )}

                {/* Item Future Outlook & Direct Jump to Our Future Oracle */}
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-fuchsia-500/15 via-violet-500/10 to-cyan-500/10 border border-fuchsia-400/40 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-200 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-fuchsia-300" />
                      <span>Future Value & Our Outlook</span>
                    </span>
                    {onOpenFutureOracle && (
                      <button
                        onClick={() =>
                          onOpenFutureOracle(
                            `${latestResult.itemName} (${latestResult.conditionGrade || "is halat me"}, ${latestResult.estimatedPriceInr}) aur mera aane wala future outlook batao`
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-fuchsia-500/25 hover:bg-fuchsia-500/40 text-fuchsia-100 border border-fuchsia-400/50 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <span>Our Future</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-fuchsia-100/95 leading-relaxed">
                    {latestResult.futureOutlook ||
                      "Is cheez ki market value time aur demand ke hisab se badalti rahegi — behtar return ke liye condition maintain rakhein."}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right-side Scanned Items Mini-Stack on Desktop */}
          {history.length > 0 && (
            <div className="hidden lg:flex flex-col gap-2 absolute top-3 right-6 w-72 max-h-[62vh] overflow-y-auto z-20 p-3 rounded-2xl bg-slate-950/80 border border-white/15 backdrop-blur-lg">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Recent Scans ({history.length})</span>
                </span>
                <button
                  onClick={() => {
                    setHistory([]);
                    setLatestResult(null);
                  }}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  title="Clear Scanned Wealth History"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {history.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setLatestResult(item)}
                  className="text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white truncate">{item.itemName}</span>
                    <span className="text-[11px] font-mono text-emerald-300 shrink-0">
                      {item.estimatedPriceInr}
                    </span>
                  </div>
                  <div className="text-[10px] text-amber-300 mt-0.5 truncate">
                    {item.wealthTier}
                    {item.bestForWho ? ` • Best: ${item.bestForWho}` : ""}
                  </div>
                  {item.estimatedProfitInr && (
                    <div className="text-[10px] text-teal-300 mt-0.5 truncate">
                      Profit: {item.estimatedProfitInr}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
          {/* Bottom Live Zoom HUD Strip over Camera */}
          {!cameraError && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-slate-950/85 border border-cyan-400/40 backdrop-blur-xl flex flex-wrap items-center justify-center gap-2.5 shadow-[0_0_25px_rgba(6,182,212,0.3)] max-w-[94%]">
              <button
                onClick={() => setZoom((z) => z - 0.5)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4 text-cyan-300" />
              </button>

              <input
                type="range"
                min={1}
                max={8}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-28 sm:w-40 accent-cyan-400 cursor-pointer"
                aria-label="Camera Zoom Level"
              />

              <button
                onClick={() => setZoom((z) => z + 0.5)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4 text-cyan-300" />
              </button>

              <span className="text-xs font-mono font-extrabold text-cyan-200 px-2 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-400/30">
                {zoom.toFixed(1)}x {hardwareZoomRange ? "OPT+DIG" : "ZOOM"}
              </span>

              <div className="hidden sm:flex items-center gap-1">
                {[1, 2, 3, 5, 8].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setZoom(preset)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      Math.abs(zoom - preset) < 0.25
                        ? "bg-cyan-400 text-slate-950"
                        : "bg-white/10 text-slate-200 hover:bg-white/20"
                    }`}
                  >
                    {preset}x
                  </button>
                ))}
              </div>
            </div>
          )}

          {voiceCamStatus && (
            <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-xl bg-cyan-950/90 border border-cyan-400/50 text-cyan-200 text-[11px] font-semibold backdrop-blur-md">
              {voiceCamStatus}
            </div>
          )}
        </div>

        {/* Bottom Camera Controls Bar */}
        <div className="relative z-20 px-4 sm:px-5 py-3.5 bg-slate-950/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />

            <button
              onClick={() => uploadInputRef.current?.click()}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-cyan-300" />
              <span>Upload Photo</span>
            </button>

            <button
              onClick={handleToggleCamVoice}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-all ${
                isVoiceCamActive
                  ? "bg-rose-500 text-white border-rose-400 animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.45)]"
                  : "bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 border-cyan-400/40"
              }`}
              title="Bolein: 'zooming badha do', 'zoom 4x', 'scan karo'"
            >
              {isVoiceCamActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isVoiceCamActive ? "Voice: ON" : "Voice Zoom"}</span>
            </button>
          </div>

          <button
            onClick={handleCaptureAndScan}
            disabled={isScanning || Boolean(cameraError)}
            className="px-7 py-3 rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-45 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-[0_0_25px_rgba(34,211,238,0.45)] cursor-pointer active:scale-95 transition-all"
          >
            <ScanLine className="w-4 h-4" />
            <span>{isScanning ? "Scanning Price & Wealth..." : "Scan Price & Wealth"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAutoRemoveAfterView((prev) => !prev)}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border transition-all ${
                autoRemoveAfterView
                  ? "bg-amber-500/20 text-amber-200 border-amber-400/50"
                  : "bg-white/5 text-slate-300 border-white/15 hover:bg-white/10"
              }`}
              title="Automatically remove displayed Price & Wealth overlay after 10 seconds"
            >
              <span>{autoRemoveAfterView ? "Auto-Remove: ON" : "Auto-Remove: OFF"}</span>
            </button>

            <button
              onClick={() => setAutoScan((prev) => !prev)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer border transition-all ${
                autoScan
                  ? "bg-emerald-500/25 text-emerald-200 border-emerald-400/50"
                  : "bg-white/5 text-slate-300 border-white/15 hover:bg-white/10"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{autoScan ? "Auto-Scan: ON" : "Auto-Scan: OFF"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
