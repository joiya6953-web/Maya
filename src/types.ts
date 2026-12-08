export type Role = "user" | "assistant" | "system";

export interface MessageImage {
  mimeType: string;
  data: string; // base64
  previewUrl: string;
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  image?: MessageImage;
  isStreaming?: boolean;
}

export interface PersonaPreset {
  id: string;
  name: string;
  subtitle: string;
  iconName: string;
  systemDirective: string;
  accentColor: string;
  greeting: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
  personaId: string;
}

export interface MemoryItem {
  id: string;
  content: string;
  category: "preference" | "goal" | "fact" | "work";
  timestamp: number;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  category?: string;
  createdAt: number;
}

export type NeuralVoiceName = "Charon" | "Puck" | "Fenrir" | "Kore" | "Zephyr";

export interface VoiceMimicProfile {
  targetName: string;
  ttsVoice: NeuralVoiceName;
  voiceDesignStyle: string;
  personaDirective: string;
  pitch: number;
  rate: number;
  detectedTraits?: string;
}

export interface MayaVoiceSettings {
  voiceURI?: string;
  neuralVoice?: NeuralVoiceName;
  voiceEngine?: "neural" | "browser";
  voiceStylePrompt?: string;
  mimicProfile?: VoiceMimicProfile | null;
  rate: number;
  pitch: number;
  autoPlaySpeech: boolean;
}

export interface DailyBriefingData {
  greeting: string;
  quote: string;
  focusAreas: string[];
  mayaTip: string;
  recommendedAction: string;
}

export type AppId =
  | "youtube"
  | "google"
  | "music"
  | "camera"
  | "weather"
  | "calculator"
  | "timer"
  | "tasks"
  | "memory"
  | "briefing"
  | "settings"
  | "maps"
  | "whatsapp"
  | "videopost"
  | "pwa"
  | "news"
  | "wikipedia"
  | "future"
  | "xray"
  | "filemanager"
  | "vn"
  | "facebook"
  | "tiktok"
  | "instagram";

export type JarvisEmotion =
  | "neutral"
  | "muskrahat"
  | "ansoo"
  | "dil"
  | "khushi"
  | "gham"
  | "romantic";

export type CompanionIdentity = "jarvis" | "maya";

export interface CompanionActivityEntry {
  id: string;
  actor: CompanionIdentity;
  observer: CompanionIdentity;
  actionType: "summon" | "speech" | "chat" | "emotion" | "tool" | "voice" | "handoff";
  summary: string;
  emotion?: JarvisEmotion;
  timestamp: number;
}

export interface LauncherApp {
  id: AppId;
  name: string;
  category: "media" | "tools" | "productivity" | "search";
  iconName: string;
  color: string;
  voiceCommands: string[];
  description: string;
  externalUrl?: string;
}
