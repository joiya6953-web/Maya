import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Volume2,
  Play,
  Sparkles,
  Sliders,
  Music,
  RotateCcw,
  Maximize2,
  Minimize2,
  Wand2,
  Mic,
  Square,
  Upload,
  Loader2,
  Radio,
} from "lucide-react";
import { MayaVoiceSettings, NeuralVoiceName, VoiceMimicProfile } from "../types";

export interface VoicePreset {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  color: string;
  neuralVoice: NeuralVoiceName;
  pitch: number;
  rate: number;
  preferredKeywords: string[];
}

export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: "normal_human_charon",
    name: "Normal Male (Charon)",
    subtitle: "Calm, everyday natural human male conversational voice with balanced tone & realistic pacing",
    tag: "Default Male Human",
    color: "from-cyan-500 to-sky-600",
    neuralVoice: "Charon",
    pitch: 1.0,
    rate: 1.0,
    preferredKeywords: ["Microsoft Prabhat Online", "Prabhat", "Daniel", "Google UK English Male", "Rishi", "David"],
  },
  {
    id: "friendly_human_puck",
    name: "Conversational Male (Puck)",
    subtitle: "Warm, upbeat, natural everyday human male voice with clear conversational inflection",
    tag: "Warm Male Human",
    color: "from-indigo-500 to-blue-600",
    neuralVoice: "Puck",
    pitch: 1.0,
    rate: 1.0,
    preferredKeywords: ["Microsoft Ryan Online", "Ryan", "Microsoft Guy Online", "Madhur", "Mark", "Alex"],
  },
  {
    id: "deep_human_fenrir",
    name: "Steady Deep Male (Fenrir)",
    subtitle: "Composed, grounded, warm resonant male voice — crisp clarity with zero robotic edge",
    tag: "Deep Male Baritone",
    color: "from-amber-500 to-orange-600",
    neuralVoice: "Fenrir",
    pitch: 0.96,
    rate: 0.98,
    preferredKeywords: ["Microsoft George", "Microsoft Andrew Online", "David", "Mark", "Google UK English Male"],
  },
  {
    id: "natural_soft_kore",
    name: "Natural Soft Woman (Kore)",
    subtitle: "Warm, gentle, authentic human female voice with calm conversational cadence",
    tag: "Natural Female",
    color: "from-pink-500 to-rose-600",
    neuralVoice: "Kore",
    pitch: 1.0,
    rate: 1.0,
    preferredKeywords: ["Microsoft Neerja Online", "Neerja", "Microsoft Swara Online", "Swara", "Jenny", "en-in"],
  },
  {
    id: "bright_human_zephyr",
    name: "Clear Everyday Woman (Zephyr)",
    subtitle: "Bright, fluent, natural human female voice with crisp Hindi & English pronunciation",
    tag: "Clear Female",
    color: "from-teal-500 to-cyan-600",
    neuralVoice: "Zephyr",
    pitch: 1.0,
    rate: 1.0,
    preferredKeywords: ["Microsoft Aria Online", "Aria", "Samantha", "Google हिन्दी", "Lekha", "Female"],
  },
  {
    id: "jarvis_british_calm",
    name: "J.A.R.V.I.S. Calm Operator",
    subtitle: "Polished, composed, natural intelligent human tone inspired by sleek AI co-pilots",
    tag: "J.A.R.V.I.S. Tone",
    color: "from-sky-500 to-cyan-700",
    neuralVoice: "Charon",
    pitch: 0.98,
    rate: 1.0,
    preferredKeywords: ["Google UK English Male", "Daniel", "Microsoft Ryan Online", "Prabhat"],
  },
];

interface VoiceStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  voiceSettings: MayaVoiceSettings;
  onUpdateVoiceSettings: (settings: MayaVoiceSettings) => void;
  availableVoices: SpeechSynthesisVoice[];
  onSpeakSample: (text: string, customSettings?: MayaVoiceSettings) => void;
  userName?: string;
  onPauseMainMic?: () => void;
  onRecordingStateChange?: (recording: boolean) => void;
}

