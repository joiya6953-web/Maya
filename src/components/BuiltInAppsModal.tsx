import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Camera,
  Play,
  Pause,
  Volume2,
  VolumeX,
  CloudSun,
  Calculator,
  Timer,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Youtube,
  Search,
  Check,
  Send,
  Radio,
  Maximize2,
  Minimize2,
  Smartphone,
  Music,
  SkipBack,
  SkipForward,
  Heart,
  Loader2,
  FolderOpen,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  HardDrive,
  FolderPlus,
  Trash2,
  Globe,
  Link2,
  Video,
  Eye,
  UserCheck,
  BarChart3,
  Calendar,
  Copy,
  Plus,
} from "lucide-react";
import { AppId, MessageImage } from "../types";
import {
  getBestNativeDeepLink,
  openFacebookAccountAndPageDirect,
  triggerNativeUri,
} from "../utils/nativeAppLauncher";
import { sanitizeNavigationUrl } from "../utils/safeUrl";

interface YouTubeSearchVideo {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

interface SocialFeedItem {
  id: string;
  videoUrl: string;
  embedUrl: string;
  title: string;
  subtitle: string;
}

type MusicTrackId = "romantic" | "lofi" | "acoustic" | "upbeat" | "rain" | "waves";

interface MusicTrackDef {
  id: MusicTrackId;
  title: string;
  subtitle: string;
  category: "song" | "ambient";
  bpm: number;
  chords: number[][];
  melody: (number | null)[];
  bass: (number | null)[];
  leadWave: OscillatorType;
}

const MUSIC_TRACKS: MusicTrackDef[] = [
  {
    id: "romantic",
    title: "Dil Se Romantic",
    subtitle: "Maya's Sweet Melody • Piano & Warm Strings",
    category: "song",
    bpm: 86,
    // Am7 -> Fmaj7 -> Cmaj7 -> G6
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [261.63, 329.63, 392.0, 493.88],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melody: [
      523.25, 659.25, 587.33, 523.25, 440.0, null, 523.25, 587.33,
      659.25, 698.46, 659.25, 587.33, 523.25, null, 440.0, 493.88,
      523.25, 587.33, 659.25, 783.99, 659.25, null, 587.33, 523.25,
      493.88, 523.25, 587.33, 493.88, 440.0, null, 392.0, 440.0,
    ],
    bass: [
      110.0, null, 110.0, null, 110.0, null, 130.81, null,
      87.31, null, 87.31, null, 87.31, null, 110.0, null,
      130.81, null, 130.81, null, 130.81, null, 98.0, null,
      98.0, null, 98.0, null, 98.0, null, 123.47, null,
    ],
    leadWave: "triangle",
  },
  {
    id: "lofi",
    title: "Midnight Lofi Chill",
    subtitle: "Jazzy Rhodes Keys & Soft Chill Beat",
    category: "song",
    bpm: 76,
    // Dm9 -> G13 -> Cmaj9 -> A7
    chords: [
      [146.83, 174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66, 349.23],
      [130.81, 164.81, 196.0, 246.94],
      [220.0, 277.18, 329.63, 392.0],
    ],
    melody: [
      440.0, null, 523.25, 587.33, 523.25, null, 440.0, 349.23,
      392.0, null, 493.88, 587.33, 493.88, null, 392.0, 349.23,
      329.63, null, 392.0, 493.88, 523.25, null, 493.88, 392.0,
      440.0, null, 554.37, 493.88, 440.0, null, 329.63, null,
    ],
    bass: [
      73.42, null, null, 73.42, null, null, 87.31, null,
      98.0, null, null, 98.0, null, null, 110.0, null,
      65.41, null, null, 65.41, null, null, 82.41, null,
      110.0, null, null, 110.0, null, null, 98.0, null,
    ],
    leadWave: "sine",
  },
  {
    id: "acoustic",
    title: "Sukoon Acoustic",
    subtitle: "Soulful Guitar Plucks & Warm Harmony",
    category: "song",
    bpm: 94,
    // Em -> C -> G -> D
    chords: [
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 164.81, 196.0, 261.63],
      [196.0, 246.94, 293.66, 392.0],
      [146.83, 185.0, 220.0, 293.66],
    ],
    melody: [
      329.63, 392.0, 493.88, 392.0, 659.25, 493.88, 392.0, 493.88,
      261.63, 329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 329.63,
      392.0, 493.88, 587.33, 493.88, 783.99, 587.33, 493.88, 587.33,
      293.66, 369.99, 440.0, 587.33, 739.99, 587.33, 440.0, 369.99,
    ],
    bass: [
      82.41, null, 82.41, null, 123.47, null, 82.41, null,
      65.41, null, 65.41, null, 98.0, null, 65.41, null,
      98.0, null, 98.0, null, 146.83, null, 98.0, null,
      73.42, null, 73.42, null, 110.0, null, 73.42, null,
    ],
    leadWave: "triangle",
  },
  {
    id: "upbeat",
    title: "Starlight Groove",
    subtitle: "Feel-Good Pop Synth & Crisp Beat",
    category: "song",
    bpm: 112,
    // Fmaj7 -> G -> Em7 -> Am7
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63, 392.0],
    ],
    melody: [
      523.25, 587.33, 659.25, 523.25, 698.46, 659.25, 587.33, 523.25,
      587.33, 659.25, 783.99, 587.33, 659.25, 587.33, 493.88, 587.33,
      493.88, 523.25, 587.33, 493.88, 659.25, 587.33, 523.25, 493.88,
      440.0, 523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 523.25,
    ],
    bass: [
      87.31, 87.31, null, 87.31, 87.31, null, 110.0, null,
      98.0, 98.0, null, 98.0, 98.0, null, 123.47, null,
      82.41, 82.41, null, 82.41, 82.41, null, 98.0, null,
      110.0, 110.0, null, 110.0, 110.0, null, 130.81, null,
    ],
    leadWave: "triangle",
  },
  {
    id: "rain",
    title: "Gentle Rain",
    subtitle: "Warm Filtered Rain Ambience",
    category: "ambient",
    bpm: 60,
    chords: [],
    melody: [],
    bass: [],
    leadWave: "sine",
  },
  {
    id: "waves",
    title: "Ocean Waves",
    subtitle: "Slow Deep Surf Swell Soundscape",
    category: "ambient",
    bpm: 60,
    chords: [],
    melody: [],
    bass: [],
    leadWave: "sine",
  },
];

interface BuiltInAppsModalProps {
  appId: AppId | null;
  onClose: () => void;
  onSendImageToMaya?: (image: MessageImage) => void;
  onAskMayaAboutWeather?: (weatherSummary: string) => void;
  onAnnounceVoice?: (text: string) => void;
  onOpenLiveVision?: () => void;
  onOpenVideoStudio?: () => void;
  onAddManagedTask?: (text: string, priority?: "low" | "medium" | "high") => void;
  voiceAction?: { id: number; command: string; silent?: boolean } | null;
  activeCompanion?: "jarvis" | "maya";
}

