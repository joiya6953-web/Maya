import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Video,
  Play,
  Square,
  Upload,
  Share2,
  Sparkles,
  Download,
  RotateCcw,
  MessageCircle,
  Maximize2,
  Minimize2,
  ExternalLink,
  Copy,
  Check,
  Plus,
  Trash2,
  Music,
  Scissors,
  Sliders,
  Wand2,
  Film,
  Smartphone,
  Loader2,
} from "lucide-react";
import { UNIVERSAL_PLATFORMS } from "../utils/universalWebAgent";
import { getBestNativeDeepLink, triggerNativeUri } from "../utils/nativeAppLauncher";
import { sanitizeNavigationUrl } from "../utils/safeUrl";

interface SavedVideoAccount {
  id: string;
  platformName: string;
  handle: string;
  uploadUrl: string;
}

interface VideoPostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnnounceVoice?: (text: string) => void;
  initialPlatform?: string;
  autoAction?: { id: number; mode: "auto_improve" | "auto_play" } | null;
}

type VideoFilterId = "none" | "vivid" | "warm" | "cinema" | "neon" | "noir";
type BuiltInSongId = "none" | "custom" | "romantic" | "lofi" | "acoustic" | "upbeat";

const VIDEO_FILTERS: { id: VideoFilterId; label: string; css: string }[] = [
  { id: "none", label: "Original", css: "none" },
  { id: "vivid", label: "Vivid", css: "saturate(1.45) contrast(1.08)" },
  { id: "warm", label: "Warm", css: "sepia(0.28) saturate(1.35) brightness(1.04)" },
  { id: "cinema", label: "Cinema", css: "contrast(1.25) saturate(1.1) brightness(0.95)" },
  { id: "neon", label: "Cyber", css: "hue-rotate(-14deg) saturate(1.6) contrast(1.15)" },
  { id: "noir", label: "Noir", css: "grayscale(1) contrast(1.28)" },
];

const BUILTIN_SONGS: {
  id: BuiltInSongId;
  label: string;
  bpm: number;
  notes: number[];
  bass: number[];
}[] = [
  { id: "none", label: "Original Audio", bpm: 90, notes: [], bass: [] },
  {
    id: "romantic",
    label: "Dil Se Romantic",
    bpm: 86,
    notes: [523.25, 659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 659.25],
    bass: [110.0, 110.0, 87.31, 87.31, 130.81, 130.81, 98.0, 98.0],
  },
  {
    id: "lofi",
    label: "Midnight Lofi",
    bpm: 76,
    notes: [440.0, 523.25, 587.33, 523.25, 392.0, 493.88, 523.25, 440.0],
    bass: [73.42, 73.42, 98.0, 98.0, 65.41, 65.41, 110.0, 110.0],
  },
  {
    id: "acoustic",
    label: "Sukoon Acoustic",
    bpm: 94,
    notes: [329.63, 392.0, 493.88, 659.25, 523.25, 392.0, 440.0, 587.33],
    bass: [82.41, 82.41, 65.41, 65.41, 98.0, 98.0, 73.42, 73.42],
  },
  {
    id: "upbeat",
    label: "Starlight Reels Beat",
    bpm: 112,
    notes: [523.25, 587.33, 659.25, 783.99, 698.46, 659.25, 587.33, 880.0],
    bass: [87.31, 87.31, 98.0, 98.0, 82.41, 82.41, 110.0, 110.0],
  },
];

const DIRECT_SOCIAL_TARGETS = [
  {
    id: "tiktok",
    name: "TikTok",
    emoji: "🎵",
    deepLink: "snssdk1233://",
    uploadUrl: "https://www.tiktok.com/upload",
    accent: "from-pink-600 via-rose-500 to-cyan-500",
  },
  {
    id: "youtube",
    name: "YouTube",
    emoji: "▶️",
    deepLink: "vnd.youtube://",
    uploadUrl: "https://studio.youtube.com/",
    accent: "from-red-600 to-rose-700",
  },
  {
    id: "instagram",
    name: "Instagram",
    emoji: "📸",
    deepLink: "instagram://camera",
    uploadUrl: "https://www.instagram.com/",
    accent: "from-fuchsia-600 via-pink-500 to-amber-500",
  },
  {
    id: "facebook",
    name: "Facebook",
    emoji: "📘",
    deepLink: "fb://reels",
    uploadUrl: "https://www.facebook.com/reels/create",
    accent: "from-blue-600 to-indigo-700",
  },
];