export const VoiceStudioModal: React.FC<VoiceStudioModalProps> = ({
  isOpen,
  onClose,
  voiceSettings,
  onUpdateVoiceSettings,
  availableVoices,
  onSpeakSample,
  userName = "dost",
  onPauseMainMic,
  onRecordingStateChange,
}) => {
  const [activeTab, setActiveTab] = useState<"presets" | "all_voices" | "tuning">("presets");
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("normal_human_charon");
  const [pitch, setPitch] = useState<number>(voiceSettings.pitch || 1.0);
  const [rate, setRate] = useState<number>(voiceSettings.rate || 1.0);
  const [voiceURI, setVoiceURI] = useState<string | undefined>(voiceSettings.voiceURI);
  const [testPlayingId, setTestPlayingId] = useState<string | null>(null);
  const [mimicInput, setMimicInput] = useState<string>(voiceSettings.mimicProfile?.targetName || "");
  const [speakerLabel, setSpeakerLabel] = useState<string>("Meri Aawaz");
  const [isCopyingVoice, setIsCopyingVoice] = useState<boolean>(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState<boolean>(false);
  const [isAnalyzingAudio, setIsAnalyzingAudio] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [micLevel, setMicLevel] = useState<number>(0);
  const [audioCloneError, setAudioCloneError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const autoStopRef = useRef<number | null>(null);
  const skipNextUploadRef = useRef<boolean>(false);

  const cleanupRecordingResources = (cancelUpload = false) => {
    if (cancelUpload) {
      skipNextUploadRef.current = true;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (autoStopRef.current !== null) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore recorder stop edge cases
      }
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsRecordingAudio(false);
    setMicLevel(0);
    onRecordingStateChange?.(false);
  };

  useEffect(() => {
    if (!isOpen) {
      cleanupRecordingResources(true);
      setAudioCloneError(null);
    }
    return () => {
      cleanupRecordingResources(true);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const displayVoices = availableVoices;

  const sendAudioBlobToClone = async (blob: Blob, labelHint: string) => {
    if (blob.size < 800) {
      setAudioCloneError("Recording bahut chhoti thi — kam se kam 2-3 second clear bol kar try karein.");
      return;
    }
    if (blob.size > 12 * 1024 * 1024) {
      setAudioCloneError("Audio file 12MB se badi hai — kripya 5-15 second ki short clip upload karein.");
      return;
    }

    setIsAnalyzingAudio(true);
    setAudioCloneError(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Audio read failed"));
        reader.readAsDataURL(blob);
      });

      const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
      const cleanMime = (blob.type || "audio/webm").split(";")[0].trim() || "audio/webm";

      const resp = await fetch("/api/voice-clone-from-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: cleanMime,
          speakerLabel: labelHint.trim() || "Copied Voice",
          userName,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setAudioCloneError(data?.error || "Voice copy nahi ho paayi — dobara clear aawaz sunaiye.");
        return;
      }

      const targetName = data.targetName || labelHint.trim() || "Copied Voice";
      const mimicProfile: VoiceMimicProfile = {
        targetName,
        ttsVoice: data.ttsVoice || "Charon",
        voiceDesignStyle: data.voiceDesignStyle,
        personaDirective: data.personaDirective,
        detectedTraits: data.detectedTraits,
        pitch: typeof data.pitch === "number" ? data.pitch : 1.0,
        rate: typeof data.rate === "number" ? data.rate : 1.0,
      };

      const updated: MayaVoiceSettings = {
        ...voiceSettings,
        neuralVoice: mimicProfile.ttsVoice,
        voiceEngine: "neural",
        mimicProfile,
        pitch: mimicProfile.pitch,
        rate: mimicProfile.rate,
        autoPlaySpeech: true,
      };

      setPitch(mimicProfile.pitch);
      setRate(mimicProfile.rate);
      setMimicInput(targetName);
      onUpdateVoiceSettings(updated);

      onSpeakSample(
        data.sampleReply ||
          `Sun liya ${userName}! Ab main bilkul ${targetName} ki aawaz aur style copy karke aapse baat kar raha hoon.`,
        updated
      );
    } catch {
      setAudioCloneError("Audio server tak bhejne me network error aaya — dobara try karein.");
    } finally {
      setIsAnalyzingAudio(false);
    }
  };

  const handleStartLiveVoiceListen = async () => {
    if (isRecordingAudio || isAnalyzingAudio) return;
    setAudioCloneError(null);
    skipNextUploadRef.current = false;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      setAudioCloneError("Is browser me live mic recording supported nahi hai — aap Audio File upload kar sakte hain.");
      return;
    }

    try {
      onPauseMainMic?.();
      onRecordingStateChange?.(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = stream;

      const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextCtor();
      audioCtxRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const src = audioCtx.createMediaStreamSource(stream);
      src.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const updateMeter = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < freqData.length; i++) sum += freqData[i];
        const avg = sum / Math.max(1, freqData.length);
        setMicLevel(Math.min(100, Math.round((avg / 110) * 100)));
        rafRef.current = requestAnimationFrame(updateMeter);
      };
      rafRef.current = requestAnimationFrame(updateMeter);

      const preferredTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
      const supportedMime =
        typeof MediaRecorder !== "undefined" && typeof MediaRecorder.isTypeSupported === "function"
          ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || ""
          : "";

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      const labelSnapshot = speakerLabel;
      recorder.onstop = () => {
        const shouldSkip = skipNextUploadRef.current;
        const recordedMime = recorder.mimeType || supportedMime || "audio/webm";
        const recordedBlob = new Blob(chunksRef.current, { type: recordedMime });
        chunksRef.current = [];

        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        if (autoStopRef.current !== null) {
          window.clearTimeout(autoStopRef.current);
          autoStopRef.current = null;
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        if (audioCtxRef.current) {
          audioCtxRef.current.close().catch(() => {});
          audioCtxRef.current = null;
        }

        setIsRecordingAudio(false);
        setMicLevel(0);
        onRecordingStateChange?.(false);

        if (!shouldSkip) {
          void sendAudioBlobToClone(recordedBlob, labelSnapshot);
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecordingAudio(true);
      recorder.start(250);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      autoStopRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      }, 15000);
    } catch {
      cleanupRecordingResources(true);
      setAudioCloneError("Microphone permission allow karein ya niche Upload Audio Clip button se file select karein.");
    }
  };

  const handleStopAndCopyLiveVoice = () => {
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === "inactive") {
      cleanupRecordingResources(true);
      return;
    }
    mediaRecorderRef.current.stop();
  };

  const handleAudioFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|webm|aac|flac)$/i.test(file.name)) {
      setAudioCloneError("Kripya valid audio file (.mp3, .wav, .m4a, .ogg, .webm) select karein.");
      return;
    }
    const labelGuess =
      speakerLabel.trim() || file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 40);
    void sendAudioBlobToClone(file, labelGuess);
  };

  // Apply a normal human preset (clears active mimic override)
  const handleSelectPreset = (preset: VoicePreset) => {
    setSelectedPresetId(preset.id);
    setPitch(preset.pitch);
    setRate(preset.rate);

    const isFemalePreset = preset.neuralVoice === "Kore" || preset.neuralVoice === "Zephyr";
    const femaleVoiceRe =
      /\b(female|woman|girl|neerja|swara|heera|kalpana|lekha|veena|aria|jenny|samantha|victoria|karen|moira|tessa|zira|susan|hazel|sonia|libby|natasha|clara|emily|ava|allison|google\s+us\s+english|google\s+हिन्दी|google\s+hindi)\b/i;

    let matchedVoice: SpeechSynthesisVoice | undefined;
    for (const keyword of preset.preferredKeywords) {
      matchedVoice = availableVoices.find(
        (v) =>
          (isFemalePreset || !femaleVoiceRe.test(v.name)) &&
          (v.name.toLowerCase().includes(keyword.toLowerCase()) ||
            v.lang.toLowerCase().includes(keyword.toLowerCase()))
      );
      if (matchedVoice) break;
    }

    const newURI = matchedVoice ? matchedVoice.voiceURI : undefined;
    setVoiceURI(newURI);

    const updated: MayaVoiceSettings = {
      ...voiceSettings,
      neuralVoice: preset.neuralVoice,
      voiceEngine: "neural",
      mimicProfile: null,
      pitch: preset.pitch,
      rate: preset.rate,
      voiceURI: newURI,
      autoPlaySpeech: true,
    };

    onUpdateVoiceSettings(updated);
    setTestPlayingId(preset.id);
    onSpeakSample(
      `Hello! Ab main J.A.R.V.I.S. ${preset.name} aawaz mein aapse baat kar raha hoon. Boliye aaj kya help karoon?`,
      updated
    );
    setTimeout(() => setTestPlayingId(null), 3000);
  };

  // Apply custom voice copy / mimicry by person/character name
  const handleCopyAnyoneVoice = async (customName?: string) => {
    const target = (customName ?? mimicInput).trim();
    if (!target || isCopyingVoice) return;
    setIsCopyingVoice(true);
    try {
      const resp = await fetch("/api/voice-mimic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, userName }),
      });
      const data = await resp.json();
      const targetName = data.targetName || target;
      const mimicProfile: VoiceMimicProfile = {
        targetName,
        ttsVoice: data.ttsVoice || "Charon",
        voiceDesignStyle:
          data.voiceDesignStyle ||
          `Natural expressive voice impression capturing ${targetName}'s tone, cadence, and rhythm`,
        personaDirective:
          data.personaDirective ||
          `Adopt the natural speaking style and mannerisms of ${targetName}.`,
        pitch: typeof data.pitch === "number" ? data.pitch : 1.0,
        rate: typeof data.rate === "number" ? data.rate : 1.0,
      };
      const updated: MayaVoiceSettings = {
        ...voiceSettings,
        neuralVoice: mimicProfile.ttsVoice,
        voiceEngine: "neural",
        mimicProfile,
        pitch: mimicProfile.pitch,
        rate: mimicProfile.rate,
        autoPlaySpeech: true,
      };
      setPitch(mimicProfile.pitch);
      setRate(mimicProfile.rate);
      onUpdateVoiceSettings(updated);
      onSpeakSample(
        data.sampleReply || `Ab main ${targetName} ki aawaz aur style copy karke aapse baat kar raha hoon!`,
        updated
      );
    } finally {
      setIsCopyingVoice(false);
    }
  };

  const handleClearMimic = () => {
    setMimicInput("");
    setAudioCloneError(null);
    setVoiceURI(undefined);
    const reset: MayaVoiceSettings = {
      ...voiceSettings,
      neuralVoice: "Charon",
      voiceEngine: "neural",
      mimicProfile: null,
      voiceURI: undefined,
      pitch: 1.0,
      rate: 1.0,
      autoPlaySpeech: true,
    };
    setPitch(1.0);
    setRate(1.0);
    onUpdateVoiceSettings(reset);
    onSpeakSample("Main wapas apni normal J.A.R.V.I.S. male human aawaz mein aa gaya hoon.", reset);
  };

  const handleTestCurrentTuning = () => {
    const updated: MayaVoiceSettings = {
      ...voiceSettings,
      pitch,
      rate,
      voiceURI,
      autoPlaySpeech: true,
    };
    onUpdateVoiceSettings(updated);
    setTestPlayingId("custom");
    onSpeakSample(
      "Ye J.A.R.V.I.S. ki updated normal human voice tuning hai. Aawaz bilkul clear aur natural aa rahi hai.",
      updated
    );
    setTimeout(() => setTestPlayingId(null), 3000);
  };

  const handleSelectSystemVoice = (voice: SpeechSynthesisVoice) => {
    setVoiceURI(voice.voiceURI);
    const updated: MayaVoiceSettings = {
      ...voiceSettings,
      voiceEngine: "browser",
      mimicProfile: null,
      pitch,
      rate,
      voiceURI: voice.voiceURI,
      autoPlaySpeech: true,
    };
    onUpdateVoiceSettings(updated);
    setTestPlayingId(voice.voiceURI);
    onSpeakSample(`Hello! Maine ${voice.name} voice select kar li hai.`, updated);
    setTimeout(() => setTestPlayingId(null), 3000);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isFullscreen ? "p-0" : "p-3 sm:p-6"
      } bg-slate-950/85 backdrop-blur-md animate-fade-in select-none`}
    >
      <div
        className={`relative w-full ${
          isFullscreen
            ? "h-full max-w-none max-h-none rounded-none border-none"
            : "max-w-3xl max-h-[92vh] rounded-3xl border border-cyan-500/30"
        } bg-slate-900 shadow-[0_0_60px_rgba(34,211,238,0.2)] overflow-hidden flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-cyan-500/20 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 p-2 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.25)]">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  J.A.R.V.I.S. Voice Listen & Clone Studio
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  NORMAL HUMAN + VOICE CLONE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Apni ya kisi bhi person ki voice J.A.R.V.I.S. ko sunaiye — wo wahi aawaz copy karke baat karega
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Full Screen Open"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                cleanupRecordingResources(true);
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-3 flex gap-2 border-b border-white/10 bg-slate-950/30">
          <button
            onClick={() => setActiveTab("presets")}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "presets"
                ? "border-cyan-400 text-cyan-300"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <span>Human Voice Presets</span>
          </button>

          <button
            onClick={() => setActiveTab("all_voices")}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "all_voices"
                ? "border-cyan-400 text-cyan-300"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <span>All System Voices ({displayVoices.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("tuning")}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "tuning"
                ? "border-cyan-400 text-cyan-300"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <span>Pitch & Speed Tuning</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* LIVE VOICE LISTENING & AUDIO CLONING STUDIO */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/85 border border-cyan-400/40 shadow-[0_0_25px_rgba(34,211,238,0.12)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className={`w-4 h-4 ${isRecordingAudio ? "text-rose-400 animate-pulse" : "text-cyan-300"}`} />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Listen to My / Anyone's Voice & Copy
                </span>
              </div>
              {voiceSettings.mimicProfile && (
                <button
                  type="button"
                  onClick={handleClearMimic}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-200 border border-rose-400/30 hover:bg-rose-500/30 cursor-pointer"
                >
                  Active Copy: {voiceSettings.mimicProfile.targetName} (Reset)
                </button>
              )}
            </div>

            <p className="text-xs text-slate-300">
              Mic se 3–15 second apni ya kisi person ki voice sunaiye (ya audio clip upload karein) — J.A.R.V.I.S. pitch, tone aur bolne ka andaaz analyze karke usi aawaz me baat karega.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <input
                type="text"
                value={speakerLabel}
                onChange={(e) => setSpeakerLabel(e.target.value)}
                disabled={isRecordingAudio || isAnalyzingAudio}
                placeholder="Speaker label (e.g., Meri Aawaz, Friend's Voice...)"
                className="flex-1 px-3.5 py-2.5 text-xs rounded-xl bg-slate-900 border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />

              {!isRecordingAudio ? (
                <button
                  type="button"
                  disabled={isAnalyzingAudio}
                  onClick={() => void handleStartLiveVoiceListen()}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-cyan-500/20"
                >
                  {isAnalyzingAudio ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                  <span>{isAnalyzingAudio ? "Analyzing Voice..." : "Listen to Voice (Mic)"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopAndCopyLiveVoice}
                  className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs flex items-center justify-center gap-1.5 animate-pulse cursor-pointer shadow-lg shadow-rose-500/30"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop & Copy Voice ({recordingSeconds}s)</span>
                </button>
              )}

              <button
                type="button"
                disabled={isRecordingAudio || isAnalyzingAudio}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-50 text-slate-100 border border-white/15 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-cyan-300" />
                <span>Upload Audio Clip</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                onChange={handleAudioFileSelected}
                className="hidden"
              />
            </div>

            {isRecordingAudio && (
              <div className="p-3 rounded-xl bg-slate-900 border border-rose-500/35 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-rose-300 font-semibold">
                    Listening live... Ab bolein ya kisi ki voice sunayein
                  </span>
                  <span className="text-slate-300 tabular-nums">{recordingSeconds}s / 15s</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-linear-to-r from-cyan-400 to-rose-400 transition-all duration-75"
                    style={{ width: `${Math.max(8, micLevel)}%` }}
                  />
                </div>
              </div>
            )}

            {audioCloneError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200">
                {audioCloneError}
              </div>
            )}

            {voiceSettings.mimicProfile?.detectedTraits && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Analyzed Voice Profile ({voiceSettings.mimicProfile.targetName}): </span>
                  <span>{voiceSettings.mimicProfile.detectedTraits}</span>
                </div>
              </div>
            )}
          </div>

          {/* Name-Based Quick Voice Copy Bar */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-400/25 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-cyan-300" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Or Type Any Person / Character Name to Mimic
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={mimicInput}
                onChange={(e) => setMimicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleCopyAnyoneVoice();
                  }
                }}
                placeholder="Naam likhein (e.g. Amitabh Bachchan, Tony Stark, Shah Rukh Khan, Zakir Khan...)"
                className="flex-1 px-3.5 py-2 text-xs rounded-xl bg-slate-900 border border-white/15 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                disabled={isCopyingVoice || !mimicInput.trim()}
                onClick={() => void handleCopyAnyoneVoice()}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-all cursor-pointer"
              >
                {isCopyingVoice ? "Copying..." : "Copy Voice & Talk"}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["J.A.R.V.I.S.", "Amitabh Bachchan", "Shah Rukh Khan", "Batman", "Zakir Khan"].map((quickName) => (
                <button
                  key={quickName}
                  type="button"
                  onClick={() => {
                    setMimicInput(quickName);
                    void handleCopyAnyoneVoice(quickName);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] bg-white/5 hover:bg-cyan-500/15 text-slate-300 border border-white/10 cursor-pointer"
                >
                  {quickName}
                </button>
              ))}
            </div>
          </div>

          {/* TAB 1: Real Human Presets */}
          {activeTab === "presets" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>Sabhi voices 1.00x real normal human cadence par set hain. Tap karke live suniye.</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {VOICE_PRESETS.map((preset) => {
                  const isSelected =
                    !voiceSettings.mimicProfile &&
                    (selectedPresetId === preset.id || voiceSettings.neuralVoice === preset.neuralVoice);
                  const isPlaying = testPlayingId === preset.id;

                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={`relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between group ${
                        isSelected
                          ? "bg-cyan-950/40 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.25)] ring-1 ring-cyan-400"
                          : "bg-white/5 hover:bg-white/10 border-white/10 hover:border-cyan-400/50"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                            {preset.tag}
                          </span>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-cyan-500 text-slate-950 font-bold flex items-center justify-center text-xs">
                              ✓
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                          {preset.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 leading-snug">{preset.subtitle}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                        <div className="text-[11px] font-mono text-slate-400">
                          Pitch: {preset.pitch.toFixed(2)}x • Speed: {preset.rate.toFixed(2)}x
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectPreset(preset);
                          }}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                            isPlaying
                              ? "bg-cyan-500 text-slate-950 animate-pulse"
                              : "bg-white/10 hover:bg-white/20 text-cyan-300"
                          }`}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isPlaying ? "Playing..." : isSelected ? "Active" : "Test Voice"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: All Installed System Voices */}
          {activeTab === "all_voices" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Aapke device ki sabhi male aur female system voices yahan hain (fallback ya offline use ke liye):
              </p>

              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {displayVoices.map((voice) => {
                  const isSelected = voiceURI === voice.voiceURI || voiceSettings.voiceURI === voice.voiceURI;
                  const isPlaying = testPlayingId === voice.voiceURI;

                  return (
                    <div
                      key={voice.voiceURI}
                      onClick={() => handleSelectSystemVoice(voice)}
                      className={`p-3.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        isSelected
                          ? "bg-cyan-950/40 border-cyan-400 text-white shadow-md ring-1 ring-cyan-400"
                          : "bg-white/5 hover:bg-white/10 border-white/10 text-slate-200"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected ? "bg-cyan-500 text-slate-950" : "bg-white/10 text-slate-400"
                          }`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-white truncate">{voice.name}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-slate-300 shrink-0">
                              {voice.lang}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400 truncate block">
                            {voice.localService ? "Local Hardware Engine" : "Natural Online Voice"}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectSystemVoice(voice);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1 shrink-0 ml-3 transition-colors ${
                          isSelected
                            ? "bg-cyan-500 text-slate-950"
                            : "bg-white/10 hover:bg-white/20 text-slate-200"
                        }`}
                      >
                        {isPlaying ? <span className="animate-spin text-xs">⟳</span> : <Play className="w-3 h-3" />}
                        <span>{isPlaying ? "Playing" : isSelected ? "Selected" : "Select"}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Fine Tuning Sliders */}
          {activeTab === "tuning" && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-cyan-400" />
                      Voice Pitch
                    </label>
                    <p className="text-[11px] text-slate-400">
                      1.00x = Natural Normal Human • 0.90x = Deeper • 1.10x = Lighter
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-cyan-300 px-2.5 py-1 rounded-lg bg-cyan-500/20">
                    {pitch.toFixed(2)}x
                  </span>
                </div>

                <input
                  type="range"
                  min="0.80"
                  max="1.25"
                  step="0.02"
                  value={pitch}
                  onChange={(e) => setPitch(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />

                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0.80x (Deep)</span>
                  <span className="text-cyan-400">1.00x (Normal Human)</span>
                  <span>1.25x (Higher)</span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Music className="w-4 h-4 text-sky-400" />
                      Voice Speed / Rate
                    </label>
                    <p className="text-[11px] text-slate-400">
                      1.00x = Natural conversational human pace • 0.90x = Calm • 1.10x = Fast
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-sky-300 px-2.5 py-1 rounded-lg bg-sky-500/20">
                    {rate.toFixed(2)}x
                  </span>
                </div>

                <input
                  type="range"
                  min="0.80"
                  max="1.25"
                  step="0.02"
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />

                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>0.80x (Slow & Calm)</span>
                  <span className="text-sky-400">1.00x (Normal Pace)</span>
                  <span>1.25x (Fast)</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPitch(1.0);
                    setRate(1.0);
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to 1.00x Normal Human</span>
                </button>

                <button
                  type="button"
                  onClick={handleTestCurrentTuning}
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{testPlayingId === "custom" ? "Playing..." : "Test This Voice Live"}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-950/70 border-t border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {voiceSettings.mimicProfile
                ? `Active Voice Copy: ${voiceSettings.mimicProfile.targetName}`
                : `J.A.R.V.I.S. Normal Human Voice (${voiceSettings.neuralVoice || "Charon"})`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTestCurrentTuning}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Test Audio</span>
            </button>
            <button
              onClick={() => {
                cleanupRecordingResources(true);
                onClose();
              }}
              className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-600/30 transition-all cursor-pointer active:scale-95"
            >
              Done / OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