export const BuiltInAppsModal: React.FC<BuiltInAppsModalProps> = ({
  appId,
  onClose,
  onSendImageToMaya,
  onAskMayaAboutWeather,
  onAnnounceVoice,
  onOpenLiveVision,
  onOpenVideoStudio,
  onAddManagedTask,
  voiceAction = null,
  activeCompanion = "jarvis",
}) => {

  // 1. Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (appId === "camera") {
      setCameraError(null);
      navigator.mediaDevices
        ?.getUserMedia({ video: true })
        .then((stream) => {
          setCameraStream(stream);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch((err) => {
          console.warn("Camera access denied or unavailable", err);
          setCameraError("Camera permission was denied or no camera device found.");
        });
    }

    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [appId]);

  const handleCapture = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setCapturedImage(dataUrl);
    }
  };

  const handleSendCapturedImage = () => {
    if (!capturedImage || !onSendImageToMaya) return;
    const base64Data = capturedImage.split(",")[1];
    onSendImageToMaya({
      mimeType: "image/jpeg",
      data: base64Data,
      previewUrl: capturedImage,
    });
    onClose();
  };

  // 2. Music Player state (Multi-Track Web Audio Melodic Synthesizer + Ambient Soundscapes)
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>("romantic");
  const [musicVolume, setMusicVolume] = useState<number>(0.65);
  const [beatStep, setBeatStep] = useState<number>(0);
  const [customSongSearch, setCustomSongSearch] = useState<string>("");
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const oscillatorRefs = useRef<any[]>([]);
  const sequencerIntervalRef = useRef<number | null>(null);
  const stepCounterRef = useRef<number>(0);

  const stopMusic = () => {
    if (sequencerIntervalRef.current !== null) {
      window.clearInterval(sequencerIntervalRef.current);
      sequencerIntervalRef.current = null;
    }
    oscillatorRefs.current.forEach((node) => {
      try {
        node.stop?.();
        node.disconnect?.();
      } catch {}
    });
    oscillatorRefs.current = [];
    masterGainRef.current = null;
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsPlayingMusic(false);
    setBeatStep(0);
  };

  useEffect(() => {
    if (masterGainRef.current && audioContextRef.current) {
      try {
        masterGainRef.current.gain.setTargetAtTime(
          Math.max(0.01, musicVolume * 0.45),
          audioContextRef.current.currentTime,
          0.05
        );
      } catch {}
    }
  }, [musicVolume]);

  const startMusic = async (trackId: MusicTrackId) => {
    stopMusic();
    const trackDef = MUSIC_TRACKS.find((t) => t.id === trackId) || MUSIC_TRACKS[0];
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => {});
      }

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(Math.max(0.01, musicVolume * 0.45), ctx.currentTime);
      masterGain.connect(ctx.destination);
      masterGainRef.current = masterGain;

      if (trackId === "rain") {
        const bufferSize = ctx.sampleRate * 3;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.96300 * b1 + white * 0.2965164;
          b2 = 0.57000 * b2 + white * 1.0526913;
          output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
        }
        const rainSource = ctx.createBufferSource();
        rainSource.buffer = noiseBuffer;
        rainSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1250, ctx.currentTime);

        rainSource.connect(filter);
        filter.connect(masterGain);
        rainSource.start();
        oscillatorRefs.current.push(rainSource);
      } else if (trackId === "waves") {
        const bufferSize = ctx.sampleRate * 4;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 1.8;
        }
        const waveSource = ctx.createBufferSource();
        waveSource.buffer = noiseBuffer;
        waveSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(420, ctx.currentTime);

        const lfo = ctx.createOscillator();
        lfo.frequency.setValueAtTime(0.14, ctx.currentTime);
        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(260, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        waveSource.connect(filter);
        filter.connect(masterGain);
        waveSource.start();
        oscillatorRefs.current.push(waveSource, lfo);
      } else {
        // Multi-track Melodic Sequencer (Lead + Warm Chord Pad + Bass + Soft Groove)
        stepCounterRef.current = 0;
        const stepMs = Math.round((60 / trackDef.bpm / 2) * 1000); // Eighth-note grid

        // Pre-build short noise buffer for soft hi-hat texture
        const hatBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.06), ctx.sampleRate);
        const hatData = hatBuffer.getChannelData(0);
        for (let i = 0; i < hatData.length; i++) {
          hatData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
        }

        const triggerStep = () => {
          if (!audioContextRef.current || !masterGainRef.current) return;
          const activeCtx = audioContextRef.current;
          const activeMaster = masterGainRef.current;
          const now = activeCtx.currentTime;
          const step = stepCounterRef.current % 32;
          stepCounterRef.current += 1;
          setBeatStep(step);

          const stepSec = stepMs / 1000;

          // 1. Warm Pad Chord every 8 steps (1 bar)
          if (step % 8 === 0 && trackDef.chords.length > 0) {
            const chordIdx = Math.floor(step / 8) % trackDef.chords.length;
            const chord = trackDef.chords[chordIdx];
            const chordDuration = stepSec * 8.2;
            chord.forEach((freq) => {
              const padOsc = activeCtx.createOscillator();
              const padGain = activeCtx.createGain();
              const padFilter = activeCtx.createBiquadFilter();
              padOsc.type = "sine";
              padOsc.frequency.setValueAtTime(freq, now);
              padFilter.type = "lowpass";
              padFilter.frequency.setValueAtTime(1100, now);

              padGain.gain.setValueAtTime(0.0001, now);
              padGain.gain.linearRampToValueAtTime(0.085, now + 0.18);
              padGain.gain.exponentialRampToValueAtTime(0.001, now + chordDuration);

              padOsc.connect(padFilter);
              padFilter.connect(padGain);
              padGain.connect(activeMaster);
              padOsc.start(now);
              padOsc.stop(now + chordDuration + 0.05);
            });
          }

          // 2. Expressive Lead Melody Note
          const leadFreq = trackDef.melody[step % trackDef.melody.length];
          if (leadFreq) {
            const leadOsc = activeCtx.createOscillator();
            const overtoneOsc = activeCtx.createOscillator();
            const leadGain = activeCtx.createGain();
            const noteDur = stepSec * 1.65;

            leadOsc.type = trackDef.leadWave;
            leadOsc.frequency.setValueAtTime(leadFreq, now);
            overtoneOsc.type = "sine";
            overtoneOsc.frequency.setValueAtTime(leadFreq * 2, now);

            const overtoneGain = activeCtx.createGain();
            overtoneGain.gain.setValueAtTime(0.18, now);

            leadGain.gain.setValueAtTime(0.0001, now);
            leadGain.gain.linearRampToValueAtTime(0.24, now + 0.03);
            leadGain.gain.exponentialRampToValueAtTime(0.001, now + noteDur);

            leadOsc.connect(leadGain);
            overtoneOsc.connect(overtoneGain);
            overtoneGain.connect(leadGain);
            leadGain.connect(activeMaster);

            leadOsc.start(now);
            overtoneOsc.start(now);
            leadOsc.stop(now + noteDur + 0.04);
            overtoneOsc.stop(now + noteDur + 0.04);
          }

          // 3. Warm Sub/Acoustic Bass
          const bassFreq = trackDef.bass[step % trackDef.bass.length];
          if (bassFreq) {
            const bassOsc = activeCtx.createOscillator();
            const bassGain = activeCtx.createGain();
            const bassDur = stepSec * 1.4;
            bassOsc.type = "sine";
            bassOsc.frequency.setValueAtTime(bassFreq, now);
            bassGain.gain.setValueAtTime(0.0001, now);
            bassGain.gain.linearRampToValueAtTime(0.26, now + 0.02);
            bassGain.gain.exponentialRampToValueAtTime(0.001, now + bassDur);
            bassOsc.connect(bassGain);
            bassGain.connect(activeMaster);
            bassOsc.start(now);
            bassOsc.stop(now + bassDur + 0.03);
          }

          // 4. Soft Kick on beat 0 & 4 of each 8-step bar
          if (step % 4 === 0) {
            const kickOsc = activeCtx.createOscillator();
            const kickGain = activeCtx.createGain();
            kickOsc.type = "sine";
            kickOsc.frequency.setValueAtTime(115, now);
            kickOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
            kickGain.gain.setValueAtTime(trackId === "upbeat" ? 0.32 : 0.2, now);
            kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            kickOsc.connect(kickGain);
            kickGain.connect(activeMaster);
            kickOsc.start(now);
            kickOsc.stop(now + 0.2);
          }

          // 5. Crisp Soft Hi-Hat on off-beats
          if (step % 2 === 1) {
            const hatSrc = activeCtx.createBufferSource();
            hatSrc.buffer = hatBuffer;
            const hatFilter = activeCtx.createBiquadFilter();
            hatFilter.type = "highpass";
            hatFilter.frequency.setValueAtTime(6200, now);
            const hatGain = activeCtx.createGain();
            hatGain.gain.setValueAtTime(trackId === "upbeat" ? 0.12 : 0.06, now);
            hatSrc.connect(hatFilter);
            hatFilter.connect(hatGain);
            hatGain.connect(activeMaster);
            hatSrc.start(now);
          }
        };

        triggerStep();
        sequencerIntervalRef.current = window.setInterval(triggerStep, stepMs);
      }

      setIsPlayingMusic(true);
      setMusicTrack(trackId);
    } catch (e) {
      console.warn("Audio Context init failed", e);
    }
  };

  useEffect(() => {
    return () => {
      stopMusic();
    };
  }, []);

  // 3. Calculator state
  const [calcDisplay, setCalcDisplay] = useState("0");
  const handleCalcClick = (val: string) => {
    if (val === "C") {
      setCalcDisplay("0");
    } else if (val === "=") {
      try {
        // Safe evaluation of basic math
        const sanitized = calcDisplay.replace(/[^0-9+\-*/.]/g, "");
        // eslint-disable-next-line no-eval
        const result = Function(`'use strict'; return (${sanitized})`)();
        setCalcDisplay(String(result));
      } catch {
        setCalcDisplay("Error");
      }
    } else {
      setCalcDisplay((prev) => (prev === "0" ? val : prev + val));
    }
  };

  // 4. Timer state
  const [timerSeconds, setTimerSeconds] = useState(300); // 5 min default
  const [timerActive, setTimerActive] = useState(false);
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerActive) {
      setTimerActive(false);
      // Play ding sound
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioContextClass();
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch {}
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // 5. Weather state
  const [weatherCity, setWeatherCity] = useState("San Francisco");
  const weatherData: Record<
    string,
    { temp: number; condition: string; high: number; low: number; humidity: number; wind: string }
  > = {
    "San Francisco": { temp: 68, condition: "Partly Sunny", high: 72, low: 56, humidity: 62, wind: "11 mph NW" },
    "New York": { temp: 64, condition: "Clear Skies", high: 69, low: 52, humidity: 48, wind: "7 mph E" },
    "London": { temp: 58, condition: "Light Drizzle", high: 61, low: 50, humidity: 82, wind: "14 mph W" },
    "Tokyo": { temp: 72, condition: "Warm & Clear", high: 76, low: 62, humidity: 55, wind: "5 mph S" },
    "Mumbai": { temp: 86, condition: "Tropical Breeze", high: 91, low: 78, humidity: 74, wind: "8 mph W" },
  };
  const currentWeather = weatherData[weatherCity] || weatherData["San Francisco"];

  // 6. YouTube Direct Search & Autoplay Player state
  const [youtubeQuery, setYoutubeQuery] = useState("Hindi romantic lofi hits");
  const [activeYoutubeVideoId, setActiveYoutubeVideoId] = useState<string>("jfKfPfyJRdk");
  const [youtubeResults, setYoutubeResults] = useState<YouTubeSearchVideo[]>([]);
  const [youtubeLoading, setYoutubeLoading] = useState<boolean>(false);
  const [youtubeConnected, setYoutubeConnected] = useState<boolean>(false);
  const [youtubeError, setYoutubeError] = useState<string | null>(null);
  const [youtubeAutoplay, setYoutubeAutoplay] = useState<boolean>(true);
  const [youtubeEmbedNonce, setYoutubeEmbedNonce] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const lastHandledVoiceIdRef = useRef<number>(0);
  const youtubeAutoInitRef = useRef<boolean>(false);

  // 6B. Facebook / TikTok / Instagram Direct Connect & Auto-Play state
  const [socialQuery, setSocialQuery] = useState<string>("trending reels and music");
  const [socialResults, setSocialResults] = useState<SocialFeedItem[]>([]);
  const [activeSocialItem, setActiveSocialItem] = useState<SocialFeedItem | null>(null);
  const [socialCustomUrl, setSocialCustomUrl] = useState<string>("");
  const [socialLoading, setSocialLoading] = useState<boolean>(false);
  const [socialConnected, setSocialConnected] = useState<boolean>(false);
  const [socialAutoplay, setSocialAutoplay] = useState<boolean>(true);
  const [socialEmbedNonce, setSocialEmbedNonce] = useState<number>(1);
  const [socialStatusNote, setSocialStatusNote] = useState<string | null>(null);
  const [socialMediaMode, setSocialMediaMode] = useState<"all" | "song" | "reels" | "movie" | "live">("all");
  const [requestedSocialModes, setRequestedSocialModes] = useState<("song" | "reels" | "movie" | "live")[]>([]);
  const [liveStreamVideos, setLiveStreamVideos] = useState<YouTubeSearchVideo[]>([]);
  const [activeLiveStreamId, setActiveLiveStreamId] = useState<string | null>(null);
  const [liveWatchingSync, setLiveWatchingSync] = useState<boolean>(true);
  const [liveStreamNonce, setLiveStreamNonce] = useState<number>(1);
  const socialAutoInitRef = useRef<string | null>(null);

  // 6C. Facebook Account & Page Viewer, Analyzer & Manager state
  interface FbAccountProfile {
    handleOrUrl: string;
    pageHandleOrUrl?: string;
    accountType: "Creator" | "Business Page" | "Personal";
    niche: string;
    recentNotes: string;
  }
  interface FbAccountAnalysis {
    displayName: string;
    profileUrl: string;
    publicLookupStatus: string;
    quotaNotice?: string | null;
    summary: string;
    contentMixScore: number;
    bestPostingTimes: string[];
    strengths: string[];
    recommendations: string[];
    draftPosts: Array<{ title: string; category: string; caption: string; bestTime: string }>;
  }
  interface FbManagedQueueItem {
    id: string;
    title: string;
    category: string;
    caption: string;
    scheduledFor: string;
    status: "draft" | "scheduled" | "ready";
  }

  const [fbSubTab, setFbSubTab] = useState<"watch" | "account">("watch");
  const [fbZeroClickRedirect, setFbZeroClickRedirect] = useState<boolean>(() => {
    try {
      return localStorage.getItem("maya_fb_zero_click_redirect_v1") === "true";
    } catch {
      return false;
    }
  });
  const [fbLastAutoOpenInfo, setFbLastAutoOpenInfo] = useState<{
    at: number;
    wantAccount: boolean;
    wantPage: boolean;
    accountUrl: string;
    pageUrl: string;
    hadUserActivation: boolean;
    isAndroid: boolean;
  } | null>(() => {
    try {
      const raw = localStorage.getItem("maya_fb_last_open_status_v1");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [fbProfile, setFbProfile] = useState<FbAccountProfile>(() => {
    try {
      const raw = localStorage.getItem("maya_fb_account_profile_v1");
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          handleOrUrl: parsed?.handleOrUrl || "",
          pageHandleOrUrl: parsed?.pageHandleOrUrl || "",
          accountType: parsed?.accountType || "Creator",
          niche: parsed?.niche || "Songs, Reels & Movies",
          recentNotes: parsed?.recentNotes || "",
        };
      }
    } catch {}
    return {
      handleOrUrl: "",
      pageHandleOrUrl: "",
      accountType: "Creator",
      niche: "Songs, Reels & Movies",
      recentNotes: "",
    };
  });
  const [fbAnalysis, setFbAnalysis] = useState<FbAccountAnalysis | null>(() => {
    try {
      const raw = localStorage.getItem("maya_fb_account_analysis_v1");
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  });
  const [fbAnalysisLoading, setFbAnalysisLoading] = useState(false);
  const [fbManagedQueue, setFbManagedQueue] = useState<FbManagedQueueItem[]>(() => {
    try {
      const raw = localStorage.getItem("maya_fb_managed_queue_v1");
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });
  const [fbCopiedId, setFbCopiedId] = useState<string | null>(null);
  const [fbNewDraftTitle, setFbNewDraftTitle] = useState("");
  const [fbNewDraftCaption, setFbNewDraftCaption] = useState("");

  // 7. File Manager state (real File System Access API + folder/file inputs)
  interface LocalFileItem {
    id: string;
    name: string;
    path: string;
    size: number;
    type: string;
    lastModified: number;
    url?: string;
    file: File;
  }
  const [fmFiles, setFmFiles] = useState<LocalFileItem[]>([]);
  const [fmFolderName, setFmFolderName] = useState<string>("No folder opened yet");
  const [fmSearch, setFmSearch] = useState<string>("");
  const [fmSelectedId, setFmSelectedId] = useState<string | null>(null);
  const [fmTextPreview, setFmTextPreview] = useState<string>("");
  const [fmError, setFmError] = useState<string | null>(null);
  const fmFolderInputRef = useRef<HTMLInputElement | null>(null);
  const fmFileInputRef = useRef<HTMLInputElement | null>(null);

  const loadFilesIntoManager = (files: File[], label: string) => {
    setFmFiles((prev) => {
      prev.forEach((p) => {
        if (p.url) URL.revokeObjectURL(p.url);
      });
      return files.slice(0, 250).map((file, idx) => {
        const rel = (file as any).webkitRelativePath || file.name;
        const isPreviewable =
          file.type.startsWith("image/") ||
          file.type.startsWith("video/") ||
          file.type.startsWith("audio/");
        return {
          id: `${file.name}-${file.size}-${idx}-${Date.now()}`,
          name: file.name,
          path: rel,
          size: file.size,
          type: file.type || "application/octet-stream",
          lastModified: file.lastModified,
          url: isPreviewable ? URL.createObjectURL(file) : undefined,
          file,
        };
      });
    });
    setFmFolderName(label);
    setFmSelectedId(null);
    setFmTextPreview("");
    setFmError(null);
  };

  const handleOpenDirectoryPicker = async () => {
    setFmError(null);
    const picker = (window as any).showDirectoryPicker;
    if (typeof picker === "function") {
      try {
        const dirHandle = await picker();
        const collected: File[] = [];
        const walk = async (handle: any, prefix = "") => {
          if (collected.length >= 250) return;
          for await (const entry of handle.values()) {
            if (collected.length >= 250) break;
            if (entry.kind === "file") {
              const f: File = await entry.getFile();
              Object.defineProperty(f, "webkitRelativePath", {
                value: prefix ? `${prefix}/${entry.name}` : entry.name,
                configurable: true,
              });
              collected.push(f);
            } else if (entry.kind === "directory") {
              await walk(entry, prefix ? `${prefix}/${entry.name}` : entry.name);
            }
          }
        };
        await walk(dirHandle, dirHandle.name || "Folder");
        loadFilesIntoManager(collected, dirHandle.name || "Selected Folder");
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }
    fmFolderInputRef.current?.click();
  };

  useEffect(() => {
    const selected = fmFiles.find((f) => f.id === fmSelectedId);
    if (!selected) {
      setFmTextPreview("");
      return;
    }
    const isText =
      selected.type.startsWith("text/") ||
      /\.(?:txt|md|json|csv|js|ts|tsx|py|html|css|log|xml)$/i.test(selected.name);
    if (isText && selected.size < 200_000) {
      selected.file
        .text()
        .then((txt) => setFmTextPreview(txt.slice(0, 4000)))
        .catch(() => setFmTextPreview(""));
    } else {
      setFmTextPreview("");
    }
  }, [fmSelectedId, fmFiles]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const searchAndPlayYoutube = async (queryToRun: string, autoPlayFirst = true) => {
    const cleanQ = queryToRun.trim() || "Hindi romantic lofi hits";
    setYoutubeQuery(cleanQ);
    setYoutubeLoading(true);
    setYoutubeError(null);
    try {
      const resp = await fetch(`/api/youtube/search?q=${encodeURIComponent(cleanQ)}`);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = await resp.json();
      const vids: YouTubeSearchVideo[] = Array.isArray(data?.videos) ? data.videos : [];
      setYoutubeResults(vids);
      setYoutubeConnected(true);
      if (autoPlayFirst && vids.length > 0) {
        setActiveYoutubeVideoId(vids[0].videoId);
        setYoutubeAutoplay(true);
        setYoutubeEmbedNonce((n) => n + 1);
      } else if (vids.length === 0) {
        setYoutubeError("No playable videos found for this search. Try another title.");
      }
    } catch {
      setYoutubeError("Could not reach live YouTube search right now — using ready backup stream.");
      setYoutubeConnected(true);
      if (autoPlayFirst) {
        setYoutubeAutoplay(true);
        setYoutubeEmbedNonce((n) => n + 1);
      }
    } finally {
      setYoutubeLoading(false);
    }
  };

  // Connect & auto-play when YouTube app opens directly (without a separate voice action queued)
  useEffect(() => {
    if (appId === "youtube") {
      if (!youtubeAutoInitRef.current && !voiceAction) {
        youtubeAutoInitRef.current = true;
        searchAndPlayYoutube(youtubeQuery, true);
      }
    } else {
      youtubeAutoInitRef.current = false;
    }
  }, [appId]);

  const parseDirectSocialUrl = (
    platform: "facebook" | "tiktok" | "instagram",
    rawInput: string
  ): SocialFeedItem | null => {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    if (platform === "tiktok") {
      const idMatch =
        trimmed.match(/tiktok\.com\/@([^/]+)\/video\/(\d{10,24})/i) ||
        trimmed.match(/^(\d{15,24})$/);
      if (idMatch) {
        const videoId = idMatch[2] || idMatch[1];
        const author = idMatch[2] ? `@${idMatch[1]}` : "TikTok Video";
        return {
          id: videoId,
          videoUrl: idMatch[2]
            ? `https://www.tiktok.com/${author}/video/${videoId}`
            : `https://www.tiktok.com/embed/v2/${videoId}`,
          embedUrl: `https://www.tiktok.com/player/v1/${videoId}?autoplay=1&loop=1&rel=0`,
          title: `TikTok Auto-Play (${author})`,
          subtitle: `ID: ${videoId}`,
        };
      }
      return null;
    }

    if (platform === "instagram") {
      const igMatch = trimmed.match(/instagram\.com\/(?:[^/]+\/)?(reel|p)\/([a-zA-Z0-9_-]{5,32})/i);
      if (igMatch) {
        const kind = igMatch[1].toLowerCase() === "p" ? "p" : "reel";
        const code = igMatch[2];
        return {
          id: code,
          videoUrl: `https://www.instagram.com/${kind}/${code}/`,
          embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
          title: `Instagram ${kind === "reel" ? "Reel" : "Post"} (${code})`,
          subtitle: "Direct Instagram Embed",
        };
      }
      return null;
    }

    // Facebook video / reel / watch link
    if (/(?:facebook\.com|fb\.watch)/i.test(trimmed)) {
      const cleanHref = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
      return {
        id: cleanHref,
        videoUrl: cleanHref,
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          cleanHref
        )}&show_text=false&autoplay=1`,
        title: "Facebook Video / Reel",
        subtitle: cleanHref,
      };
    }

    return null;
  };

  const resolveSocialTopicFromCommand = (
    rawCommand: string,
    platform: "facebook" | "tiktok" | "instagram"
  ): {
    query: string;
    primaryMode: "all" | "song" | "reels" | "movie" | "live";
    modes: ("song" | "reels" | "movie" | "live")[];
  } => {
    const lower = rawCommand.toLowerCase();
    const modes: ("song" | "reels" | "movie" | "live")[] = [];
    if (/\b(?:songs?|gana|gaana|gaane|music|tracks?)\b/i.test(lower)) modes.push("song");
    if (/\b(?:reels?|shorts?|clips?)\b/i.test(lower)) modes.push("reels");
    if (/\b(?:movies?|films?|cinema|picture)\b/i.test(lower)) modes.push("movie");
    if (/\blive\b/i.test(lower)) modes.push("live");

    const cleaned = rawCommand
      .replace(
        /\b(?:maya|jarvis|direct|directly|connect|with|to|on|in|facebook|fb|tiktok|tik|tok|instagram|insta|watch|watching|and|or|aur|automatically|auto|play|open|start|search|chalao|bajao|sunao|dikhao|kholo|karo|lagao|video|videos|par|pe|me|mein|please|which|what|that|i|said|told|mention(?:ed)?|like|such|as|jaise|jo|maine|bola|kaha|tha|mera|favorite|favourite|wohi|wahi|same)\b/gi,
        " "
      )
      .replace(/\s+/g, " ")
      .trim();

    const wordsAfterStrip = cleaned
      .replace(/\b(?:songs?|gana|gaana|gaane|music|tracks?|reels?|shorts?|clips?|movies?|films?|cinema|live)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    const mentionsPreviouslySaid =
      /\b(?:which\s+i\s+said|what\s+i\s+said|jo\s+maine\s+bola|jo\s+bola|maine\s+kaha|wohi|wahi|same)\b/i.test(
        lower
      );

    let savedTopic = "";
    try {
      savedTopic = (localStorage.getItem("maya_last_social_topic_v1") || "").trim();
    } catch {
      savedTopic = "";
    }

    const primaryMode: "all" | "song" | "reels" | "movie" | "live" =
      modes.includes("song")
        ? "song"
        : modes.includes("reels")
        ? "reels"
        : modes.includes("movie")
        ? "movie"
        : modes.includes("live")
        ? "live"
        : "all";

    if (wordsAfterStrip.length >= 2) {
      const concrete = cleaned;
      try {
        localStorage.setItem("maya_last_social_topic_v1", concrete);
      } catch {}
      return { query: concrete, primaryMode, modes };
    }

    if (mentionsPreviouslySaid && savedTopic && modes.length === 0) {
      return { query: savedTopic, primaryMode: "all", modes };
    }

    if (primaryMode === "song") {
      return {
        query:
          mentionsPreviouslySaid && savedTopic && /\b(?:song|gana|music)\b/i.test(savedTopic)
            ? savedTopic
            : "Latest Hindi & English Hit Songs",
        primaryMode,
        modes,
      };
    }

    if (primaryMode === "reels") {
      return {
        query:
          platform === "tiktok"
            ? "Trending Viral TikTok Dance & Music Shorts"
            : "Trending Viral Reels & Music Shorts",
        primaryMode,
        modes,
      };
    }

    if (primaryMode === "movie") {
      return {
        query:
          mentionsPreviouslySaid && savedTopic && /\b(?:movie|film)\b/i.test(savedTopic)
            ? savedTopic
            : "Popular Full Hindi Action Comedy Movie",
        primaryMode,
        modes,
      };
    }

    if (primaryMode === "live") {
      return {
        query: "Trending Live Music & Viral Videos",
        primaryMode,
        modes,
      };
    }

    return {
      query: savedTopic || "Trending Viral Reels & Hit Songs",
      primaryMode: "all",
      modes,
    };
  };

  const persistFbProfile = (next: FbAccountProfile) => {
    setFbProfile(next);
    try {
      localStorage.setItem("maya_fb_account_profile_v1", JSON.stringify(next));
    } catch {}
  };

  const persistFbQueue = (next: FbManagedQueueItem[]) => {
    setFbManagedQueue(next);
    try {
      localStorage.setItem("maya_fb_managed_queue_v1", JSON.stringify(next));
    } catch {}
  };

  const runFacebookAccountAnalysis = async (overrideProfile?: FbAccountProfile) => {
    const profileToUse = overrideProfile || fbProfile;
    persistFbProfile(profileToUse);
    setFbAnalysisLoading(true);
    try {
      const resp = await fetch("/api/facebook/analyze-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileToUse),
      });
      const data = await resp.json();
      if (data?.analyzed) {
        const result: FbAccountAnalysis = {
          displayName: data.displayName || "My Facebook Account",
          profileUrl: data.profileUrl || "https://www.facebook.com/me",
          publicLookupStatus: data.publicLookupStatus || "Verified",
          quotaNotice: data.quotaNotice || null,
          summary: data.summary || "",
          contentMixScore: typeof data.contentMixScore === "number" ? data.contentMixScore : 80,
          bestPostingTimes: Array.isArray(data.bestPostingTimes) ? data.bestPostingTimes : [],
          strengths: Array.isArray(data.strengths) ? data.strengths : [],
          recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
          draftPosts: Array.isArray(data.draftPosts) ? data.draftPosts : [],
        };
        setFbAnalysis(result);
        try {
          localStorage.setItem("maya_fb_account_analysis_v1", JSON.stringify(result));
        } catch {}
        if (result.draftPosts.length > 0 && fbManagedQueue.length === 0) {
          const seeded: FbManagedQueueItem[] = result.draftPosts.map((d, idx) => ({
            id: `fbq-${Date.now()}-${idx}`,
            title: d.title,
            category: d.category,
            caption: d.caption,
            scheduledFor: d.bestTime,
            status: idx === 0 ? "ready" : "scheduled",
          }));
          persistFbQueue(seeded);
        }
      }
    } catch {
      // ignore temporary network issues
    } finally {
      setFbAnalysisLoading(false);
    }
  };

  const buildFacebookProfileUrl = (handleOrUrl?: string): string => {
    const trimmed = (handleOrUrl || "").trim();
    if (!trimmed) return "https://www.facebook.com/me";
    if (/^https?:\/\//i.test(trimmed)) return sanitizeNavigationUrl(trimmed, false);
    const clean = trimmed.replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
    return clean ? `https://www.facebook.com/${clean}` : "https://www.facebook.com/me";
  };

  const buildFacebookPageUrl = (pageHandleOrUrl?: string): string => {
    const trimmed = (pageHandleOrUrl || "").trim();
    if (!trimmed) return "https://www.facebook.com/pages/?category=your_pages";
    if (/^https?:\/\//i.test(trimmed)) return sanitizeNavigationUrl(trimmed, false);
    const clean = trimmed.replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
    return clean
      ? `https://www.facebook.com/${clean}`
      : "https://www.facebook.com/pages/?category=your_pages";
  };

  const loadLiveWatchFallbackStream = async (
    platform: "facebook" | "tiktok" | "instagram",
    topic: string
  ) => {
    const cleanTopic = topic.trim();
    const isGeneric =
      !cleanTopic ||
      /^(?:trending reels and music|facebook watch live|trending)$/i.test(cleanTopic);

    const searchQuery = isGeneric
      ? platform === "tiktok"
        ? "Trending Viral Dance & Music Shorts"
        : platform === "instagram"
        ? "Trending Viral Instagram Reels Music"
        : "Latest Hindi Hit Songs & Viral Reels"
      : cleanTopic;

    try {
      const ytResp = await fetch(`/api/youtube/search?q=${encodeURIComponent(searchQuery)}`);
      if (!ytResp.ok) throw new Error(`HTTP ${ytResp.status}`);
      const ytData = await ytResp.json();
      const vids: YouTubeSearchVideo[] = Array.isArray(ytData?.videos) ? ytData.videos : [];
      if (vids.length > 0) {
        setLiveStreamVideos(vids);
        setActiveLiveStreamId(vids[0].videoId);
        setLiveStreamNonce((n) => n + 1);
        return;
      }
    } catch {
      // Fallback playable stream if search request is temporarily unreachable
    }
    const backup: YouTubeSearchVideo = {
      videoId: "jfKfPfyJRdk",
      title: `${platform.charAt(0).toUpperCase() + platform.slice(1)} Live Watch Auto-Stream`,
      channel: "Live Stream",
      duration: "LIVE",
      thumbnail: "https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg",
    };
    setLiveStreamVideos([backup]);
    setActiveLiveStreamId(backup.videoId);
    setLiveStreamNonce((n) => n + 1);
  };

  const searchAndAutoPlaySocial = async (
    platform: "facebook" | "tiktok" | "instagram",
    queryToRun: string,
    autoPlayFirst = true
  ) => {
    const cleanQ = queryToRun.trim() || "trending reels and music";
    setSocialQuery(cleanQ);
    setSocialLoading(true);
    setSocialStatusNote(null);

    const directParsed = parseDirectSocialUrl(platform, cleanQ);
    if (directParsed) {
      setSocialConnected(true);
      setSocialResults([directParsed]);
      setActiveSocialItem(directParsed);
      setActiveLiveStreamId(null);
      setSocialAutoplay(true);
      setSocialEmbedNonce((n) => n + 1);
      setSocialLoading(false);
      return;
    }

    const endpoint =
      platform === "facebook"
        ? `/api/facebook/watch?q=${encodeURIComponent(cleanQ)}`
        : platform === "tiktok"
        ? `/api/tiktok/feed?q=${encodeURIComponent(cleanQ)}`
        : `/api/instagram/reels?q=${encodeURIComponent(cleanQ)}`;

    try {
      const resp = await fetch(endpoint);
      const data = await resp.json();
      const rawVideos: any[] = Array.isArray(data?.videos) ? data.videos : [];
      const mapped: SocialFeedItem[] = rawVideos.map((v, idx) => ({
        id: String(v.videoId || v.shortcode || v.videoUrl || `vid-${idx}`),
        videoUrl: String(v.videoUrl || ""),
        embedUrl: String(v.embedUrl || ""),
        title: String(v.title || `${platform} Video #${idx + 1}`),
        subtitle: String(v.author || v.source || v.kind || platform),
      }));
      setSocialConnected(true);
      setSocialResults(mapped);
      if (autoPlayFirst && mapped.length > 0) {
        setActiveSocialItem(mapped[0]);
        setActiveLiveStreamId(null);
        setSocialAutoplay(true);
        setSocialEmbedNonce((n) => n + 1);
      } else {
        setActiveSocialItem(null);
        setSocialAutoplay(true);
        await loadLiveWatchFallbackStream(platform, cleanQ);
        setSocialStatusNote(
          typeof data?.notice === "string" && data.notice.trim()
            ? data.notice.trim()
            : `${platform.charAt(0).toUpperCase() + platform.slice(1)} Live Watch connected — Live Watch Auto-Stream chal raha hai, aur aap koi bhi direct ${platform} link paste karke yahan play kar sakte hain.`
        );
      }
    } catch {
      setSocialConnected(true);
      setActiveSocialItem(null);
      setSocialAutoplay(true);
      await loadLiveWatchFallbackStream(platform, cleanQ);
      setSocialStatusNote(
        `${platform.charAt(0).toUpperCase() + platform.slice(1)} Live Watch active — Live Auto-Stream chal raha hai; upar public link paste karke direct reel bhi play karein.`
      );
    } finally {
      setSocialLoading(false);
    }
  };

  // Connect & auto-play when Facebook / TikTok / Instagram opens
  useEffect(() => {
    if (appId === "facebook" || appId === "tiktok" || appId === "instagram") {
      if (socialAutoInitRef.current !== appId) {
        setSocialResults([]);
        setActiveSocialItem(null);
        setLiveStreamVideos([]);
        setActiveLiveStreamId(null);
        setSocialCustomUrl("");
        setSocialStatusNote(null);
        setSocialMediaMode("all");
        setRequestedSocialModes([]);
        setLiveWatchingSync(true);
        const rawCmd = voiceAction?.command || "";
        const wantsLive = /\blive\b/i.test(rawCmd);
        const wantsMediaOnMount =
          /\b(?:songs?|gana|gaana|gaane|music|reels?|shorts?|clips?|movies?|films?|live|watch|watching|play|bajao|sunao|chalao|lagao)\b/i.test(
            rawCmd
          );
        const wantsAccount =
          /\b(?:account|profile|pages?|id|login|analy[sz]e[ds]?|audit|manage[ds]?|insights|dashboard)\b/i.test(
            rawCmd
          ) ||
          (/\b(?:my|mera|meri)\s+(?:facebook|fb)\b/i.test(rawCmd) && !wantsMediaOnMount) ||
          (/\b(?:without\s*click|bina\s*click|no\s*click)\b/i.test(rawCmd) && !wantsMediaOnMount);
        const wantsOnlyReels =
          /\breels?\b/i.test(rawCmd) && !/\b(?:song|gana|music|movie|film)\b/i.test(rawCmd);
        setFbSubTab(wantsAccount ? "account" : "watch");
        const resolvedFbUrl = buildFacebookProfileUrl(fbProfile.handleOrUrl);
        if (!voiceAction) {
          const nativeTarget =
            appId === "facebook"
              ? wantsAccount
                ? getBestNativeDeepLink("facebookprofile", "fb://profile", resolvedFbUrl)
                : wantsLive
                ? getBestNativeDeepLink("facebooklive", "fb://watch/live", "https://www.facebook.com/watch/live/")
                : wantsOnlyReels
                ? getBestNativeDeepLink("facebookreels", "fb://reels", "https://www.facebook.com/reels/")
                : getBestNativeDeepLink("facebookwatch", "fb://watch", "https://www.facebook.com/watch/")
              : appId === "tiktok"
              ? getBestNativeDeepLink("tiktok", "snssdk1233://", "https://www.tiktok.com/foryou")
              : getBestNativeDeepLink("instagramreels", "instagram://reels", "https://www.instagram.com/reels/");
          triggerNativeUri(nativeTarget);
          socialAutoInitRef.current = appId;
          void searchAndAutoPlaySocial(appId, "trending reels and music", true);
        } else if (!wantsAccount) {
          const nativeTarget =
            appId === "facebook"
              ? wantsLive
                ? getBestNativeDeepLink("facebooklive", "fb://watch/live", "https://www.facebook.com/watch/live/")
                : wantsOnlyReels
                ? getBestNativeDeepLink("facebookreels", "fb://reels", "https://www.facebook.com/reels/")
                : getBestNativeDeepLink("facebookwatch", "fb://watch", "https://www.facebook.com/watch/")
              : appId === "tiktok"
              ? getBestNativeDeepLink("tiktok", "snssdk1233://", "https://www.tiktok.com/foryou")
              : getBestNativeDeepLink("instagramreels", "instagram://reels", "https://www.instagram.com/reels/");
          triggerNativeUri(nativeTarget);
        }
      }
    } else {
      socialAutoInitRef.current = null;
    }
  }, [appId]);

  // Listen to YouTube IFrame API errors (e.g. embed disabled on official music video) and auto-skip
  useEffect(() => {
    const isSocialModal = appId === "facebook" || appId === "tiktok" || appId === "instagram";
    if (appId !== "youtube" && !isSocialModal) return;
    const onMessage = (event: MessageEvent) => {
      if (typeof event.data !== "string" || !event.data.startsWith("{")) return;
      try {
        const parsed = JSON.parse(event.data);
        if (parsed?.event === "onError") {
          if (appId === "youtube" && youtubeResults.length > 1) {
            const curIdx = youtubeResults.findIndex((v) => v.videoId === activeYoutubeVideoId);
            if (curIdx !== -1 && curIdx + 1 < youtubeResults.length) {
              const fallbackVid = youtubeResults[curIdx + 1];
              setActiveYoutubeVideoId(fallbackVid.videoId);
              setYoutubeEmbedNonce((n) => n + 1);
            }
          } else if (isSocialModal && liveStreamVideos.length > 1 && activeLiveStreamId) {
            const curIdx = liveStreamVideos.findIndex((v) => v.videoId === activeLiveStreamId);
            if (curIdx !== -1 && curIdx + 1 < liveStreamVideos.length) {
              const nextLive = liveStreamVideos[curIdx + 1];
              setActiveLiveStreamId(nextLive.videoId);
              setLiveStreamNonce((n) => n + 1);
            }
          }
        }
      } catch {
        // ignore non-YouTube postMessage payloads
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [appId, activeYoutubeVideoId, youtubeResults, activeLiveStreamId, liveStreamVideos]);

  // Stop active built-in media immediately when appId closes
  useEffect(() => {
    if (!appId) {
      stopMusic();
      setTimerActive(false);
    }
  }, [appId]);

  // Execute Maya voice commands directly inside any built-in mini-app
  useEffect(() => {
    if (!appId || !voiceAction) return;
    if (voiceAction.id === lastHandledVoiceIdRef.current) return;
    lastHandledVoiceIdRef.current = voiceAction.id;

    const cmd = voiceAction.command.toLowerCase().trim();

    if (
      /\b(?:stop\s*all|stop|ruko|mana|band|pause|mute|chup|mat\s+bajao|mat\s+chalao|bas)\b/i.test(
        cmd
      )
    ) {
      stopMusic();
      setTimerActive(false);
      if (cmd !== "stop all") {
        onAnnounceVoice?.(
          appId === "music"
            ? "Ji, music abhi rok diya hai."
            : appId === "timer"
            ? "Ji, timer abhi rok diya hai."
            : "Ji, abhi rok diya hai."
        );
      }
      return;
    }

    if (appId === "music") {
      if (/\bnext\b|\bagla\b|\bchange\b/i.test(cmd)) {
        const idx = MUSIC_TRACKS.findIndex((t) => t.id === musicTrack);
        const nextTrack = MUSIC_TRACKS[(idx + 1) % MUSIC_TRACKS.length];
        startMusic(nextTrack.id);
        if (!voiceAction.silent) {
          onAnnounceVoice?.(`Next song "${nextTrack.title}" play ho raha hai.`);
        }
        return;
      }
      if (/\bprev(?:ious)?\b|\bpichla\b/i.test(cmd)) {
        const idx = MUSIC_TRACKS.findIndex((t) => t.id === musicTrack);
        const prevTrack = MUSIC_TRACKS[(idx - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length];
        startMusic(prevTrack.id);
        if (!voiceAction.silent) {
          onAnnounceVoice?.(`Previous track "${prevTrack.title}" play ho raha hai.`);
        }
        return;
      }
      if (/\brain\b|\bbarish\b/i.test(cmd)) {
        startMusic("rain");
        if (!voiceAction.silent) onAnnounceVoice?.("Gentle Rain sound play ho raha hai.");
        return;
      }
      if (/\b(?:waves|ocean|samundar)\b/i.test(cmd)) {
        startMusic("waves");
        if (!voiceAction.silent) onAnnounceVoice?.("Ocean Waves sound play ho raha hai.");
        return;
      }
      if (/\b(?:lofi|lo-fi|chill|focus|night)\b/i.test(cmd)) {
        startMusic("lofi");
        if (!voiceAction.silent) onAnnounceVoice?.("Midnight Lofi Chill song play ho raha hai.");
        return;
      }
      if (/\b(?:acoustic|guitar|sukoon|sad|gham)\b/i.test(cmd)) {
        startMusic("acoustic");
        if (!voiceAction.silent) onAnnounceVoice?.("Sukoon Acoustic song play ho raha hai.");
        return;
      }
      if (/\b(?:upbeat|party|dance|happy|khushi|fast|groove)\b/i.test(cmd)) {
        startMusic("upbeat");
        if (!voiceAction.silent) onAnnounceVoice?.("Starlight Groove song play ho raha hai.");
        return;
      }
      if (/\b(?:play|start|chalu|bajao|sunao|chalao|song|songs|music|gana|gaana|romantic|dil|maya)\b/i.test(cmd)) {
        const defaultTrack: MusicTrackId = activeCompanion === "maya" ? "romantic" : "lofi";
        startMusic(defaultTrack);
        if (!voiceAction.silent) {
          onAnnounceVoice?.(
            activeCompanion === "maya"
              ? "Dil Se Romantic song play kar rahi hoon!"
              : "Midnight Lofi Chill play kar raha hoon."
          );
        }
        return;
      }
    }

    if (appId === "timer") {
      if (/\breset\b/i.test(cmd)) {
        setTimerActive(false);
        setTimerSeconds(300);
        onAnnounceVoice?.("Timer 5 minute par reset kar diya hai.");
        return;
      }
      if (/\b(?:start|chalu|resume)\b/i.test(cmd)) {
        setTimerActive(true);
        onAnnounceVoice?.("Timer start kar diya hai.");
        return;
      }
    }

    if (appId === "camera") {
      if (/\b(?:capture|photo|click|scan|snapshot|khicho)\b/i.test(cmd)) {
        handleCapture();
        onAnnounceVoice?.("Photo capture kar li hai!");
        return;
      }
    }

    if (appId === "youtube") {
      youtubeAutoInitRef.current = true;
      if (/\b(?:next|agla|skip|change)\b/i.test(cmd) && youtubeResults.length > 0) {
        const curIdx = youtubeResults.findIndex((v) => v.videoId === activeYoutubeVideoId);
        const nextVid = youtubeResults[(curIdx + 1) % youtubeResults.length];
        setActiveYoutubeVideoId(nextVid.videoId);
        setYoutubeAutoplay(true);
        setYoutubeEmbedNonce((n) => n + 1);
        if (!voiceAction.silent) {
          onAnnounceVoice?.(`Next YouTube video "${nextVid.title}" play ho raha hai.`);
        }
        return;
      }
      if (/\b(?:prev|previous|pichla)\b/i.test(cmd) && youtubeResults.length > 0) {
        const curIdx = youtubeResults.findIndex((v) => v.videoId === activeYoutubeVideoId);
        const prevVid = youtubeResults[(curIdx - 1 + youtubeResults.length) % youtubeResults.length];
        setActiveYoutubeVideoId(prevVid.videoId);
        setYoutubeAutoplay(true);
        setYoutubeEmbedNonce((n) => n + 1);
        if (!voiceAction.silent) {
          onAnnounceVoice?.(`Previous YouTube video "${prevVid.title}" play ho raha hai.`);
        }
        return;
      }

      const cleaned = voiceAction.command
        .replace(
          /\b(?:maya|jarvis|direct|connect|with|to|on|in|youtube|yt|and|automatically|auto|play|open|start|search|chalao|bajao|sunao|dikhao|kholo|karo|video|videos|par|pe|me|mein|please)\b/gi,
          " "
        )
        .replace(/\s+/g, " ")
        .trim();

      const targetQuery = cleaned.length > 1 ? cleaned : "Hindi romantic lofi hits";
      searchAndPlayYoutube(targetQuery, true);
      if (!voiceAction.silent) {
        onAnnounceVoice?.(
          cleaned.length > 1
            ? `YouTube par "${cleaned}" connect karke auto-play kar rahi hoon!`
            : `YouTube directly connect kar diya hai aur video auto-play ho raha hai!`
        );
      }
    }

    if (appId === "facebook" || appId === "tiktok" || appId === "instagram") {
      socialAutoInitRef.current = appId;
      if (/\b(?:camera\s*watch|live\s*vision|watch\s*me|mujhe\s*dekho)\b/i.test(cmd) && onOpenLiveVision) {
        onOpenLiveVision();
        return;
      }
      if (/\b(?:next|agla|skip|change)\b/i.test(cmd)) {
        if (socialResults.length > 1) {
          const curIdx = socialResults.findIndex((v) => v.id === activeSocialItem?.id);
          const nextItem = socialResults[(curIdx + 1) % socialResults.length];
          setActiveSocialItem(nextItem);
          setSocialAutoplay(true);
          setSocialEmbedNonce((n) => n + 1);
          return;
        }
        if (liveStreamVideos.length > 1 && activeLiveStreamId) {
          const curIdx = liveStreamVideos.findIndex((v) => v.videoId === activeLiveStreamId);
          const nextVid = liveStreamVideos[(curIdx + 1) % liveStreamVideos.length];
          setActiveLiveStreamId(nextVid.videoId);
          setSocialAutoplay(true);
          setLiveStreamNonce((n) => n + 1);
          return;
        }
      }
      if (/\b(?:prev|previous|pichla)\b/i.test(cmd)) {
        if (socialResults.length > 1) {
          const curIdx = socialResults.findIndex((v) => v.id === activeSocialItem?.id);
          const prevItem = socialResults[(curIdx - 1 + socialResults.length) % socialResults.length];
          setActiveSocialItem(prevItem);
          setSocialAutoplay(true);
          setSocialEmbedNonce((n) => n + 1);
          return;
        }
        if (liveStreamVideos.length > 1 && activeLiveStreamId) {
          const curIdx = liveStreamVideos.findIndex((v) => v.videoId === activeLiveStreamId);
          const prevVid = liveStreamVideos[(curIdx - 1 + liveStreamVideos.length) % liveStreamVideos.length];
          setActiveLiveStreamId(prevVid.videoId);
          setSocialAutoplay(true);
          setLiveStreamNonce((n) => n + 1);
          return;
        }
      }

      const wantsMediaInVoice =
        /\b(?:songs?|gana|gaana|gaane|music|reels?|shorts?|clips?|movies?|films?|live|watch|watching|play|bajao|sunao|chalao|lagao)\b/i.test(
          cmd
        );
      const wantsPageInVoice = /\b(?:pages?|business\s*page|fan\s*page)\b/i.test(cmd);
      const wantsAccountInVoice =
        /\b(?:account|profile|id|login|analy[sz]e[ds]?|audit|manage[ds]?|insights|dashboard)\b/i.test(
          cmd
        ) ||
        (/\b(?:my|mera|meri)\s+(?:facebook|fb)\b/i.test(cmd) && !wantsMediaInVoice) ||
        (/\b(?:without\s*click|bina\s*click|no\s*click)\b/i.test(cmd) && !wantsMediaInVoice);

      if (appId === "facebook" && (wantsAccountInVoice || wantsPageInVoice)) {
        setFbSubTab("account");
        const handleMatch =
          voiceAction.command.match(/@([a-zA-Z0-9._-]{2,50})/) ||
          voiceAction.command.match(/(?:https?:\/\/)?(?:www\.|m\.)?facebook\.com\/([a-zA-Z0-9._-]{2,80})/i);
        const extractedVal = handleMatch
          ? handleMatch[0].startsWith("@")
            ? handleMatch[0]
            : `@${handleMatch[1]}`
          : "";
        const updatedProfile: FbAccountProfile = extractedVal
          ? wantsPageInVoice
            ? { ...fbProfile, pageHandleOrUrl: extractedVal }
            : { ...fbProfile, handleOrUrl: extractedVal }
          : fbProfile;
        if (extractedVal) {
          persistFbProfile(updatedProfile);
        }
        if (!voiceAction.silent) {
          const launchRes = openFacebookAccountAndPageDirect({
            accountInput: updatedProfile.handleOrUrl,
            pageInput: updatedProfile.pageHandleOrUrl,
            wantAccount: wantsAccountInVoice || !wantsPageInVoice,
            wantPage: wantsPageInVoice,
          });
          setFbLastAutoOpenInfo({
            at: Date.now(),
            wantAccount: wantsAccountInVoice || !wantsPageInVoice,
            wantPage: wantsPageInVoice,
            accountUrl: launchRes.accountUrl,
            pageUrl: launchRes.pageUrl,
            hadUserActivation: launchRes.hadUserActivation,
            isAndroid: launchRes.isAndroid,
          });
        } else {
          try {
            const savedStatus = localStorage.getItem("maya_fb_last_open_status_v1");
            if (savedStatus) setFbLastAutoOpenInfo(JSON.parse(savedStatus));
          } catch {}
        }
        void runFacebookAccountAnalysis(updatedProfile);
        if (!voiceAction.silent) {
          onAnnounceVoice?.(
            wantsPageInVoice
              ? "Aapka Facebook Account aur Page bina click ke seedha open aur analyze kar rahi hoon!"
              : "Aapka Facebook Account seedha open aur analyze kar rahi hoon!"
          );
        }
        return;
      }

      if (appId === "facebook" && /\b(?:watch|reels|song|movie|live)\b/i.test(cmd)) {
        setFbSubTab("watch");
      }

      if (/\blive\b/i.test(cmd)) {
        setLiveWatchingSync(true);
        setSocialAutoplay(true);
      }

      const resolved = resolveSocialTopicFromCommand(voiceAction.command, appId);
      setSocialMediaMode(resolved.primaryMode);
      setRequestedSocialModes(resolved.modes);
      if (resolved.query && !/^(?:trending|latest hindi|popular full)/i.test(resolved.query)) {
        try {
          localStorage.setItem("maya_last_social_topic_v1", resolved.query);
        } catch {}
      }
      void searchAndAutoPlaySocial(appId, resolved.query, true);
    }
  }, [appId, voiceAction, onAnnounceVoice]);

  if (!appId) return null;

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${isFullscreen ? "p-0" : "p-3 sm:p-6"} bg-slate-950/85 backdrop-blur-md animate-fade-in`}>
      <div className={`relative w-full ${isFullscreen ? "h-full max-w-none max-h-none rounded-none border-none" : "max-w-2xl max-h-[88vh] rounded-3xl border border-white/15"} bg-slate-900 shadow-2xl overflow-hidden flex flex-col transition-all duration-200`}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400 animate-pulse" />
            <h2 className="text-base font-bold text-white capitalize">{appId} Assistant Tool</h2>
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
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dynamic Content based on App */}
        <div className="p-6 overflow-y-auto">
          {/* CAMERA APP */}
          {appId === "camera" && (
            <div className="flex flex-col items-center space-y-4">
              {cameraError ? (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs text-center">
                  {cameraError}
                </div>
              ) : capturedImage ? (
                <div className="flex flex-col items-center space-y-3">
                  <img
                    src={capturedImage}
                    alt="Captured preview"
                    className="rounded-2xl max-h-72 border border-white/20 shadow-md object-cover"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCapturedImage(null)}
                      className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      Retake
                    </button>
                    <button
                      onClick={handleSendCapturedImage}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send to J.A.R.V.I.S. for Analysis</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-3 w-full">
                  <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black border border-white/20 shadow-md flex items-center justify-center">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    onClick={handleCapture}
                    className="px-6 py-2.5 rounded-full bg-linear-to-r from-violet-600 to-pink-600 text-white text-xs font-bold flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-lg cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Snapshot</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MUSIC / MELODIC SONG PLAYER APP */}
          {appId === "music" && (() => {
            const activeTrackObj = MUSIC_TRACKS.find((t) => t.id === musicTrack) || MUSIC_TRACKS[0];
            const activeIdx = MUSIC_TRACKS.findIndex((t) => t.id === musicTrack);
            const handlePrevTrack = () => {
              const prev = MUSIC_TRACKS[(activeIdx - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length];
              startMusic(prev.id);
            };
            const handleNextTrack = () => {
              const next = MUSIC_TRACKS[(activeIdx + 1) % MUSIC_TRACKS.length];
              startMusic(next.id);
            };
            const eqHeights = [35, 65, 90, 50, 80, 95, 60, 85, 45, 75, 55, 40];

            return (
              <div className="flex flex-col items-center space-y-5 text-center max-w-lg mx-auto">
                {/* Animated Now-Playing Artwork + Equalizer */}
                <div className="w-full p-5 rounded-3xl bg-linear-to-br from-violet-950/80 via-slate-900 to-fuchsia-950/70 border border-violet-400/25 shadow-xl relative overflow-hidden">
                  <div className="flex items-center gap-4 text-left">
                    <div
                      className={`w-16 h-16 shrink-0 rounded-2xl bg-linear-to-tr ${
                        activeCompanion === "maya"
                          ? "from-pink-500 via-rose-500 to-violet-600"
                          : "from-cyan-500 via-sky-500 to-indigo-600"
                      } flex items-center justify-center shadow-lg ${
                        isPlayingMusic ? "animate-pulse" : ""
                      }`}
                    >
                      {activeCompanion === "maya" && activeTrackObj.id === "romantic" ? (
                        <Heart className="w-7 h-7 text-white fill-white/30" />
                      ) : (
                        <Music className="w-7 h-7 text-white" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-pink-300">
                        <Radio className={`w-3 h-3 ${isPlayingMusic ? "animate-ping" : ""}`} />
                        {isPlayingMusic
                          ? `${activeCompanion === "maya" ? "M.A.Y.A." : "J.A.R.V.I.S."} Playing Now`
                          : "Ready to Play"}
                      </span>
                      <h3 className="text-lg font-extrabold text-white truncate mt-0.5">
                        {activeTrackObj.title}
                      </h3>
                      <p className="text-xs text-slate-300 truncate">{activeTrackObj.subtitle}</p>
                    </div>
                  </div>

                  {/* Live Animated Equalizer */}
                  <div className="mt-4 h-10 flex items-end justify-center gap-1.5 px-2">
                    {eqHeights.map((baseH, idx) => {
                      const dynamicPct = isPlayingMusic
                        ? Math.max(20, ((baseH + ((beatStep * 19 + idx * 23) % 45)) % 100))
                        : 18;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 rounded-full transition-all duration-150 ${
                            isPlayingMusic
                              ? activeCompanion === "maya"
                                ? "bg-linear-to-t from-pink-500 to-violet-400"
                                : "bg-linear-to-t from-cyan-500 to-indigo-400"
                              : "bg-white/15"
                          }`}
                          style={{ height: `${dynamicPct}%` }}
                        />
                      );
                    })}
                  </div>

                  {/* Transport Controls */}
                  <div className="mt-4 flex items-center justify-center gap-4">
                    <button
                      onClick={handlePrevTrack}
                      className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                      title="Previous Song"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>

                    {isPlayingMusic ? (
                      <button
                        onClick={stopMusic}
                        className="px-7 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg transition-all"
                      >
                        <Pause className="w-4 h-4" />
                        <span>Pause Song</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => startMusic(musicTrack)}
                        className="px-7 py-2.5 rounded-full bg-linear-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg transition-all"
                      >
                        <Play className="w-4 h-4" />
                        <span>Play Song</span>
                      </button>
                    )}

                    <button
                      onClick={handleNextTrack}
                      className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                      title="Next Song"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="mt-4 flex items-center gap-3 px-2">
                    <button
                      onClick={() => setMusicVolume((v) => (v > 0.05 ? 0.0 : 0.65))}
                      className="text-slate-300 hover:text-white cursor-pointer"
                      title="Mute / Unmute"
                    >
                      {musicVolume <= 0.05 ? (
                        <VolumeX className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-violet-300" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(musicVolume * 100)}
                      onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
                      className="flex-1 accent-pink-500 cursor-pointer h-1.5"
                    />
                    <span className="text-[11px] font-mono text-slate-300 w-9 text-right">
                      {Math.round(musicVolume * 100)}%
                    </span>
                  </div>
                </div>

                {/* Song & Soundscape Playlist Grid */}
                <div className="w-full space-y-2 text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                    Songs & Soundscapes (Tap to Play)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full">
                    {MUSIC_TRACKS.map((t) => {
                      const active = isPlayingMusic && musicTrack === t.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => startMusic(t.id)}
                          className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                            active
                              ? "bg-linear-to-br from-violet-600/80 to-pink-600/70 border-pink-400/70 text-white shadow-md"
                              : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold truncate">{t.title}</span>
                            {active && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
                          </div>
                          <span className="block text-[10px] text-slate-300/80 truncate mt-0.5">
                            {t.category === "song" ? "Melodic Song" : "Ambient"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Search Specific Real-World Song on YouTube */}
                <div className="w-full pt-1 flex gap-2">
                  <input
                    type="text"
                    value={customSongSearch}
                    onChange={(e) => setCustomSongSearch(e.target.value)}
                    placeholder="Specific Bollywood / English song name search..."
                    className="flex-1 px-3 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-hidden focus:border-pink-400"
                  />
                  <a
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                      customSongSearch.trim() || "Hindi romantic lofi songs"
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-red-600/80 hover:bg-red-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Youtube className="w-3.5 h-3.5" />
                    <span>YouTube</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })()}

          {/* WEATHER APP */}
          {appId === "weather" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CloudSun className="w-6 h-6 text-amber-400" />
                  <span className="font-bold text-white text-base">Atmospheric Forecast</span>
                </div>
                <select
                  value={weatherCity}
                  onChange={(e) => setWeatherCity(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-white/10 border border-white/15 rounded-xl text-white focus:outline-hidden"
                >
                  {Object.keys(weatherData).map((city) => (
                    <option key={city} value={city} className="bg-slate-900 text-white">
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-5 rounded-2xl bg-linear-to-br from-blue-600/30 via-indigo-600/20 to-purple-600/30 border border-white/15 flex items-center justify-between">
                <div>
                  <h4 className="text-3xl font-extrabold text-white">{currentWeather.temp}°F</h4>
                  <p className="text-sm font-semibold text-cyan-300 mt-1">{currentWeather.condition}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    H: {currentWeather.high}° • L: {currentWeather.low}°
                  </p>
                </div>
                <div className="text-right text-xs text-slate-300 space-y-1">
                  <p>Humidity: {currentWeather.humidity}%</p>
                  <p>Wind: {currentWeather.wind}</p>
                </div>
              </div>

              <button
                onClick={() => {
                  if (onAskMayaAboutWeather) {
                    onAskMayaAboutWeather(
                      `The weather in ${weatherCity} is currently ${currentWeather.temp}°F and ${currentWeather.condition}. What activities do you recommend today?`
                    );
                    onClose();
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Ask J.A.R.V.I.S. for Outfit & Activity Recommendations</span>
              </button>
            </div>
          )}

          {/* CALCULATOR APP */}
          {appId === "calculator" && (
            <div className="flex flex-col items-center max-w-xs mx-auto space-y-3">
              <div className="w-full p-4 rounded-2xl bg-slate-950 border border-white/10 text-right font-mono text-2xl font-bold text-white overflow-x-auto shadow-inner">
                {calcDisplay}
              </div>
              <div className="grid grid-cols-4 gap-2 w-full">
                {["C", "(", ")", "/", "7", "8", "9", "*", "4", "5", "6", "-", "1", "2", "3", "+", "0", ".", "="].map(
                  (btn) => (
                    <button
                      key={btn}
                      onClick={() => handleCalcClick(btn)}
                      className={`p-3 rounded-xl font-bold text-sm transition-all cursor-pointer ${
                        btn === "="
                          ? "col-span-2 bg-violet-600 hover:bg-violet-500 text-white shadow-md"
                          : btn === "C"
                          ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                          : ["/", "*", "-", "+"].includes(btn)
                          ? "bg-violet-500/20 text-violet-300 hover:bg-violet-500/30"
                          : "bg-white/10 text-white hover:bg-white/20"
                      }`}
                    >
                      {btn}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* TIMER APP */}
          {appId === "timer" && (
            <div className="flex flex-col items-center space-y-5 text-center">
              <div className="font-mono text-5xl font-extrabold text-white tracking-widest p-4 rounded-2xl bg-slate-950 border border-white/10 shadow-inner w-full max-w-xs">
                {formatTimer(timerSeconds)}
              </div>

              {/* Preset buttons */}
              <div className="flex gap-2">
                {[
                  { label: "1 Min", sec: 60 },
                  { label: "5 Min", sec: 300 },
                  { label: "15 Min", sec: 900 },
                  { label: "25 Min", sec: 1500 },
                ].map((p) => (
                  <button
                    key={p.sec}
                    onClick={() => {
                      setTimerActive(false);
                      setTimerSeconds(p.sec);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/10 text-xs text-slate-300 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setTimerActive(!timerActive)}
                  className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer shadow-md ${
                    timerActive
                      ? "bg-amber-600 hover:bg-amber-500 text-white"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  {timerActive ? "Pause Timer" : "Start Countdown"}
                </button>
                <button
                  onClick={() => {
                    setTimerActive(false);
                    setTimerSeconds(300);
                  }}
                  className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title="Reset"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* YOUTUBE APP (Direct Live Connection & Autoplay) */}
          {appId === "youtube" && (() => {
            const activeVideoObj = youtubeResults.find((v) => v.videoId === activeYoutubeVideoId);
            const activeIdx = youtubeResults.findIndex((v) => v.videoId === activeYoutubeVideoId);
            const handlePlayPrevVideo = () => {
              if (youtubeResults.length === 0) return;
              const prev = youtubeResults[(activeIdx - 1 + youtubeResults.length) % youtubeResults.length];
              setActiveYoutubeVideoId(prev.videoId);
              setYoutubeAutoplay(true);
              setYoutubeEmbedNonce((n) => n + 1);
            };
            const handlePlayNextVideo = () => {
              if (youtubeResults.length === 0) return;
              const next = youtubeResults[(activeIdx + 1) % youtubeResults.length];
              setActiveYoutubeVideoId(next.videoId);
              setYoutubeAutoplay(true);
              setYoutubeEmbedNonce((n) => n + 1);
            };

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <Youtube className="w-5 h-5 text-red-500" />
                    <span>
                      {activeCompanion === "maya" ? "Maya Direct YouTube Player" : "YouTube Direct Auto-Player"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        youtubeConnected
                          ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                          : "bg-white/10 border-white/15 text-slate-300"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          youtubeConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                        }`}
                      />
                      {youtubeLoading ? "Connecting..." : youtubeConnected ? "Connected" : "Ready"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setYoutubeAutoplay((a) => !a)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        youtubeAutoplay
                          ? "bg-emerald-600/25 border-emerald-400/40 text-emerald-200"
                          : "bg-white/5 border-white/10 text-slate-300"
                      }`}
                    >
                      Auto-Play: {youtubeAutoplay ? "ON" : "OFF"}
                    </button>
                    <a
                      href={getBestNativeDeepLink(
                        "youtube",
                        `vnd.youtube://${activeYoutubeVideoId}`,
                        `https://www.youtube.com/watch?v=${activeYoutubeVideoId}`
                      )}
                      target="_top"
                      rel="noopener noreferrer"
                      className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_20px_rgba(220,38,38,0.45)] transition-all"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Open YouTube App</span>
                    </a>
                  </div>
                </div>

                {/* Live Search & Auto-Play Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    searchAndPlayYoutube(youtubeQuery, true);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={youtubeQuery}
                    onChange={(e) => setYoutubeQuery(e.target.value)}
                    placeholder="Search any song, music, video & auto-play..."
                    className="flex-1 px-3.5 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-hidden focus:border-red-500"
                  />
                  <button
                    type="submit"
                    disabled={youtubeLoading}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-md cursor-pointer"
                  >
                    {youtubeLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Search & Play</span>
                  </button>
                </form>

                {youtubeError && (
                  <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-1.5">
                    {youtubeError}
                  </p>
                )}

                {/* Embedded Live Auto-Playing YouTube Player */}
                <div className="w-full aspect-video rounded-2xl overflow-hidden border border-white/15 bg-black shadow-xl">
                  <iframe
                    key={`${activeYoutubeVideoId}-${youtubeEmbedNonce}`}
                    src={`https://www.youtube.com/embed/${activeYoutubeVideoId}?autoplay=${
                      youtubeAutoplay ? 1 : 0
                    }&playsinline=1&rel=0&enablejsapi=1`}
                    title={activeVideoObj?.title || "Maya Direct YouTube Player"}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>

                {/* Now Playing Bar + Prev/Next Controls */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">
                      {activeVideoObj?.title || "YouTube Live Stream"}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {activeVideoObj ? `${activeVideoObj.channel} • ${activeVideoObj.duration}` : "Connected"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={handlePlayPrevVideo}
                      disabled={youtubeResults.length < 2}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white transition-colors cursor-pointer"
                      title="Previous Video"
                    >
                      <SkipBack className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handlePlayNextVideo}
                      disabled={youtubeResults.length < 2}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white transition-colors cursor-pointer"
                      title="Next Video"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live Search Results / Quick Channels */}
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-300 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-white">
                      {youtubeResults.length > 0
                        ? `Live YouTube Results (${youtubeResults.length}) — Tap Any to Auto-Play`
                        : "Quick One-Tap Streams:"}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {["Hindi Romantic Hits", "Lofi Chill", "Punjabi Beats"].map((preset) => (
                        <button
                          key={preset}
                          onClick={() => searchAndPlayYoutube(preset, true)}
                          className="px-2 py-1 rounded-lg bg-white/10 hover:bg-red-600/30 text-[10px] text-slate-200 transition-colors cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {youtubeResults.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                      {youtubeResults.map((item) => {
                        const isCurrent = activeYoutubeVideoId === item.videoId;
                        return (
                          <button
                            key={item.videoId}
                            onClick={() => {
                              setActiveYoutubeVideoId(item.videoId);
                              setYoutubeAutoplay(true);
                              setYoutubeEmbedNonce((n) => n + 1);
                            }}
                            className={`flex items-center gap-2.5 p-2 rounded-xl text-left border transition-all cursor-pointer ${
                              isCurrent
                                ? "bg-red-600/25 border-red-500 text-white shadow-md"
                                : "bg-white/5 hover:bg-white/15 border-white/10 text-slate-200"
                            }`}
                          >
                            <img
                              src={item.thumbnail}
                              alt={item.title}
                              className="w-16 h-10 rounded-lg object-cover shrink-0 bg-black"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold line-clamp-1">{item.title}</p>
                              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                                {item.channel} • {item.duration}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {[
                        { label: "Lofi Hip Hop Radio", videoId: "jfKfPfyJRdk" },
                        { label: "Relaxing Rain & Ambient", videoId: "mPZkdNFkNps" },
                        { label: "Synthwave Chill Beats", videoId: "4xDzrJKXOOY" },
                      ].map((item) => (
                        <button
                          key={item.videoId}
                          onClick={() => {
                            setActiveYoutubeVideoId(item.videoId);
                            setYoutubeQuery(item.label);
                            setYoutubeAutoplay(true);
                            setYoutubeEmbedNonce((n) => n + 1);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer border ${
                            activeYoutubeVideoId === item.videoId
                              ? "bg-red-600/30 border-red-500 text-white font-semibold"
                              : "bg-white/10 hover:bg-white/20 border-transparent text-slate-200"
                          }`}
                        >
                          <Play className="w-3 h-3 text-red-400" />
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* FACEBOOK / TIKTOK / INSTAGRAM DIRECT CONNECT & AUTO-PLAY STUDIO */}
          {(appId === "facebook" || appId === "tiktok" || appId === "instagram") && (() => {
            const meta =
              appId === "facebook"
                ? {
                    label: "Facebook",
                    emoji: "📘",
                    accentBtn: "bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.45)]",
                    accentBorder: "border-blue-500/40",
                    accentTag: "bg-blue-600/25 border-blue-400 text-white",
                    primaryNative: getBestNativeDeepLink(
                      "facebookwatch",
                      "fb://watch",
                      "https://www.facebook.com/watch/"
                    ),
                    primaryWeb: "https://www.facebook.com/watch/",
                    secondaryNative: getBestNativeDeepLink(
                      "facebookreels",
                      "fb://reels",
                      "https://www.facebook.com/reels/"
                    ),
                    secondaryWeb: "https://www.facebook.com/reels/",
                    secondaryLabel: "Facebook Reels",
                    searchWebUrl: `https://www.facebook.com/watch/search/?q=${encodeURIComponent(
                      socialQuery || "trending"
                    )}`,
                    feedWebUrl: "https://www.facebook.com/",
                    feedLabel: "Facebook Feed",
                    presets: ["Hindi Hit Songs", "Trending Reels", "Full Hindi Movie", "Live Comedy"],
                    pastePlaceholder: "Paste any Facebook video or reel link (facebook.com/.../videos/...)",
                  }
                : appId === "tiktok"
                ? {
                    label: "TikTok",
                    emoji: "🎵",
                    accentBtn: "bg-pink-600 hover:bg-pink-500 shadow-[0_0_20px_rgba(219,39,119,0.45)]",
                    accentBorder: "border-pink-500/40",
                    accentTag: "bg-pink-600/25 border-pink-400 text-white",
                    primaryNative: getBestNativeDeepLink(
                      "tiktok",
                      "snssdk1233://",
                      "https://www.tiktok.com/foryou"
                    ),
                    primaryWeb: "https://www.tiktok.com/foryou",
                    secondaryNative: getBestNativeDeepLink(
                      "tiktok",
                      "snssdk1233://",
                      "https://www.tiktok.com/explore"
                    ),
                    secondaryWeb: "https://www.tiktok.com/explore",
                    secondaryLabel: "TikTok Explore",
                    searchWebUrl: `https://www.tiktok.com/search?q=${encodeURIComponent(
                      socialQuery || "trending"
                    )}`,
                    feedWebUrl: "https://www.tiktok.com/upload",
                    feedLabel: "Upload on TikTok",
                    presets: ["Dance Trends", "Hindi Song Reels", "Funny Clips", "Creative Edits"],
                    pastePlaceholder: "Paste any TikTok video URL (tiktok.com/@user/video/...) or ID",
                  }
                : {
                    label: "Instagram",
                    emoji: "📸",
                    accentBtn:
                      "bg-linear-to-r from-fuchsia-600 via-pink-500 to-amber-500 hover:brightness-110 shadow-[0_0_20px_rgba(236,72,153,0.45)]",
                    accentBorder: "border-pink-500/40",
                    accentTag: "bg-pink-600/25 border-pink-400 text-white",
                    primaryNative: getBestNativeDeepLink(
                      "instagramreels",
                      "instagram://reels",
                      "https://www.instagram.com/reels/"
                    ),
                    primaryWeb: "https://www.instagram.com/reels/",
                    secondaryNative: getBestNativeDeepLink(
                      "instagram",
                      "instagram://app",
                      "https://www.instagram.com/"
                    ),
                    secondaryWeb: "https://www.instagram.com/",
                    secondaryLabel: "Instagram Feed",
                    searchWebUrl: `https://www.instagram.com/explore/tags/${encodeURIComponent(
                      (socialQuery || "reels").replace(/[^a-zA-Z0-9]/g, "") || "reels"
                    )}/`,
                    feedWebUrl: "https://www.instagram.com/explore/",
                    feedLabel: "Explore Instagram",
                    presets: ["Trending Reels", "Music & Lofi", "Aesthetic Vlogs", "Travel Reels"],
                    pastePlaceholder: "Paste any Instagram Reel or Post URL (instagram.com/reel/...)",
                  };

            const activeIdx = socialResults.findIndex((v) => v.id === activeSocialItem?.id);
            const activeLiveObj = liveStreamVideos.find((v) => v.videoId === activeLiveStreamId);
            const activeLiveIdx = liveStreamVideos.findIndex((v) => v.videoId === activeLiveStreamId);
            const companionName = activeCompanion === "maya" ? "Maya" : "J.A.R.V.I.S.";

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-white font-bold">
                    <span className="text-xl">{meta.emoji}</span>
                    <span>
                      {activeCompanion === "maya"
                        ? `Maya • ${meta.label} Auto-Player`
                        : `J.A.R.V.I.S. • ${meta.label} Direct Connect`}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        socialConnected
                          ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                          : "bg-white/10 border-white/15 text-slate-300"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          socialConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                        }`}
                      />
                      {socialLoading ? "Connecting..." : socialConnected ? "Directly Connected" : "Ready"}
                    </span>
                    {liveWatchingSync && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-rose-500/20 border border-rose-400/45 text-rose-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                        <span>LIVE WATCHING • {companionName}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setLiveWatchingSync((v) => !v)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                        liveWatchingSync
                          ? "bg-rose-600/25 border-rose-400/45 text-rose-100"
                          : "bg-white/5 border-white/10 text-slate-300"
                      }`}
                      title="Toggle Live Watching sync"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Live Watch: {liveWatchingSync ? "ON" : "OFF"}</span>
                    </button>
                    <button
                      onClick={() => setSocialAutoplay((a) => !a)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        socialAutoplay
                          ? "bg-emerald-600/25 border-emerald-400/40 text-emerald-200"
                          : "bg-white/5 border-white/10 text-slate-300"
                      }`}
                    >
                      Auto-Play: {socialAutoplay ? "ON" : "OFF"}
                    </button>
                    {onOpenLiveVision && (
                      <button
                        onClick={onOpenLiveVision}
                        className="px-3 py-1.5 rounded-xl bg-violet-600/25 hover:bg-violet-600/40 border border-violet-400/40 text-violet-100 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                        title="Open Camera Live Vision so companion watches you live"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Camera Watch</span>
                      </button>
                    )}
                    {appId === "facebook" && (
                      <a
                        href={sanitizeNavigationUrl(
                          getBestNativeDeepLink(
                            "facebooklive",
                            "fb://watch/live",
                            "https://www.facebook.com/watch/live/"
                          ),
                          true
                        )}
                        target="_top"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_0_18px_rgba(225,29,72,0.45)] transition-all"
                      >
                        <Radio className="w-3.5 h-3.5 animate-pulse" />
                        <span>Facebook Live</span>
                      </a>
                    )}
                    <a
                      href={sanitizeNavigationUrl(meta.primaryNative, true)}
                      target="_top"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onAnnounceVoice?.(`${meta.label} app seedha open karke auto-play kar rahe hain.`)
                      }
                      className={`px-3.5 py-1.5 rounded-xl ${meta.accentBtn} text-white text-xs font-bold flex items-center gap-1.5 transition-all`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Open {meta.label} App</span>
                    </a>
                  </div>
                </div>

                {appId === "facebook" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded-2xl bg-slate-950/70 border border-white/10">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setFbSubTab("watch")}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                          fbSubTab === "watch"
                            ? "bg-blue-600 text-white shadow-md"
                            : "text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Watch, Reels &amp; Live Auto-Play</span>
                      </button>
                      <button
                        onClick={() => {
                          setFbSubTab("account");
                          if (!fbAnalysis) {
                            void runFacebookAccountAnalysis();
                          }
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                          fbSubTab === "account"
                            ? "bg-linear-to-r from-violet-600 to-blue-600 text-white shadow-md"
                            : "text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>My Facebook Account &amp; Page • Live &amp; Manage</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={buildFacebookProfileUrl(fbProfile.handleOrUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-cyan-200 flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Account</span>
                      </a>
                      <a
                        href={buildFacebookPageUrl(fbProfile.pageHandleOrUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-blue-200 flex items-center gap-1.5"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>My Page</span>
                      </a>
                    </div>
                  </div>
                )}

                {appId === "facebook" && fbSubTab === "account" ? (
                  <div className="space-y-4">
                    {/* Zero-Click Direct Open Status & Embedded Page Live View */}
                    <div className="p-4 rounded-2xl bg-slate-950/75 border border-blue-500/30 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-white flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-blue-400" />
                            <span>Zero-Click Facebook Account &amp; Page Hub</span>
                          </h3>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Bina click kiye voice se Account aur Page dono seedha kholein — Android par Facebook App directly khulega aur Desktop par browser tabs + live Page feed yahan load hoga.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={sanitizeNavigationUrl(
                              buildFacebookProfileUrl(fbProfile.handleOrUrl),
                              false
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Open Account</span>
                          </a>
                          <a
                            href={sanitizeNavigationUrl(
                              buildFacebookPageUrl(fbProfile.pageHandleOrUrl),
                              false
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            <span>Open Page</span>
                          </a>
                          <a
                            href={sanitizeNavigationUrl(
                              getBestNativeDeepLink(
                                "facebookprofile",
                                "fb://profile",
                                buildFacebookProfileUrl(fbProfile.handleOrUrl)
                              ),
                              true
                            )}
                            target="_top"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Smartphone className="w-3.5 h-3.5 text-blue-300" />
                            <span>FB App</span>
                          </a>
                          <a
                            href="https://business.facebook.com/latest/home"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <BarChart3 className="w-3.5 h-3.5 text-cyan-300" />
                            <span>Meta Suite</span>
                          </a>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-400/25 text-[11px] text-blue-200">
                        <div className="space-y-0.5">
                          <div>
                            Account:{" "}
                            <strong className="text-white">
                              {buildFacebookProfileUrl(fbProfile.handleOrUrl)}
                            </strong>{" "}
                            • Page:{" "}
                            <strong className="text-cyan-200">
                              {buildFacebookPageUrl(fbProfile.pageHandleOrUrl)}
                            </strong>
                          </div>
                          {fbLastAutoOpenInfo && !fbLastAutoOpenInfo.isAndroid && !fbLastAutoOpenInfo.hadUserActivation && (
                            <div className="text-amber-200">
                              Note: Voice-only mode me browser popup block ho sakta hai — address bar me Pop-ups &ldquo;Always Allow&rdquo; karein ya standalone tab me Zero-Click Redirect ON rakhein.
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !fbZeroClickRedirect;
                            setFbZeroClickRedirect(next);
                            try {
                              localStorage.setItem("maya_fb_zero_click_redirect_v1", String(next));
                            } catch {}
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all ${
                            fbZeroClickRedirect
                              ? "bg-emerald-500/25 border-emerald-400/50 text-emerald-200"
                              : "bg-white/5 border-white/15 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {fbZeroClickRedirect
                            ? "Zero-Click Redirect: ON"
                            : "Zero-Click Redirect: OFF"}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                            Facebook Account (@username or profile URL)
                          </label>
                          <input
                            type="text"
                            value={fbProfile.handleOrUrl}
                            onChange={(e) =>
                              persistFbProfile({ ...fbProfile, handleOrUrl: e.target.value })
                            }
                            placeholder="@username or facebook.com/yourprofile"
                            className="w-full px-3 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                            Facebook Page (@pagename or facebook.com/yourpage)
                          </label>
                          <input
                            type="text"
                            value={fbProfile.pageHandleOrUrl || ""}
                            onChange={(e) =>
                              persistFbProfile({ ...fbProfile, pageHandleOrUrl: e.target.value })
                            }
                            placeholder="facebook.com/yourpage or @pagename"
                            className="w-full px-3 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <select
                          value={fbProfile.accountType}
                          onChange={(e) =>
                            persistFbProfile({
                              ...fbProfile,
                              accountType: e.target.value as FbAccountProfile["accountType"],
                            })
                          }
                          className="px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white"
                        >
                          <option value="Creator">Creator Profile / Reels</option>
                          <option value="Business Page">Business / Fan Page</option>
                          <option value="Personal">Personal Account</option>
                        </select>
                        <input
                          type="text"
                          value={fbProfile.niche}
                          onChange={(e) => persistFbProfile({ ...fbProfile, niche: e.target.value })}
                          placeholder="Content focus (e.g. Songs, Reels, Movies)"
                          className="px-3 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400"
                        />
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={fbProfile.recentNotes}
                          onChange={(e) =>
                            persistFbProfile({ ...fbProfile, recentNotes: e.target.value })
                          }
                          placeholder="Optional: bio, recent views/followers, ya kya improve karna hai..."
                          className="flex-1 px-3 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400"
                        />
                        <button
                          onClick={() => void runFacebookAccountAnalysis()}
                          disabled={fbAnalysisLoading}
                          className="px-4 py-2 rounded-xl bg-linear-to-r from-violet-600 to-blue-600 hover:brightness-110 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow-md"
                        >
                          {fbAnalysisLoading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>{fbAnalysisLoading ? "Analyzing..." : "Analyze & Manage Account"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Zero-Click Live Embedded Facebook Page Timeline */}
                    {(fbProfile.pageHandleOrUrl?.trim() ||
                      (fbProfile.accountType === "Business Page" && fbProfile.handleOrUrl.trim())) && (
                      <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-violet-500/30 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-white">
                            <Globe className="w-4 h-4 text-violet-400" />
                            <span>Live Facebook Page Feed (Zero-Click Preview)</span>
                          </div>
                          <a
                            href={sanitizeNavigationUrl(
                              buildFacebookPageUrl(
                                fbProfile.pageHandleOrUrl?.trim() || fbProfile.handleOrUrl
                              ),
                              false
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-cyan-300 hover:underline flex items-center gap-1"
                          >
                            <span>Full Page</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <div className="rounded-xl overflow-hidden bg-white border border-white/10">
                          <iframe
                            title="Facebook Page Live Embed"
                            src={`https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
                              buildFacebookPageUrl(
                                fbProfile.pageHandleOrUrl?.trim() || fbProfile.handleOrUrl
                              )
                            )}&tabs=timeline&width=500&height=380&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true`}
                            className="w-full h-[380px] border-0"
                            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                          />
                        </div>
                      </div>
                    )}

                    {/* Analysis Report */}
                    {fbAnalysis && (
                      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-white">{fbAnalysis.displayName}</h4>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-[11px] font-bold text-emerald-200">
                                Growth Score: {fbAnalysis.contentMixScore}/100
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">{fbAnalysis.publicLookupStatus}</p>
                          </div>
                          <a
                            href={sanitizeNavigationUrl(fbAnalysis.profileUrl, false)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-xl bg-blue-600/25 hover:bg-blue-600/40 border border-blue-400/40 text-blue-100 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View Account Page</span>
                          </a>
                        </div>

                        {fbAnalysis.quotaNotice && (
                          <p className="text-[11px] text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 rounded-xl px-3 py-1.5">
                            {fbAnalysis.quotaNotice}
                          </p>
                        )}

                        <p className="text-xs text-slate-200 leading-relaxed">{fbAnalysis.summary}</p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-slate-950/60 border border-white/10 space-y-1.5">
                            <p className="font-bold text-emerald-300">Peak Posting Windows &amp; Strengths</p>
                            {fbAnalysis.bestPostingTimes.map((t, i) => (
                              <p key={i} className="text-slate-300">• Best time: {t}</p>
                            ))}
                            {fbAnalysis.strengths.map((s, i) => (
                              <p key={i} className="text-slate-300">• {s}</p>
                            ))}
                          </div>
                          <div className="p-3 rounded-xl bg-slate-950/60 border border-white/10 space-y-1.5">
                            <p className="font-bold text-violet-300">Maya Management Action Plan</p>
                            {fbAnalysis.recommendations.map((r, i) => (
                              <p key={i} className="text-slate-300">• {r}</p>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Managed Content Queue & Scheduler */}
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-cyan-300" />
                          <h4 className="text-xs font-bold text-white">
                            Maya Managed Post Queue &amp; Scheduler ({fbManagedQueue.length})
                          </h4>
                        </div>
                        {onOpenVideoStudio && (
                          <button
                            onClick={onOpenVideoStudio}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Edit &amp; Post Reel Now</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={fbNewDraftTitle}
                          onChange={(e) => setFbNewDraftTitle(e.target.value)}
                          placeholder="Post title (e.g. Hindi Song Reel)"
                          className="sm:w-56 px-3 py-1.5 text-xs bg-slate-950/70 border border-white/15 rounded-xl text-white placeholder-slate-500"
                        />
                        <input
                          type="text"
                          value={fbNewDraftCaption}
                          onChange={(e) => setFbNewDraftCaption(e.target.value)}
                          placeholder="Caption or post idea for Maya to manage..."
                          className="flex-1 px-3 py-1.5 text-xs bg-slate-950/70 border border-white/15 rounded-xl text-white placeholder-slate-500"
                        />
                        <button
                          onClick={() => {
                            if (!fbNewDraftTitle.trim() && !fbNewDraftCaption.trim()) return;
                            const nextItem: FbManagedQueueItem = {
                              id: `fbq-${Date.now()}`,
                              title: fbNewDraftTitle.trim() || "Scheduled Facebook Post",
                              category: "Post / Reel",
                              caption: fbNewDraftCaption.trim() || fbNewDraftTitle.trim(),
                              scheduledFor: "Tonight 8:00 PM",
                              status: "scheduled",
                            };
                            persistFbQueue([nextItem, ...fbManagedQueue]);
                            setFbNewDraftTitle("");
                            setFbNewDraftCaption("");
                          }}
                          className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Queue</span>
                        </button>
                      </div>

                      {fbManagedQueue.length > 0 && (
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                          {fbManagedQueue.map((item) => (
                            <div
                              key={item.id}
                              className="p-3 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-bold text-white">{item.title}</span>
                                  <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-[10px] font-semibold text-blue-200">
                                    {item.category} • {item.scheduledFor}
                                  </span>
                                  <button
                                    onClick={() => {
                                      const nextStatus =
                                        item.status === "draft"
                                          ? "scheduled"
                                          : item.status === "scheduled"
                                          ? "ready"
                                          : "draft";
                                      persistFbQueue(
                                        fbManagedQueue.map((q) =>
                                          q.id === item.id ? { ...q, status: nextStatus } : q
                                        )
                                      );
                                    }}
                                    className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-bold uppercase text-emerald-200 cursor-pointer"
                                  >
                                    {item.status}
                                  </button>
                                </div>
                                <p className="text-[11px] text-slate-300 mt-1">{item.caption}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => {
                                    navigator.clipboard?.writeText(item.caption).catch(() => {});
                                    setFbCopiedId(item.id);
                                    setTimeout(() => setFbCopiedId(null), 1500);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                                >
                                  {fbCopiedId === item.id ? (
                                    <Check className="w-3 h-3 text-emerald-300" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{fbCopiedId === item.id ? "Copied" : "Copy"}</span>
                                </button>
                                {onAddManagedTask && (
                                  <button
                                    onClick={() => {
                                      onAddManagedTask(
                                        `Facebook ${item.category}: ${item.title} (${item.scheduledFor})`,
                                        "medium"
                                      );
                                      onAnnounceVoice?.(`"${item.title}" aapke Task Planner me add kar diya hai!`);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-violet-600/25 hover:bg-violet-600/40 text-violet-100 text-[11px] font-semibold cursor-pointer"
                                  >
                                    Add Task
                                  </button>
                                )}
                                <button
                                  onClick={() =>
                                    persistFbQueue(fbManagedQueue.filter((q) => q.id !== item.id))
                                  }
                                  className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/25 text-slate-400 hover:text-rose-200 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                {/* Quick Category Switcher: Songs • Reels • Movies • Live Watch */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-950/60 border border-white/10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "song", label: "🎵 Songs", query: "Latest Hindi & English Hit Songs" },
                        { id: "reels", label: "🎬 Reels", query: "Trending Viral Reels & Music Shorts" },
                        { id: "movie", label: "🎥 Movies", query: "Popular Full Hindi Action Comedy Movie" },
                        { id: "live", label: "🔴 Live Watch", query: "Trending Live Music & Viral Videos" },
                      ] as const
                    ).map((cat) => {
                      const isActive = socialMediaMode === cat.id;
                      const isRequested = requestedSocialModes.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          onClick={() => {
                            setSocialMediaMode(cat.id);
                            setSocialAutoplay(true);
                            void searchAndAutoPlaySocial(appId, cat.query, true);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            isActive
                              ? meta.accentTag
                              : isRequested
                              ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25"
                              : "bg-white/5 hover:bg-white/15 border-white/10 text-slate-200"
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Bolo: &quot;song&quot;, &quot;reels&quot;, &quot;movie&quot; ya kisi gaane/film ka naam
                  </span>
                </div>

                {/* Topic Search + Paste Direct Video/Reel Link */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void searchAndAutoPlaySocial(appId, socialQuery, true);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={socialQuery}
                      onChange={(e) => setSocialQuery(e.target.value)}
                      placeholder={`Search ${meta.label} videos, live streams & play...`}
                      className="flex-1 px-3.5 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-400"
                    />
                    <button
                      type="submit"
                      disabled={socialLoading}
                      className={`px-3.5 py-2 ${meta.accentBtn} disabled:opacity-60 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer`}
                    >
                      {socialLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Search className="w-3.5 h-3.5" />
                      )}
                      <span>Search & Play</span>
                    </button>
                  </form>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const parsed = parseDirectSocialUrl(appId, socialCustomUrl);
                      if (parsed) {
                        setSocialConnected(true);
                        setSocialResults((prev) => [
                          parsed,
                          ...prev.filter((item) => item.id !== parsed.id),
                        ]);
                        setActiveSocialItem(parsed);
                        setActiveLiveStreamId(null);
                        setSocialAutoplay(true);
                        setSocialEmbedNonce((n) => n + 1);
                        setSocialStatusNote(null);
                      } else {
                        setSocialStatusNote(`Valid ${meta.label} video/reel link paste karein to auto-play yahan chal jayega.`);
                      }
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={socialCustomUrl}
                      onChange={(e) => setSocialCustomUrl(e.target.value)}
                      placeholder={meta.pastePlaceholder}
                      className="flex-1 px-3.5 py-2 text-xs bg-white/10 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-hidden focus:border-cyan-400"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Play Link</span>
                    </button>
                  </form>
                </div>

                {socialStatusNote && (
                  <p className="text-[11px] text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 rounded-xl px-3 py-1.5">
                    {socialStatusNote}
                  </p>
                )}

                {/* Embedded Player (Official Permalink OR Live Watch Auto-Stream) */}
                {activeSocialItem ? (
                  <div className="space-y-3">
                    <div
                      className={`w-full aspect-video rounded-2xl overflow-hidden border ${meta.accentBorder} bg-black shadow-xl`}
                    >
                      <iframe
                        key={`${activeSocialItem.id}-${socialEmbedNonce}-${socialAutoplay ? "1" : "0"}`}
                        src={
                          appId === "facebook"
                            ? `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
                                activeSocialItem.videoUrl
                              )}&show_text=false&autoplay=${socialAutoplay ? 1 : 0}`
                            : appId === "tiktok"
                            ? `https://www.tiktok.com/player/v1/${activeSocialItem.id}?autoplay=${
                                socialAutoplay ? 1 : 0
                              }&loop=1&rel=0`
                            : activeSocialItem.embedUrl
                        }
                        title={activeSocialItem.title}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-white truncate">{activeSocialItem.title}</p>
                        <p className="text-[11px] text-slate-400 truncate">{activeSocialItem.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            if (socialResults.length < 2) return;
                            const prev =
                              socialResults[(activeIdx - 1 + socialResults.length) % socialResults.length];
                            setActiveSocialItem(prev);
                            setSocialAutoplay(true);
                            setSocialEmbedNonce((n) => n + 1);
                          }}
                          disabled={socialResults.length < 2}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer"
                        >
                          <SkipBack className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (socialResults.length < 2) return;
                            const next = socialResults[(activeIdx + 1) % socialResults.length];
                            setActiveSocialItem(next);
                            setSocialAutoplay(true);
                            setSocialEmbedNonce((n) => n + 1);
                          }}
                          disabled={socialResults.length < 2}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer"
                        >
                          <SkipForward className="w-4 h-4" />
                        </button>
                        <a
                          href={sanitizeNavigationUrl(activeSocialItem.videoUrl, false)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open Original</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ) : activeLiveStreamId ? (
                  <div className="space-y-3">
                    <div
                      className={`w-full aspect-video rounded-2xl overflow-hidden border ${meta.accentBorder} bg-black shadow-xl relative`}
                    >
                      <iframe
                        key={`live-${activeLiveStreamId}-${liveStreamNonce}-${socialAutoplay ? "1" : "0"}`}
                        src={`https://www.youtube.com/embed/${activeLiveStreamId}?autoplay=${
                          socialAutoplay ? 1 : 0
                        }&playsinline=1&rel=0&enablejsapi=1`}
                        title={activeLiveObj?.title || `${meta.label} Live Watch Auto-Stream`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white/5 border border-white/10">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/35 text-[10px] font-bold text-cyan-200 shrink-0">
                            Live Watch Auto-Stream
                          </span>
                          <p className="text-xs font-bold text-white truncate">
                            {activeLiveObj?.title || `${meta.label} Live Stream`}
                          </p>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          Paste any public {meta.label} video/reel link above anytime, ya seedha {meta.label} Watch/Live kholein
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            if (liveStreamVideos.length < 2) return;
                            const prev =
                              liveStreamVideos[
                                (activeLiveIdx - 1 + liveStreamVideos.length) % liveStreamVideos.length
                              ];
                            setActiveLiveStreamId(prev.videoId);
                            setSocialAutoplay(true);
                            setLiveStreamNonce((n) => n + 1);
                          }}
                          disabled={liveStreamVideos.length < 2}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer"
                          title="Previous Stream"
                        >
                          <SkipBack className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (liveStreamVideos.length < 2) return;
                            const next = liveStreamVideos[(activeLiveIdx + 1) % liveStreamVideos.length];
                            setActiveLiveStreamId(next.videoId);
                            setSocialAutoplay(true);
                            setLiveStreamNonce((n) => n + 1);
                          }}
                          disabled={liveStreamVideos.length < 2}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white cursor-pointer"
                          title="Next Stream"
                        >
                          <SkipForward className="w-4 h-4" />
                        </button>
                        <a
                          href={sanitizeNavigationUrl(
                            appId === "facebook" ? "https://www.facebook.com/watch/live/" : meta.primaryWeb,
                            false
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`px-3 py-2 rounded-xl ${meta.accentBtn} text-white text-xs font-bold flex items-center gap-1.5`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{appId === "facebook" ? "Facebook Live" : meta.label}</span>
                        </a>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <a
                        href={sanitizeNavigationUrl(meta.secondaryNative, true)}
                        target="_top"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-xs text-white font-semibold"
                      >
                        <span className="flex items-center gap-2">
                          <Video className="w-4 h-4 text-cyan-300" />
                          <span>{meta.secondaryLabel} App</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </a>
                      <a
                        href={sanitizeNavigationUrl(meta.searchWebUrl, false)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-xs text-white font-semibold"
                      >
                        <span className="flex items-center gap-2">
                          <Search className="w-4 h-4 text-emerald-300" />
                          <span>Search &quot;{socialQuery || "Trending"}&quot;</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </a>
                      <a
                        href={sanitizeNavigationUrl(meta.feedWebUrl, false)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between text-xs text-white font-semibold"
                      >
                        <span className="flex items-center gap-2">
                          <Globe className="w-4 h-4 text-purple-300" />
                          <span>{meta.feedLabel}</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className={`p-5 rounded-2xl bg-slate-950/75 border ${meta.accentBorder} space-y-4`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-2xl">
                          {meta.emoji}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">
                            {meta.label} Watch &amp; Live Connecting...
                          </h3>
                          <p className="text-xs text-slate-400">
                            Seedha {meta.label} Watch/Live connect ho raha hai — upar koi bhi public {meta.label} link paste karke yahan play karein
                          </p>
                        </div>
                      </div>
                      <a
                        href={sanitizeNavigationUrl(
                          appId === "facebook" ? "https://www.facebook.com/watch/live/" : meta.primaryWeb,
                          false
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-4 py-2.5 rounded-xl ${meta.accentBtn} text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0`}
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Auto-Play {meta.label} Live</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* Quick Auto-Play Topic Chips & Discovered / Live Stream Queue */}
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {socialResults.length > 0
                        ? `Discovered ${meta.label} Videos (${socialResults.length}) — Tap to Play`
                        : liveStreamVideos.length > 0
                        ? `Live Watch Auto-Stream Queue (${liveStreamVideos.length}) — Tap to Switch`
                        : `Quick ${meta.label} Topics:`}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {meta.presets.map((preset) => (
                        <button
                          key={preset}
                          onClick={() => void searchAndAutoPlaySocial(appId, preset, true)}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-slate-200 cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {socialResults.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {socialResults.map((item) => {
                        const isCur = activeSocialItem?.id === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveSocialItem(item);
                              setActiveLiveStreamId(null);
                              setSocialAutoplay(true);
                              setSocialEmbedNonce((n) => n + 1);
                            }}
                            className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                              isCur
                                ? meta.accentTag
                                : "bg-white/5 hover:bg-white/15 border-white/10 text-slate-200"
                            }`}
                          >
                            <Play className="w-4 h-4 shrink-0 text-cyan-300" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold truncate">{item.title}</p>
                              <p className="text-[10px] text-slate-400 truncate">{item.subtitle}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : liveStreamVideos.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                      {liveStreamVideos.map((vid) => {
                        const isCur = activeLiveStreamId === vid.videoId;
                        return (
                          <button
                            key={vid.videoId}
                            onClick={() => {
                              setActiveLiveStreamId(vid.videoId);
                              setSocialAutoplay(true);
                              setLiveStreamNonce((n) => n + 1);
                            }}
                            className={`flex items-center gap-2.5 p-2 rounded-xl text-left border transition-all cursor-pointer ${
                              isCur
                                ? meta.accentTag
                                : "bg-white/5 hover:bg-white/15 border-white/10 text-slate-200"
                            }`}
                          >
                            <img
                              src={vid.thumbnail}
                              alt={vid.title}
                              className="w-14 h-9 rounded-lg object-cover shrink-0 bg-black"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-semibold line-clamp-1">{vid.title}</p>
                              <p className="text-[10px] text-slate-400 truncate">{vid.channel} • {vid.duration}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* FILE MANAGER APP (Real Device Folder & File Browser) */}
          {appId === "filemanager" && (() => {
            const filteredFmFiles = fmFiles.filter(
              (item) =>
                !fmSearch.trim() ||
                item.name.toLowerCase().includes(fmSearch.toLowerCase()) ||
                item.path.toLowerCase().includes(fmSearch.toLowerCase())
            );
            const selectedItem = fmFiles.find((f) => f.id === fmSelectedId) || null;
            const handleSendFileImageToAI = (item: LocalFileItem) => {
              if (!onSendImageToMaya || !item.type.startsWith("image/")) return;
              const reader = new FileReader();
              reader.onload = () => {
                const res = String(reader.result || "");
                const base64 = res.split(",")[1] || "";
                if (base64) {
                  onSendImageToMaya({
                    mimeType: item.type,
                    data: base64,
                    previewUrl: res,
                  });
                  onClose();
                }
              };
              reader.readAsDataURL(item.file);
            };

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-white font-bold">
                    <FolderOpen className="w-5 h-5 text-amber-400" />
                    <span>
                      {activeCompanion === "maya"
                        ? "Maya Connected File Manager"
                        : "J.A.R.V.I.S. File Manager"}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-200">
                      {fmFiles.length} items
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleOpenDirectoryPicker}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>Open Device Folder</span>
                    </button>
                    <button
                      onClick={() => fmFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5" />
                      <span>Pick Files</span>
                    </button>
                    <a
                      href={getBestNativeDeepLink(
                        "filemanager",
                        "content://com.android.externalstorage.documents/root/primary",
                        "https://files.google.com/"
                      )}
                      target="_top"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Android Files</span>
                    </a>
                    <input
                      ref={fmFolderInputRef}
                      type="file"
                      multiple
                      // @ts-expect-error webkitdirectory is standard in Chromium/WebKit for folder selection
                      webkitdirectory=""
                      onChange={(e) => {
                        const list = Array.from(e.target.files || []);
                        if (list.length > 0) {
                          const firstRel = (list[0] as any).webkitRelativePath || "Folder";
                          const top = firstRel.split("/")[0] || "Selected Folder";
                          loadFilesIntoManager(list, top);
                        }
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                    <input
                      ref={fmFileInputRef}
                      type="file"
                      multiple
                      onChange={(e) => {
                        const list = Array.from(e.target.files || []);
                        if (list.length > 0) {
                          loadFilesIntoManager(list, `${list.length} selected file(s)`);
                        }
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Folder path + search */}
                <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center justify-between p-3 rounded-2xl bg-slate-950/70 border border-white/10">
                  <div className="text-xs text-slate-300 truncate">
                    <span className="text-slate-500 mr-1.5">Active Source:</span>
                    <strong className="text-amber-300">{fmFolderName}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-64">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={fmSearch}
                        onChange={(e) => setFmSearch(e.target.value)}
                        placeholder="Filter files by name or path..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500"
                      />
                    </div>
                    {fmFiles.length > 0 && (
                      <button
                        onClick={() => {
                          fmFiles.forEach((p) => p.url && URL.revokeObjectURL(p.url));
                          setFmFiles([]);
                          setFmFolderName("Cleared");
                          setFmSelectedId(null);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                        title="Clear file list"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {fmError && (
                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
                    {fmError}
                  </p>
                )}

                {fmFiles.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-950/60 border border-dashed border-white/15 text-center space-y-3">
                    <FolderOpen className="w-10 h-10 text-amber-400 mx-auto" />
                    <div>
                      <p className="text-sm font-bold text-white">Open Device Folder or Files</p>
                      <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                        Apne phone ya computer ke folders, photos, videos aur documents browse karein, preview dekhein, ya seedha Maya / J.A.R.V.I.S. ko analyze karne bhejein.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* File List */}
                    <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                      {filteredFmFiles.map((item) => {
                        const isImg = item.type.startsWith("image/");
                        const isVid = item.type.startsWith("video/");
                        const isAud = item.type.startsWith("audio/");
                        const Icon = isImg
                          ? FileImage
                          : isVid
                          ? FileVideo
                          : isAud
                          ? FileAudio
                          : FileText;
                        const active = fmSelectedId === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => setFmSelectedId(item.id)}
                            className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                              active
                                ? "bg-amber-500/20 border-amber-400 text-white"
                                : "bg-white/5 hover:bg-white/10 border-white/10 text-slate-200"
                            }`}
                          >
                            <Icon className="w-4 h-4 text-amber-300 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold truncate">{item.name}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {item.path} • {formatFileSize(item.size)}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Preview Pane */}
                    <div className="p-4 rounded-2xl bg-slate-950/75 border border-white/10 flex flex-col justify-between min-h-[220px]">
                      {selectedItem ? (
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs font-bold text-white truncate">{selectedItem.name}</p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {selectedItem.type} • {formatFileSize(selectedItem.size)}
                            </p>
                          </div>

                          {selectedItem.url && selectedItem.type.startsWith("image/") && (
                            <img
                              src={selectedItem.url}
                              alt={selectedItem.name}
                              className="w-full max-h-48 object-contain rounded-xl bg-black border border-white/10"
                            />
                          )}
                          {selectedItem.url && selectedItem.type.startsWith("video/") && (
                            <video
                              src={selectedItem.url}
                              controls
                              className="w-full max-h-48 rounded-xl bg-black border border-white/10"
                            />
                          )}
                          {selectedItem.url && selectedItem.type.startsWith("audio/") && (
                            <audio src={selectedItem.url} controls className="w-full" />
                          )}
                          {fmTextPreview && (
                            <pre className="p-3 rounded-xl bg-slate-900 border border-white/10 text-[11px] text-slate-300 max-h-48 overflow-auto whitespace-pre-wrap font-mono">
                              {fmTextPreview}
                            </pre>
                          )}

                          <div className="flex flex-wrap gap-2 pt-1">
                            {selectedItem.type.startsWith("image/") && onSendImageToMaya && (
                              <button
                                onClick={() => handleSendFileImageToAI(selectedItem)}
                                className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>
                                  Send to {activeCompanion === "maya" ? "Maya" : "J.A.R.V.I.S."}
                                </span>
                              </button>
                            )}
                            <a
                              href={selectedItem.url || URL.createObjectURL(selectedItem.file)}
                              download={selectedItem.name}
                              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Save / Export</span>
                            </a>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                          Preview dekhne ke liye list me se kisi file par tap karein
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