const UPLOAD_ACCOUNTS_KEY = "maya_video_accounts_v1";

export const VideoPostModal: React.FC<VideoPostModalProps> = ({
  isOpen,
  onClose,
  onAnnounceVoice,
  initialPlatform,
  autoAction = null,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordTimer, setRecordTimer] = useState(0);
  const [videoTitle, setVideoTitle] = useState("New Video Edit with J.A.R.V.I.S.");
  const [caption, setCaption] = useState(
    "Edited with music in J.A.R.V.I.S. Studio ⚡ #tiktok #youtube #instagram #reels #trending"
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [selectedPlatformId, setSelectedPlatformId] = useState<string>("tiktok");
  const [customUploadUrl, setCustomUploadUrl] = useState("");
  const [copiedReady, setCopiedReady] = useState(false);
  const [autoPlayPreview, setAutoPlayPreview] = useState(true);

  // Video Editor & Song Mixer state
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [selectedFilter, setSelectedFilter] = useState<VideoFilterId>("none");
  const [overlayText, setOverlayText] = useState<string>("");
  const [selectedSongId, setSelectedSongId] = useState<BuiltInSongId>("upbeat");
  const [customSongFile, setCustomSongFile] = useState<File | null>(null);
  const [customSongUrl, setCustomSongUrl] = useState<string | null>(null);
  const [songVolume, setSongVolume] = useState<number>(0.75);
  const [originalAudioVolume, setOriginalAudioVolume] = useState<number>(0.65);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStatus, setExportStatus] = useState<string>("");

  const [savedAccounts, setSavedAccounts] = useState<SavedVideoAccount[]>(() => {
    try {
      const raw = localStorage.getItem(UPLOAD_ACCOUNTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [newAccountHandle, setNewAccountHandle] = useState("");

  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const editedVideoElRef = useRef<HTMLVideoElement | null>(null);
  const customAudioElRef = useRef<HTMLAudioElement | null>(null);
  const synthAudioCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerIntervalRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const songInputRef = useRef<HTMLInputElement | null>(null);
  const lastAutoActionIdRef = useRef<number>(0);

  useEffect(() => {
    if (initialPlatform) {
      const lower = initialPlatform.toLowerCase();
      const matched = UNIVERSAL_PLATFORMS.find(
        (p) =>
          p.id === lower ||
          p.name.toLowerCase().includes(lower) ||
          p.keywords.some((k) => lower.includes(k))
      );
      if (matched) {
        setSelectedPlatformId(matched.id);
        setCustomUploadUrl("");
      } else if (lower.includes(".")) {
        setCustomUploadUrl(lower.startsWith("http") ? lower : `https://${lower}`);
      }
    }
  }, [initialPlatform]);

  const stopPreviewSongSynth = () => {
    if (synthIntervalRef.current !== null) {
      window.clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (synthAudioCtxRef.current) {
      try {
        synthAudioCtxRef.current.close();
      } catch {}
      synthAudioCtxRef.current = null;
    }
    if (customAudioElRef.current) {
      try {
        customAudioElRef.current.pause();
      } catch {}
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const startLiveSongPreview = () => {
    stopPreviewSongSynth();
    if (selectedSongId === "none") return;

    if (selectedSongId === "custom" && customAudioElRef.current && customSongUrl) {
      customAudioElRef.current.currentTime = 0;
      customAudioElRef.current.volume = songVolume;
      customAudioElRef.current.play().catch(() => {});
      return;
    }

    const songDef = BUILTIN_SONGS.find((s) => s.id === selectedSongId);
    if (!songDef || songDef.notes.length === 0) return;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    synthAudioCtxRef.current = ctx;
    let step = 0;
    const stepMs = Math.round((60 / songDef.bpm / 2) * 1000);

    const playStep = () => {
      if (!synthAudioCtxRef.current) return;
      const now = ctx.currentTime;
      const noteFreq = songDef.notes[step % songDef.notes.length];
      const bassFreq = songDef.bass[step % songDef.bass.length];

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(noteFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16 * songVolume, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + stepMs / 1000 + 0.02);

      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = "sine";
      bassOsc.frequency.setValueAtTime(bassFreq, now);
      bassGain.gain.setValueAtTime(0.14 * songVolume, now);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000);
      bassOsc.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + stepMs / 1000 + 0.02);

      step++;
    };

    playStep();
    synthIntervalRef.current = window.setInterval(playStep, stepMs);
  };

  const handleGenerateCaptions = () => {
    const viralCaptions = [
      "Wait till the end! Edited & scored in seconds ⚡ #tiktok #youtube #instagram #reels",
      "Aaj ka special edit with music — bataiye kaisa laga! ✨ #shorts #vlog #trending",
      "Fresh edit + custom beat 🔥 Save & share! #creator #viral #fyp",
    ];
    const picked = viralCaptions[Math.floor(Math.random() * viralCaptions.length)];
    setCaption(picked);
    onAnnounceVoice?.("Title aur viral hashtags ready kar diye hain.");
  };

  const handleAutoImproveWork = () => {
    setSelectedFilter("vivid");
    setPlaybackSpeed(1);
    if (selectedSongId === "none") {
      setSelectedSongId("upbeat");
    }
    setSongVolume(0.8);
    setOriginalAudioVolume(0.55);
    setAutoPlayPreview(true);
    handleGenerateCaptions();
    setExportStatus("Auto-Improved: Vivid color boost + Song mix + Viral hashtags applied!");
    if (editedVideoElRef.current) {
      editedVideoElRef.current.play().catch(() => {});
      startLiveSongPreview();
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      stopPreviewSongSynth();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      stopPreviewSongSynth();
    }
  }, [isOpen]);

  // Apply playback speed and original audio volume to preview video element
  useEffect(() => {
    const vid = editedVideoElRef.current;
    if (!vid) return;
    vid.playbackRate = playbackSpeed;
    vid.volume = originalAudioVolume;
    if (autoPlayPreview && recordedVideoUrl) {
      vid.play().catch(() => {});
    }
  }, [playbackSpeed, originalAudioVolume, recordedVideoUrl, autoPlayPreview]);

  useEffect(() => {
    if (!isOpen || !autoAction) return;
    if (autoAction.id === lastAutoActionIdRef.current) return;
    lastAutoActionIdRef.current = autoAction.id;
    setAutoPlayPreview(true);
    if (autoAction.mode === "auto_improve") {
      handleAutoImproveWork();
    } else if (editedVideoElRef.current) {
      editedVideoElRef.current.play().catch(() => {});
      startLiveSongPreview();
    }
  }, [isOpen, autoAction]);

  if (!isOpen) return null;

  const activePlatform =
    UNIVERSAL_PLATFORMS.find((p) => p.id === selectedPlatformId) || UNIVERSAL_PLATFORMS[0];
  const targetUploadHref = customUploadUrl.trim()
    ? customUploadUrl.trim().startsWith("http")
      ? customUploadUrl.trim()
      : `https://${customUploadUrl.trim()}`
    : activePlatform.uploadUrl;

  const activeFilterCss = VIDEO_FILTERS.find((f) => f.id === selectedFilter)?.css || "none";

  const startCamera = async () => {
    try {
      stopCamera();
      stopPreviewSongSynth();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play().catch(() => {});
      }
      setCameraActive(true);
      setRecordedVideoUrl(null);
      setExportStatus("");
    } catch (err) {
      console.warn("Could not access camera for video recording", err);
    }
  };

  const handleStartRecording = () => {
    if (!streamRef.current) return;
    recordedChunksRef.current = [];

    const recorder = new MediaRecorder(streamRef.current);
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      setRecordedBlob(blob);
      setRecordedVideoUrl(url);
      setTrimStart(0);
      setTrimEnd(0);
      stopCamera();
      onAnnounceVoice?.(
        "Video record ho gayi hai! Ab video edit karein, song add karein aur TikTok, YouTube ya Instagram par direct post karein."
      );
    };

    recorder.start();
    setIsRecording(true);
    setRecordTimer(0);

    timerIntervalRef.current = setInterval(() => {
      setRecordTimer((prev) => prev + 1);
    }, 1000);
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerIntervalRef.current);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setRecordedBlob(file);
    setRecordedVideoUrl(url);
    setTrimStart(0);
    setTrimEnd(0);
    setExportStatus("");
    stopCamera();
    onAnnounceVoice?.(`${file.name} edit aur song mixing ke liye load ho gayi hai.`);
    e.target.value = "";
  };

  const handleSongFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customSongUrl) URL.revokeObjectURL(customSongUrl);
    const url = URL.createObjectURL(file);
    setCustomSongFile(file);
    setCustomSongUrl(url);
    setSelectedSongId("custom");
    setExportStatus(`Song selected: ${file.name}`);
    e.target.value = "";
  };

  // Real offscreen Canvas + Web Audio Song Mixer -> Render Edited Video File
  const handleRenderEditedVideo = async () => {
    if (!recordedVideoUrl) {
      onAnnounceVoice?.("Pehle koi video record ya gallery se select kijiye.");
      return;
    }
    if (isExporting) return;

    stopPreviewSongSynth();
    setIsExporting(true);
    setExportProgress(5);
    setExportStatus("Rendering edits & mixing song into video...");

    let audioCtx: AudioContext | null = null;
    let synthRenderTimer: number | null = null;
    let songSourceNode: AudioBufferSourceNode | null = null;

    try {
      const sourceVideo = document.createElement("video");
      sourceVideo.src = recordedVideoUrl;
      sourceVideo.crossOrigin = "anonymous";
      sourceVideo.playsInline = true;
      sourceVideo.muted = true; // audio routed or handled cleanly without feedback

      await new Promise<void>((resolve, reject) => {
        sourceVideo.onloadedmetadata = () => resolve();
        sourceVideo.onerror = () => reject(new Error("Could not load video metadata"));
      });

      const fullDuration = Number.isFinite(sourceVideo.duration) && sourceVideo.duration > 0
        ? sourceVideo.duration
        : 8;
      const startSec = Math.max(0, Math.min(trimStart, Math.max(0, fullDuration - 0.5)));
      const endSec =
        trimEnd > startSec && trimEnd <= fullDuration ? trimEnd : fullDuration;
      const clipDuration = Math.max(0.5, endSec - startSec);

      const width = Math.min(1280, sourceVideo.videoWidth || 720);
      const height = Math.min(720, sourceVideo.videoHeight || 480);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) throw new Error("Canvas unavailable");

      const canvasStream = canvas.captureStream(30);
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      if (AudioCtx) {
        audioCtx = new AudioCtx();
        const dest = audioCtx.createMediaStreamDestination();

        // Mix custom uploaded audio file if selected
        if (selectedSongId === "custom" && customSongFile) {
          try {
            const buf = await customSongFile.arrayBuffer();
            const decoded = await audioCtx.decodeAudioData(buf);
            songSourceNode = audioCtx.createBufferSource();
            songSourceNode.buffer = decoded;
            songSourceNode.loop = true;
            const songGain = audioCtx.createGain();
            songGain.gain.value = songVolume;
            songSourceNode.connect(songGain);
            songGain.connect(dest);
            songSourceNode.start(0);
          } catch {
            // ignore decode failure cleanly
          }
        } else if (selectedSongId !== "none") {
          const songDef = BUILTIN_SONGS.find((s) => s.id === selectedSongId);
          if (songDef && songDef.notes.length > 0 && audioCtx) {
            const actx = audioCtx;
            let step = 0;
            const stepMs = Math.round((60 / songDef.bpm / 2) * 1000);
            const scheduleStep = () => {
              const now = actx.currentTime;
              const noteFreq = songDef.notes[step % songDef.notes.length];
              const bassFreq = songDef.bass[step % songDef.bass.length];

              const o1 = actx.createOscillator();
              const g1 = actx.createGain();
              o1.type = "triangle";
              o1.frequency.setValueAtTime(noteFreq, now);
              g1.gain.setValueAtTime(0.001, now);
              g1.gain.linearRampToValueAtTime(0.22 * songVolume, now + 0.03);
              g1.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000);
              o1.connect(g1);
              g1.connect(dest);
              o1.start(now);
              o1.stop(now + stepMs / 1000 + 0.02);

              const o2 = actx.createOscillator();
              const g2 = actx.createGain();
              o2.type = "sine";
              o2.frequency.setValueAtTime(bassFreq, now);
              g2.gain.setValueAtTime(0.18 * songVolume, now);
              g2.gain.exponentialRampToValueAtTime(0.001, now + stepMs / 1000);
              o2.connect(g2);
              g2.connect(dest);
              o2.start(now);
              o2.stop(now + stepMs / 1000 + 0.02);

              step++;
            };
            scheduleStep();
            synthRenderTimer = window.setInterval(scheduleStep, stepMs);
          }
        }

        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          combinedTracks.push(...audioTracks);
        }
      }

      const mixedStream = new MediaStream(combinedTracks);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";
      const exporter = new MediaRecorder(mixedStream, { mimeType });
      const chunks: Blob[] = [];
      exporter.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const exportedBlob: Blob = await new Promise((resolve) => {
        exporter.onstop = () => {
          resolve(new Blob(chunks, { type: "video/webm" }));
        };

        sourceVideo.currentTime = startSec;
        sourceVideo.playbackRate = playbackSpeed;

        sourceVideo.onseeked = () => {
          sourceVideo.onseeked = null;
          exporter.start(150);
          sourceVideo.play().catch(() => {});

          const drawFrame = () => {
            if (sourceVideo.ended || sourceVideo.currentTime >= endSec) {
              try {
                sourceVideo.pause();
                exporter.stop();
              } catch {}
              return;
            }
            ctx2d.filter = activeFilterCss;
            ctx2d.drawImage(sourceVideo, 0, 0, width, height);
            ctx2d.filter = "none";

            if (overlayText.trim()) {
              ctx2d.save();
              ctx2d.font = `bold ${Math.max(18, Math.round(height * 0.045))}px sans-serif`;
              ctx2d.textAlign = "center";
              ctx2d.fillStyle = "rgba(0,0,0,0.55)";
              const textW = ctx2d.measureText(overlayText.trim()).width + 28;
              ctx2d.fillRect((width - textW) / 2, height - 56, textW, 38);
              ctx2d.fillStyle = "#ffffff";
              ctx2d.fillText(overlayText.trim(), width / 2, height - 30);
              ctx2d.restore();
            }

            const pct = Math.min(
              99,
              Math.max(5, Math.round(((sourceVideo.currentTime - startSec) / clipDuration) * 100))
            );
            setExportProgress(pct);
            requestAnimationFrame(drawFrame);
          };

          requestAnimationFrame(drawFrame);
        };
      });

      const editedUrl = URL.createObjectURL(exportedBlob);
      setRecordedBlob(exportedBlob);
      setRecordedVideoUrl(editedUrl);
      setTrimStart(0);
      setTrimEnd(0);
      setSelectedFilter("none");
      setPlaybackSpeed(1);
      setExportProgress(100);
      setExportStatus("Edited video with mixed song is ready to post!");
      onAnnounceVoice?.(
        "Video edit aur song mix complete ho gaya! Ab seedha TikTok, YouTube ya Instagram par post kar sakte hain."
      );
    } catch (err) {
      console.error("Video export failed:", err);
      setExportStatus("Edit export preview failed — original clip stays loaded.");
    } finally {
      if (synthRenderTimer !== null) window.clearInterval(synthRenderTimer);
      if (songSourceNode) {
        try {
          songSourceNode.stop();
        } catch {}
      }
      if (audioCtx) {
        try {
          audioCtx.close();
        } catch {}
      }
      setIsExporting(false);
    }
  };

  const copyMetadataToClipboard = () => {
    const bundle = `${videoTitle}\n\n${caption}`;
    navigator.clipboard?.writeText(bundle).catch(() => {});
    setCopiedReady(true);
    window.setTimeout(() => setCopiedReady(false), 2000);
  };

  const handleDirectPlatformPost = async (
    platformId: string,
    platformName: string,
    deepLink: string,
    uploadUrl: string
  ) => {
    copyMetadataToClipboard();
    if (recordedBlob && navigator.share) {
      try {
        const ext = recordedBlob.type.includes("webm") ? "webm" : "mp4";
        const file = new File([recordedBlob], `jarvis_edited_video.${ext}`, {
          type: recordedBlob.type || "video/webm",
        });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: videoTitle,
            text: caption,
            files: [file],
          });
          onAnnounceVoice?.(`${platformName} ke liye video share sheet open kar di hai!`);
          return;
        }
      } catch {
        // user cancelled share or browser disallows file share -> fall through to native intent
      }
    }
    const nativeHref = getBestNativeDeepLink(platformId, deepLink, uploadUrl);
    triggerNativeUri(nativeHref);
    onAnnounceVoice?.(
      `${platformName} upload page aur native app connect kar diya hai, title aur caption copy ho gaya!`
    );
  };

  const handleAddSavedAccount = () => {
    if (!newAccountHandle.trim()) return;
    const item: SavedVideoAccount = {
      id: "acc-" + Date.now(),
      platformName: customUploadUrl.trim() || activePlatform.name,
      handle: newAccountHandle.trim(),
      uploadUrl: targetUploadHref,
    };
    const next = [item, ...savedAccounts].slice(0, 10);
    setSavedAccounts(next);
    setNewAccountHandle("");
    try {
      localStorage.setItem(UPLOAD_ACCOUNTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleDeleteSavedAccount = (id: string) => {
    const next = savedAccounts.filter((a) => a.id !== id);
    setSavedAccounts(next);
    try {
      localStorage.setItem(UPLOAD_ACCOUNTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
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
            : "max-w-4xl max-h-[92vh] rounded-3xl border border-purple-500/30"
        } bg-slate-900 shadow-[0_0_50px_rgba(168,85,247,0.25)] overflow-hidden flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-purple-500/20 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-400/40 p-2 flex items-center justify-center text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  Video Edit, Song Mix & Direct Post Studio
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  TIKTOK • YOUTUBE • INSTAGRAM
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Video trim aur filter karein, song mix karein, export karein aur seedha TikTok, YouTube & Instagram par post karein
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href={getBestNativeDeepLink("vn", "vn://", "https://www.vlognow.me/")}
              target="_top"
              rel="noopener noreferrer"
              className="hidden sm:flex px-3 py-1.5 rounded-xl bg-violet-600/25 hover:bg-violet-600/40 border border-violet-400/40 text-violet-200 text-xs font-semibold items-center gap-1.5"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Open VN Editor</span>
            </a>
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Full Screen Open"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                stopCamera();
                stopPreviewSongSynth();
                onClose();
              }}
              className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Direct 1-Tap Post Bar: TikTok, YouTube, Instagram */}
          <div className="p-4 rounded-2xl bg-slate-950/75 border border-purple-500/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-purple-300">
                Direct Social Post Targets (1-Tap Share / Studio Launch):
              </span>
              <span className="text-[11px] text-emerald-300">Title + Caption Auto-Copied</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {DIRECT_SOCIAL_TARGETS.map((soc) => (
                <div
                  key={soc.id}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                    selectedPlatformId === soc.id
                      ? "bg-purple-600/20 border-purple-400"
                      : "bg-slate-900 border-white/10"
                  }`}
                >
                  <button
                    onClick={() => {
                      setSelectedPlatformId(soc.id);
                      setCustomUploadUrl("");
                      void handleDirectPlatformPost(
                        soc.id,
                        soc.name,
                        soc.deepLink,
                        soc.uploadUrl
                      );
                    }}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl bg-linear-to-tr ${soc.accent} flex items-center justify-center text-base shrink-0`}
                    >
                      {soc.emoji}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        Post to {soc.name}
                      </div>
                      <div className="text-[10px] text-cyan-300">Share Sheet / App</div>
                    </div>
                  </button>

                  <a
                    href={sanitizeNavigationUrl(soc.uploadUrl, false)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={copyMetadataToClipboard}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 shrink-0"
                    title={`Open ${soc.name} Web Upload`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ))}
            </div>

            {/* Extra Platforms + Custom Account */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {UNIVERSAL_PLATFORMS.filter((p) =>
                ["tiktok", "youtube", "instagram", "facebook", "twitter", "telegram", "vn"].includes(p.id)
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedPlatformId(p.id);
                    setCustomUploadUrl("");
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                    !customUploadUrl && selectedPlatformId === p.id
                      ? "bg-purple-600 text-white border-purple-400"
                      : "bg-slate-900 text-slate-300 border-white/10 hover:border-purple-400/50"
                  }`}
                >
                  <span>{p.emoji}</span>
                  <span>{p.name}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customUploadUrl}
                onChange={(e) => setCustomUploadUrl(e.target.value)}
                placeholder="Custom upload link (e.g. studio.youtube.com)"
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newAccountHandle}
                  onChange={(e) => setNewAccountHandle(e.target.value)}
                  placeholder="Save handle (e.g. @my_reels)"
                  className="flex-1 px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500"
                />
                <button
                  onClick={handleAddSavedAccount}
                  className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {savedAccounts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {savedAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-purple-500/30 text-[11px] text-purple-200"
                  >
                    <a
                      href={sanitizeNavigationUrl(acc.uploadUrl, false)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={copyMetadataToClipboard}
                      className="font-semibold hover:underline"
                    >
                      {acc.platformName}: {acc.handle}
                    </a>
                    <button
                      onClick={() => handleDeleteSavedAccount(acc.id)}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Video Viewfinder / Live Edited Playback Screen */}
          <div className="relative w-full h-64 bg-slate-950 rounded-2xl overflow-hidden border border-purple-500/30 flex items-center justify-center shadow-inner">
            {cameraActive ? (
              <>
                <video
                  ref={videoPreviewRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                {isRecording && (
                  <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-rose-600/90 text-white text-xs font-mono font-bold flex items-center gap-2 animate-pulse shadow-md">
                    <span className="w-2 h-2 rounded-full bg-white" />
                    <span>REC {formatTimer(recordTimer)}</span>
                  </div>
                )}
              </>
            ) : recordedVideoUrl ? (
              <>
                <video
                  ref={editedVideoElRef}
                  src={recordedVideoUrl}
                  autoPlay={autoPlayPreview}
                  playsInline
                  controls
                  style={{ filter: activeFilterCss }}
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration || 0;
                    setVideoDuration(dur);
                    setTrimStart(0);
                    setTrimEnd(Number(dur.toFixed(1)));
                    if (autoPlayPreview) {
                      e.currentTarget.play().catch(() => {});
                      startLiveSongPreview();
                    }
                  }}
                  onPlay={() => startLiveSongPreview()}
                  onPause={() => stopPreviewSongSynth()}
                  onEnded={() => stopPreviewSongSynth()}
                  className="w-full h-full object-contain bg-black"
                />
                {overlayText.trim() && (
                  <div className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-black/65 text-white text-xs font-bold shadow">
                    {overlayText}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center space-y-3 p-4">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center mx-auto shadow-md">
                  <Video className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Record or Select Video to Edit</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Camera se record karein ya phone gallery se video pick karke song add karein
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-1">
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Open Camera</span>
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Pick Video File</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>
            )}
          </div>

          {customSongUrl && (
            <audio ref={customAudioElRef} src={customSongUrl} loop className="hidden" />
          )}

          {cameraActive && (
            <div className="flex justify-center gap-3">
              {!isRecording ? (
                <button
                  onClick={handleStartRecording}
                  className="px-6 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  <span>Start Recording</span>
                </button>
              ) : (
                <button
                  onClick={handleStopRecording}
                  className="px-6 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white border border-rose-500 text-xs font-bold shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                  <span>Stop & Edit Video</span>
                </button>
              )}
              <button
                onClick={stopCamera}
                className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {recordedVideoUrl && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={startCamera}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-white/10 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-white/10 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Replace Video</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              {recordedBlob && (
                <a
                  href={recordedVideoUrl}
                  download={`jarvis_edited_video.${recordedBlob.type.includes("webm") ? "webm" : "mp4"}`}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 text-xs font-semibold border border-purple-500/30 transition-colors flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Edited Video</span>
                </a>
              )}
            </div>
          )}

          {/* Direct Video Editor & Song Mixer Controls */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-cyan-500/25 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                <span>Video Editor & Add Song Studio</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setAutoPlayPreview((p) => !p)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                    autoPlayPreview
                      ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                      : "bg-slate-900 border-white/15 text-slate-300"
                  }`}
                >
                  Auto-Play: {autoPlayPreview ? "ON" : "OFF"}
                </button>
                <button
                  onClick={handleAutoImproveWork}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto-Improve Edit</span>
                </button>
                <button
                  onClick={handleRenderEditedVideo}
                  disabled={!recordedVideoUrl || isExporting}
                  className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition-all"
                >
                  {isExporting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isExporting
                      ? `Rendering ${exportProgress}%...`
                      : "Render Video + Song"}
                  </span>
                </button>
              </div>
            </div>

            {exportStatus && (
              <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3 py-1.5">
                {exportStatus}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Trim, Speed, Filter & Overlay */}
              <div className="space-y-3 p-3 rounded-xl bg-slate-900/75 border border-white/10">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Scissors className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Trim, Speed, Filter & Text</span>
                </div>

                {videoDuration > 0 && (
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <label className="space-y-1 text-slate-300">
                      <span>Start: {trimStart.toFixed(1)}s</span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, videoDuration - 0.5)}
                        step={0.1}
                        value={trimStart}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setTrimStart(v);
                          if (editedVideoElRef.current) editedVideoElRef.current.currentTime = v;
                        }}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                    <label className="space-y-1 text-slate-300">
                      <span>End: {(trimEnd || videoDuration).toFixed(1)}s</span>
                      <input
                        type="range"
                        min={Math.min(videoDuration, trimStart + 0.5)}
                        max={videoDuration}
                        step={0.1}
                        value={trimEnd || videoDuration}
                        onChange={(e) => setTrimEnd(parseFloat(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 mr-1">Speed:</span>
                  {[0.75, 1, 1.25, 1.5].map((spd) => (
                    <button
                      key={spd}
                      onClick={() => setPlaybackSpeed(spd)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                        playbackSpeed === spd
                          ? "bg-cyan-500 text-slate-950 border-cyan-400"
                          : "bg-white/5 text-slate-300 border-white/10"
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {VIDEO_FILTERS.map((flt) => (
                    <button
                      key={flt.id}
                      onClick={() => setSelectedFilter(flt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                        selectedFilter === flt.id
                          ? "bg-purple-600 text-white border-purple-400"
                          : "bg-white/5 text-slate-300 border-white/10"
                      }`}
                    >
                      {flt.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="Optional watermark / caption overlay on video..."
                  className="w-full px-3 py-1.5 text-xs bg-slate-950 border border-white/15 rounded-xl text-white placeholder-slate-500"
                />
              </div>

              {/* Add Song / Audio Mixer */}
              <div className="space-y-3 p-3 rounded-xl bg-slate-900/75 border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Music className="w-3.5 h-3.5 text-pink-400" />
                    <span>Add Song / Audio Track</span>
                  </div>
                  <button
                    onClick={() => songInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-pink-500/20 hover:bg-pink-500/35 border border-pink-400/40 text-pink-200 text-[11px] font-semibold cursor-pointer"
                  >
                    {customSongFile ? "Change Audio" : "+ Pick Song File"}
                  </button>
                  <input
                    ref={songInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleSongFilePick}
                    className="hidden"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {BUILTIN_SONGS.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSongId(s.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                        selectedSongId === s.id
                          ? "bg-pink-600 text-white border-pink-400"
                          : "bg-white/5 text-slate-300 border-white/10"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                  {customSongFile && (
                    <button
                      onClick={() => setSelectedSongId("custom")}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border truncate max-w-[160px] ${
                        selectedSongId === "custom"
                          ? "bg-pink-600 text-white border-pink-400"
                          : "bg-white/5 text-slate-300 border-white/10"
                      }`}
                    >
                      🎵 {customSongFile.name}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <label className="space-y-1 text-slate-300">
                    <span>Song Volume: {Math.round(songVolume * 100)}%</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={songVolume}
                      onChange={(e) => setSongVolume(parseFloat(e.target.value))}
                      className="w-full accent-pink-400"
                    />
                  </label>
                  <label className="space-y-1 text-slate-300">
                    <span>Clip Audio: {Math.round(originalAudioVolume * 100)}%</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={originalAudioVolume}
                      onChange={(e) => setOriginalAudioVolume(parseFloat(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={startLiveSongPreview}
                    disabled={selectedSongId === "none"}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Preview Song
                  </button>
                  <button
                    onClick={stopPreviewSongSynth}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 text-[11px] cursor-pointer"
                  >
                    Stop Song Preview
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Title, Caption & Direct Multi-Account Upload Buttons */}
          <div className="space-y-2.5 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Title, Caption & Hashtags:</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={copyMetadataToClipboard}
                  className="text-[11px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer font-semibold"
                >
                  {copiedReady ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedReady ? "Copied!" : "Copy All"}</span>
                </button>
                <button
                  onClick={handleGenerateCaptions}
                  className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer font-semibold"
                >
                  <span>Auto Caption</span>
                </button>
              </div>
            </div>

            <input
              type="text"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
              placeholder="Video Title..."
              className="w-full px-4 py-2 text-xs bg-slate-950 border border-purple-500/30 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-purple-400"
            />

            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption & hashtags for your video..."
              className="w-full px-4 py-2 text-xs bg-slate-950 border border-purple-500/30 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-purple-400 resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <button
                onClick={() =>
                  void handleDirectPlatformPost(
                    activePlatform.id,
                    activePlatform.name,
                    activePlatform.nativeUri,
                    targetUploadHref
                  )
                }
                className="py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                <span>Direct Share Video</span>
              </button>

              <a
                href={sanitizeNavigationUrl(targetUploadHref, false)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  copyMetadataToClipboard();
                  onAnnounceVoice?.(
                    `${customUploadUrl ? "Custom website" : activePlatform.name} upload page open kar diya hai aur aapka title aur caption copy ho gaya hai!`
                  );
                }}
                className="py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Smartphone className="w-4 h-4" />
                <span>Open {customUploadUrl ? "Upload Page" : `${activePlatform.name} Studio`}</span>
              </a>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${videoTitle}\n${caption}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Post</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
