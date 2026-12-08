import React, { useState, useEffect, useCallback, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  X,
  TrendingUp,
  UserCheck,
  Search,
  Mic,
  MicOff,
  Camera,
  Maximize2,
  Minimize2,
  ExternalLink,
  Sparkles,
  Calculator,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { WealthMarketResponse } from "../utils/wealthMarketFallback";

interface WealthMarketIntelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnnounceVoice?: (text: string) => void;
  onOpenCameraScanner?: () => void;
  initialQuery?: string;
  initialMode?: "person_wealth" | "market_price" | "auto";
}

export const WealthMarketIntelModal: React.FC<WealthMarketIntelModalProps> = ({
  isOpen,
  onClose,
  onAnnounceVoice,
  onOpenCameraScanner,
  initialQuery = "",
  initialMode = "auto",
}) => {
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [mode, setMode] = useState<"person_wealth" | "market_price">(
    initialMode === "person_wealth" ? "person_wealth" : "market_price"
  );
  const [query, setQuery] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<WealthMarketResponse | null>(null);
  const [autoRemove, setAutoRemove] = useState(true);
  const [removeCountdown, setRemoveCountdown] = useState<number | null>(null);
  const [isListeningMic, setIsListeningMic] = useState(false);

  // Personal Private Net-Worth Calculator (for non-public individuals)
  const [showCalculator, setShowCalculator] = useState(false);
  const [cashAndInvestments, setCashAndInvestments] = useState("");
  const [propertyValue, setPropertyValue] = useState("");
  const [businessAndVehicles, setBusinessAndVehicles] = useState("");
  const [totalLoansDebt, setTotalLoansDebt] = useState("");

  const recRef = useRef<any>(null);

  const runIntelligenceLookup = useCallback(
    async (searchQuery: string, targetMode: "person_wealth" | "market_price" | "auto" = "auto") => {
      const clean = searchQuery.trim();
      if (!clean) return;
      setIsLoading(true);
      try {
        const resp = await fetch("/api/wealth-market-intel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: clean, mode: targetMode }),
        });
        const data: WealthMarketResponse = await resp.json();
        if (resp.ok && data) {
          setResult(data);
          setMode(data.mode);
          if (data.voiceSummary) {
            onAnnounceVoice?.(data.voiceSummary);
          }
        }
      } catch {
        // ignore transient network errors
      } finally {
        setIsLoading(false);
      }
    },
    [onAnnounceVoice]
  );

  useEffect(() => {
    if (!isOpen) {
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore
        }
        setIsListeningMic(false);
      }
      setResult(null);
      setQuery("");
      setRemoveCountdown(null);
      return;
    }

    if (initialQuery.trim()) {
      setQuery(initialQuery);
      runIntelligenceLookup(initialQuery, initialMode);
    } else if (initialMode === "person_wealth" || initialMode === "market_price") {
      setMode(initialMode);
    }
  }, [isOpen, initialQuery, initialMode, runIntelligenceLookup]);

  // Auto-remove viewed Wealth / Market Price value after 20 seconds ("Value dakhne ke baad ose remove bhi kardiya kre")
  useEffect(() => {
    if (!isOpen || !result || !autoRemove) {
      setRemoveCountdown(null);
      return;
    }

    setRemoveCountdown(20);
    const timer = setInterval(() => {
      setRemoveCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          setResult(null);
          setQuery("");
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, result, autoRemove]);

  if (!isOpen) return null;

  const handleVoiceMic = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListeningMic && recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      setIsListeningMic(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.continuous = false;

    rec.onstart = () => setIsListeningMic(true);
    rec.onresult = (event: any) => {
      const spoken = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join(" ")
        .trim();
      setQuery(spoken);
      if (event.results[event.results.length - 1].isFinal) {
        setIsListeningMic(false);
        runIntelligenceLookup(spoken, "auto");
      }
    };
    rec.onerror = () => setIsListeningMic(false);
    rec.onend = () => setIsListeningMic(false);

    recRef.current = rec;
    rec.start();
  };

  const num = (v: string) => Number(v.replace(/[^0-9.]/g, "")) || 0;
  const totalAssets = num(cashAndInvestments) + num(propertyValue) + num(businessAndVehicles);
  const netWorthCalc = totalAssets - num(totalLoansDebt);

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
            : "max-w-5xl max-h-[92vh] rounded-3xl border border-amber-500/30"
        } bg-slate-900 shadow-[0_0_60px_rgba(245,158,11,0.2)] overflow-hidden flex flex-col`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-amber-500/20 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.3)]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  J.A.R.V.I.S. High-Agent Wealth & Market Intelligence
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  HIGH AGENT
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Kisi bhi public person ki complete wealth aur kisi bhi cheez ki poori market price details
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {onOpenCameraScanner && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCameraScanner();
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Scan with Camera</span>
              </button>
            )}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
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

        {/* Mode Switcher */}
        <div className="px-6 pt-3 pb-2 border-b border-white/10 bg-slate-950/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setMode("person_wealth")}
              className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                mode === "person_wealth"
                  ? "border-amber-400 text-amber-300"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Person Complete Wealth</span>
            </button>

            <button
              onClick={() => setMode("market_price")}
              className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                mode === "market_price"
                  ? "border-emerald-400 text-emerald-300"
                  : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Complete Market Price</span>
            </button>
          </div>

          <button
            onClick={() => setShowCalculator((prev) => !prev)}
            className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-slate-200 border border-white/15 flex items-center gap-1.5 cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5 text-amber-300" />
            <span>{showCalculator ? "Hide Net Worth Calculator" : "Private Wealth Calculator"}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-5xl mx-auto w-full">
          {/* Voice + Search Bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runIntelligenceLookup(query, mode);
                }}
                placeholder={
                  mode === "person_wealth"
                    ? "Person ka naam bolein ya likhein (e.g. Mukesh Ambani, Elon Musk, Shah Rukh Khan)..."
                    : "Kisi bhi cheez ka naam bolein ya likhein (e.g. 24K Gold 10g, iPhone 16 Pro Max, Toyota Fortuner)..."
                }
                className="w-full pl-10 pr-12 py-3 text-sm bg-slate-950 border border-white/15 rounded-2xl text-white placeholder-slate-500 focus:outline-hidden focus:border-amber-400"
              />
              <button
                onClick={handleVoiceMic}
                className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl cursor-pointer ${
                  isListeningMic
                    ? "bg-rose-500 text-white animate-pulse"
                    : "bg-amber-500/20 text-amber-300 hover:bg-amber-500/35"
                }`}
                title="Bina type kiye bolkar puchhein"
              >
                {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
            <button
              onClick={() => runIntelligenceLookup(query, mode)}
              disabled={isLoading || !query.trim()}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 disabled:opacity-45 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isLoading ? "Analyzing..." : "Get Full Report"}</span>
            </button>
          </div>

          {/* 1-Tap Quick Queries */}
          <div className="flex flex-wrap gap-2">
            {(mode === "person_wealth"
              ? [
                  "Mukesh Ambani",
                  "Elon Musk",
                  "Gautam Adani",
                  "Shah Rukh Khan",
                  "Virat Kohli",
                  "Cristiano Ronaldo",
                  "Jeff Bezos",
                ]
              : [
                  "24K Gold 10g",
                  "iPhone 16 Pro Max",
                  "Toyota Fortuner",
                  "MacBook Pro M4",
                  "Bitcoin BTC",
                  "Silver 1kg",
                ]
            ).map((preset) => (
              <button
                key={preset}
                onClick={() => {
                  setQuery(preset);
                  runIntelligenceLookup(preset, mode);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-amber-500/20 text-slate-200 hover:text-amber-200 border border-white/10 hover:border-amber-400/40 text-xs font-medium transition-all cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Optional Private Person Net-Worth Calculator */}
          {showCalculator && (
            <div className="p-5 rounded-2xl bg-slate-950 border border-amber-500/35 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4" />
                  <span>Private Person Complete Net Worth Calculator</span>
                </h3>
                <span className="text-xs font-mono font-extrabold text-emerald-300">
                  Net Wealth: ₹{netWorthCalc.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={cashAndInvestments}
                  onChange={(e) => setCashAndInvestments(e.target.value)}
                  placeholder="Cash, Gold & Stocks (₹)"
                  className="px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                />
                <input
                  type="text"
                  value={propertyValue}
                  onChange={(e) => setPropertyValue(e.target.value)}
                  placeholder="Land, Home & Real Estate (₹)"
                  className="px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                />
                <input
                  type="text"
                  value={businessAndVehicles}
                  onChange={(e) => setBusinessAndVehicles(e.target.value)}
                  placeholder="Business, Cars & Assets (₹)"
                  className="px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                />
                <input
                  type="text"
                  value={totalLoansDebt}
                  onChange={(e) => setTotalLoansDebt(e.target.value)}
                  placeholder="Minus Total Loans / Debt (₹)"
                  className="px-3 py-2 text-xs bg-slate-900 border border-rose-500/30 rounded-xl text-rose-200"
                />
              </div>
            </div>
          )}

          {/* High-Agent Intelligence Report Card */}
          {result && (
            <div className="p-6 rounded-3xl bg-slate-950/90 border border-amber-400/35 shadow-[0_0_35px_rgba(245,158,11,0.12)] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-amber-300 uppercase font-bold">
                    <Globe className="w-3.5 h-3.5" />
                    <span>
                      {result.grounded ? "LIVE GOOGLE SEARCH GROUNDED" : "HIGH-AGENT INTELLIGENCE BRIEF"}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-1">{result.title}</h3>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <div className="text-sm font-extrabold text-emerald-300">
                    {result.headlineMetric}
                  </div>
                  {result.secondaryMetric && (
                    <div className="text-xs font-mono text-slate-400">{result.secondaryMetric}</div>
                  )}
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      onClick={() => setAutoRemove((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                        autoRemove
                          ? "bg-amber-500/20 text-amber-200 border-amber-400/40"
                          : "bg-white/10 text-slate-300 border-white/15"
                      }`}
                    >
                      {autoRemove
                        ? `Auto-Remove (${removeCountdown ?? 20}s)`
                        : "Keep Visible"}
                    </button>
                    <button
                      onClick={() => {
                        setResult(null);
                        setQuery("");
                        setRemoveCountdown(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/40 text-[10px] font-bold cursor-pointer"
                    >
                      Remove Value ×
                    </button>
                  </div>
                </div>
              </div>

              <div className="prose prose-invert prose-sm max-w-none prose-headings:text-amber-300 prose-strong:text-white prose-li:text-slate-200 text-slate-200">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.reportMarkdown}</ReactMarkdown>
              </div>

              {result.sources && result.sources.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Verified Live Web Sources:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {result.sources.slice(0, 6).map((src, idx) => (
                      <a
                        key={idx}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-cyan-300 flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[220px]">{src.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Public wealth & market rates live search / verified benchmarks par adharit hain; private individuals ka non-public financial data kabhi fabricate nahi kiya jata.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
