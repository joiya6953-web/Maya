import { isAndroidDevice, triggerNativeUri } from "./nativeAppLauncher";
import { sanitizeNavigationUrl } from "./safeUrl";

export type AndroidAvailabilityStatus =
  | "installed"
  | "unavailable"
  | "web-fallback"
  | "unknown";

export type AndroidLaunchErrorCode =
  | "APP_UNAVAILABLE"
  | "INTENT_BLOCKED"
  | "INVALID_TARGET"
  | "APP_DISABLED_BY_USER"
  | "LAUNCH_FAILED";

export interface AndroidCompatibleApp {
  id: string;
  name: string;
  packageName: string;
  altPackages?: string[];
  category: "Communication" | "Browser" | "Media" | "Social" | "System" | "Navigation" | "Productivity";
  coreRequired?: boolean;
  intentScheme: string;
  androidAction?: string;
  appLinkHost?: string;
  webFallbackUrl: string;
  aliases: string[]; // English + Roman Urdu + Urdu script
  supportsQuery?: boolean;
  description: string;
}

export interface AndroidWorkflowStep {
  id: string;
  appId: string;
  actionNote?: string;
  delaySeconds: number;
}

export interface AndroidMultiAppWorkflow {
  id: string;
  name: string;
  description: string;
  steps: AndroidWorkflowStep[];
  createdAt: number;
  lastRunAt?: number;
}

export interface AndroidLaunchResult {
  ok: boolean;
  app?: AndroidCompatibleApp;
  method: "native-bridge" | "android-intent" | "deep-link" | "web-fallback" | "none";
  intentUri?: string;
  availability: AndroidAvailabilityStatus;
  errorCode?: AndroidLaunchErrorCode;
  errorMessage?: string;
}

declare global {
  interface Window {
    MayaAndroidBridge?: {
      isAppInstalled?: (packageName: string) => boolean;
      launchApp?: (packageName: string, actionUri?: string) => boolean | string;
      launchIntentUri?: (intentUri: string) => boolean | string;
      discoverCompatibleApps?: (packageListJson: string) => string;
    };
  }
}

export const ANDROID_COMPATIBLE_APPS: AndroidCompatibleApp[] = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    packageName: "com.whatsapp",
    altPackages: ["com.whatsapp.w4b"],
    category: "Communication",
    coreRequired: true,
    intentScheme: "whatsapp://app",
    appLinkHost: "wa.me/",
    webFallbackUrl: "https://web.whatsapp.com",
    aliases: ["whatsapp", "whats app", "wa", "واٹس ایپ", "واٹساپ", "وٹس ایپ"],
    supportsQuery: true,
    description: "Direct chats, messages & calls via WhatsApp Intent",
  },
  {
    id: "chrome",
    name: "Chrome",
    packageName: "com.android.chrome",
    category: "Browser",
    coreRequired: true,
    intentScheme: "googlechrome://",
    appLinkHost: "www.google.com/",
    webFallbackUrl: "https://www.google.com",
    aliases: ["chrome", "google chrome", "browser", "کروم", "گوگل کروم", "براؤزر"],
    supportsQuery: true,
    description: "Browse websites or run web searches in Google Chrome",
  },
  {
    id: "youtube",
    name: "YouTube",
    packageName: "com.google.android.youtube",
    category: "Media",
    coreRequired: true,
    intentScheme: "vnd.youtube://",
    appLinkHost: "www.youtube.com/",
    webFallbackUrl: "https://www.youtube.com",
    aliases: ["youtube", "yt", "یوٹیوب", "ویڈیو"],
    supportsQuery: true,
    description: "Watch videos or search channels directly in YouTube",
  },
  {
    id: "instagram",
    name: "Instagram",
    packageName: "com.instagram.android",
    category: "Social",
    coreRequired: true,
    intentScheme: "instagram://app",
    appLinkHost: "www.instagram.com/",
    webFallbackUrl: "https://www.instagram.com",
    aliases: ["instagram", "insta", "ig", "انسٹاگرام", "انسٹا"],
    description: "Open Instagram feed, reels or camera intent",
  },
  {
    id: "facebook",
    name: "Facebook",
    packageName: "com.facebook.katana",
    altPackages: ["com.facebook.lite"],
    category: "Social",
    coreRequired: true,
    intentScheme: "fb://feed",
    appLinkHost: "www.facebook.com/",
    webFallbackUrl: "https://www.facebook.com",
    aliases: ["facebook", "fb", "فیس بک", "فیسبک"],
    description: "Launch Facebook feed & social updates",
  },
  {
    id: "tiktok",
    name: "TikTok",
    packageName: "com.zhiliaoapp.musically",
    altPackages: ["com.ss.android.ugc.trill"],
    category: "Social",
    coreRequired: true,
    intentScheme: "snssdk1233://",
    appLinkHost: "www.tiktok.com/",
    webFallbackUrl: "https://www.tiktok.com",
    aliases: ["tiktok", "tik tok", "ٹک ٹاک", "ٹکٹاک"],
    description: "Open TikTok feed & creator studio",
  },
  {
    id: "gallery",
    name: "Gallery",
    packageName: "com.google.android.apps.photos",
    altPackages: ["com.sec.android.gallery3d", "com.miui.gallery", "com.coloros.gallery3d"],
    category: "System",
    coreRequired: true,
    intentScheme: "content://media/internal/images/media",
    androidAction: "android.intent.action.VIEW",
    webFallbackUrl: "https://photos.google.com",
    aliases: ["gallery", "photos", "google photos", "گیلری", "تصاویر", "فوٹوز", "tasveer"],
    description: "Open device Gallery / Photos viewer via Android media Intent",
  },
  {
    id: "settings",
    name: "Settings",
    packageName: "com.android.settings",
    category: "System",
    coreRequired: true,
    intentScheme: "app-settings:",
    androidAction: "android.settings.SETTINGS",
    webFallbackUrl: "https://support.google.com/android",
    aliases: ["settings", "device settings", "phone settings", "سیٹنگز", "سیٹنگ", "تنظیمات"],
    description: "Open Android System Settings safely without privilege escalation",
  },
  {
    id: "maps",
    name: "Google Maps",
    packageName: "com.google.android.apps.maps",
    category: "Navigation",
    coreRequired: true,
    intentScheme: "geo:0,0?q=",
    appLinkHost: "maps.google.com/",
    webFallbackUrl: "https://www.google.com/maps",
    aliases: ["google maps", "maps", "map", "navigation", "میپس", "گوگل میپس", "نقشہ", "راستہ", "rasta"],
    supportsQuery: true,
    description: "Launch navigation or place lookup in Google Maps",
  },
  {
    id: "vn",
    name: "VN Video Editor",
    packageName: "com.frontrow.vlog",
    category: "Media",
    coreRequired: true,
    intentScheme: "vn://",
    webFallbackUrl: "https://www.vlognow.me/",
    aliases: ["vn", "vn editor", "vn video editor", "vn app", "vlognow", "وی این"],
    description: "Direct connection with VN Video Editor for reels & video editing",
  },
  {
    id: "filemanager",
    name: "File Manager",
    packageName: "com.google.android.apps.nbu.files",
    altPackages: [
      "com.android.documentsui",
      "com.sec.android.app.myfiles",
      "com.mi.android.globalFileexplorer",
      "com.coloros.filemanager",
    ],
    category: "System",
    coreRequired: true,
    intentScheme: "content://com.android.externalstorage.documents/root/primary",
    androidAction: "android.intent.action.VIEW",
    webFallbackUrl: "https://files.google.com/",
    aliases: ["file manager", "filemanager", "files", "my files", "file explorer", "storage", "فائل منیجر"],
    description: "Browse device folders, media, downloads & Android storage directly",
  },
  // Compatible Extended Android Ecosystem Apps
  {
    id: "telegram",
    name: "Telegram",
    packageName: "org.telegram.messenger",
    category: "Communication",
    intentScheme: "tg://resolve",
    webFallbackUrl: "https://web.telegram.org",
    aliases: ["telegram", "tg", "ٹیلیگرام"],
    description: "Messaging & channels via Telegram",
  },
  {
    id: "spotify",
    name: "Spotify",
    packageName: "com.spotify.music",
    category: "Media",
    intentScheme: "spotify://",
    appLinkHost: "open.spotify.com/",
    webFallbackUrl: "https://open.spotify.com",
    aliases: ["spotify", "اسپاٹیفائی", "موسیقی"],
    supportsQuery: true,
    description: "Play music & podcasts in Spotify",
  },
  {
    id: "gmail",
    name: "Gmail",
    packageName: "com.google.android.gm",
    category: "Productivity",
    intentScheme: "mailto:",
    webFallbackUrl: "https://mail.google.com",
    aliases: ["gmail", "email", "mail", "جی میل", "ای میل"],
    description: "Open Gmail inbox & compose intent",
  },
  {
    id: "dialer",
    name: "Phone Dialer",
    packageName: "com.google.android.dialer",
    category: "System",
    intentScheme: "tel:",
    webFallbackUrl: "tel:",
    aliases: ["phone", "dialer", "call", "فون", "کال"],
    supportsQuery: true,
    description: "Open Android Dialer (no silent calling without user action)",
  },
  {
    id: "messages",
    name: "Messages (SMS)",
    packageName: "com.google.android.apps.messaging",
    category: "Communication",
    intentScheme: "sms:",
    webFallbackUrl: "sms:",
    aliases: ["messages", "sms", "text", "میسجز", "پیغام"],
    supportsQuery: true,
    description: "Open standard SMS composer intent",
  },
  {
    id: "calendar",
    name: "Google Calendar",
    packageName: "com.google.android.calendar",
    category: "Productivity",
    intentScheme: "content://com.android.calendar/time/",
    webFallbackUrl: "https://calendar.google.com",
    aliases: ["calendar", "کیلنڈر", "شیڈول"],
    description: "View upcoming calendar events",
  },
  {
    id: "clock",
    name: "Clock & Alarm",
    packageName: "com.google.android.deskclock",
    category: "System",
    intentScheme: "clock://",
    androidAction: "android.intent.action.SHOW_ALARMS",
    webFallbackUrl: "https://time.is",
    aliases: ["clock", "alarm", "گھڑی", "الارم"],
    description: "Open device Clock & Alarms",
  },
  {
    id: "x",
    name: "X (Twitter)",
    packageName: "com.twitter.android",
    category: "Social",
    intentScheme: "twitter://",
    appLinkHost: "x.com/",
    webFallbackUrl: "https://x.com",
    aliases: ["twitter", "x", "ٹویٹر"],
    description: "Launch X social feed",
  },
  {
    id: "snapchat",
    name: "Snapchat",
    packageName: "com.snapchat.android",
    category: "Social",
    intentScheme: "snapchat://",
    appLinkHost: "www.snapchat.com/",
    webFallbackUrl: "https://web.snapchat.com",
    aliases: ["snapchat", "snap", "اسنیپ چیٹ"],
    description: "Open Snapchat camera & chats",
  },
];

const SELECTED_APPS_KEY = "maya_android_selected_apps_v1";
const AVAILABILITY_CACHE_KEY = "maya_android_availability_v1";
const WORKFLOWS_KEY = "maya_android_workflows_v1";

export const DEFAULT_WORKFLOWS: AndroidMultiAppWorkflow[] = [
  {
    id: "wf-morning-brief",
    name: "Morning Connect & News",
    description: "WhatsApp check -> Chrome headlines -> Google Maps commute",
    createdAt: Date.now() - 86400000,
    steps: [
      { id: "s1", appId: "whatsapp", actionNote: "Check unread family/work chats", delaySeconds: 3 },
      { id: "s2", appId: "chrome", actionNote: "latest news today", delaySeconds: 4 },
      { id: "s3", appId: "maps", actionNote: "Check live traffic route", delaySeconds: 3 },
    ],
  },
  {
    id: "wf-creator-publish",
    name: "Social Creator Pipeline",
    description: "Gallery media pick -> Instagram -> TikTok -> YouTube",
    createdAt: Date.now() - 43200000,
    steps: [
      { id: "s1", appId: "gallery", actionNote: "Pick latest photo/video clip", delaySeconds: 3 },
      { id: "s2", appId: "instagram", actionNote: "Prepare Reels post", delaySeconds: 4 },
      { id: "s3", appId: "tiktok", actionNote: "Cross-post short video", delaySeconds: 4 },
      { id: "s4", appId: "youtube", actionNote: "Upload Shorts & verify", delaySeconds: 3 },
    ],
  },
  {
    id: "wf-device-tune",
    name: "Quick Social & Device Check",
    description: "Facebook feed -> System Settings review",
    createdAt: Date.now() - 21600000,
    steps: [
      { id: "s1", appId: "facebook", actionNote: "Review updates", delaySeconds: 3 },
      { id: "s2", appId: "settings", actionNote: "Check battery & Wi-Fi settings", delaySeconds: 2 },
    ],
  },
];

export function loadSelectedAppIds(): string[] {
  try {
    const raw = localStorage.getItem(SELECTED_APPS_KEY);
    if (!raw) return ANDROID_COMPATIBLE_APPS.map((a) => a.id);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : ANDROID_COMPATIBLE_APPS.map((a) => a.id);
  } catch {
    return ANDROID_COMPATIBLE_APPS.map((a) => a.id);
  }
}

export function saveSelectedAppIds(ids: string[]): void {
  try {
    localStorage.setItem(SELECTED_APPS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadWorkflows(): AndroidMultiAppWorkflow[] {
  try {
    const raw = localStorage.getItem(WORKFLOWS_KEY);
    if (!raw) return DEFAULT_WORKFLOWS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_WORKFLOWS;
  } catch {
    return DEFAULT_WORKFLOWS;
  }
}

export function saveWorkflows(workflows: AndroidMultiAppWorkflow[]): void {
  try {
    localStorage.setItem(WORKFLOWS_KEY, JSON.stringify(workflows));
  } catch {
    // ignore
  }
}

export function loadAvailabilityMap(): Record<string, AndroidAvailabilityStatus> {
  try {
    const raw = localStorage.getItem(AVAILABILITY_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export function saveAvailabilityMap(map: Record<string, AndroidAvailabilityStatus>): void {
  try {
    localStorage.setItem(AVAILABILITY_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/**
 * Queries real Android native WebView bridge if present, or browser getInstalledRelatedApps / cached probe.
 */
export async function detectAppAvailability(
  app: AndroidCompatibleApp,
  cachedMap?: Record<string, AndroidAvailabilityStatus>
): Promise<AndroidAvailabilityStatus> {
  // 1. Real Android Native WebView Bridge (@JavascriptInterface)
  const bridge = typeof window !== "undefined" ? window.MayaAndroidBridge : undefined;
  if (bridge?.isAppInstalled) {
    try {
      const primaryInstalled = Boolean(bridge.isAppInstalled(app.packageName));
      if (primaryInstalled) return "installed";
      if (app.altPackages) {
        for (const alt of app.altPackages) {
          if (bridge.isAppInstalled(alt)) return "installed";
        }
      }
      return "unavailable";
    } catch {
      return "unknown";
    }
  }

  // 2. Chrome Android Related Apps API where supported
  if (typeof navigator !== "undefined" && "getInstalledRelatedApps" in navigator) {
    try {
      const related = await (navigator as any).getInstalledRelatedApps();
      if (Array.isArray(related)) {
        const match = related.some(
          (r: any) =>
            r?.id === app.packageName ||
            (app.altPackages && app.altPackages.includes(r?.id))
        );
        if (match) return "installed";
      }
    } catch {
      // ignore unsupported context errors
    }
  }

  // 3. Cached observation from prior Intent handoff
  if (cachedMap && cachedMap[app.id]) {
    return cachedMap[app.id];
  }

  return isAndroidDevice() ? "unknown" : "web-fallback";
}

export async function discoverAllCompatibleApps(
  cachedMap: Record<string, AndroidAvailabilityStatus>
): Promise<Record<string, AndroidAvailabilityStatus>> {
  const result: Record<string, AndroidAvailabilityStatus> = { ...cachedMap };

  const bridge = typeof window !== "undefined" ? window.MayaAndroidBridge : undefined;
  if (bridge?.discoverCompatibleApps) {
    try {
      const pkgs = ANDROID_COMPATIBLE_APPS.map((a) => a.packageName);
      const rawJson = bridge.discoverCompatibleApps(JSON.stringify(pkgs));
      const installedSet = new Set<string>(JSON.parse(rawJson || "[]"));
      for (const app of ANDROID_COMPATIBLE_APPS) {
        const isPresent =
          installedSet.has(app.packageName) ||
          Boolean(app.altPackages?.some((alt) => installedSet.has(alt)));
        result[app.id] = isPresent ? "installed" : "unavailable";
      }
      saveAvailabilityMap(result);
      return result;
    } catch {
      // fallback to per-app probe
    }
  }

  await Promise.all(
    ANDROID_COMPATIBLE_APPS.map(async (app) => {
      result[app.id] = await detectAppAvailability(app, cachedMap);
    })
  );
  saveAvailabilityMap(result);
  return result;
}

export function buildAndroidIntentUri(app: AndroidCompatibleApp, actionQuery?: string): string {
  const q = (actionQuery || "").trim();
  const safeFallback = encodeURIComponent(sanitizeNavigationUrl(app.webFallbackUrl));

  // Gallery / Settings action intents
  if (app.id === "settings") {
    return `intent:#Intent;action=android.settings.SETTINGS;package=${app.packageName};end`;
  }
  if (app.id === "gallery") {
    return `intent:#Intent;action=android.intent.action.VIEW;type=image/*;S.browser_fallback_url=${safeFallback};end`;
  }
  if (app.id === "clock") {
    return `intent:#Intent;action=android.intent.action.SHOW_ALARMS;package=${app.packageName};S.browser_fallback_url=${safeFallback};end`;
  }
  if (app.id === "filemanager") {
    return `intent://com.android.externalstorage.documents/root/primary#Intent;scheme=content;action=android.intent.action.VIEW;package=${app.packageName};S.browser_fallback_url=${safeFallback};end`;
  }
  if (app.id === "vn") {
    return `intent:#Intent;scheme=vn;package=${app.packageName};S.browser_fallback_url=${safeFallback};end`;
  }

  if (app.id === "maps") {
    if (q) {
      return `intent://maps.google.com/maps?q=${encodeURIComponent(q)}#Intent;scheme=https;package=${app.packageName};S.browser_fallback_url=${encodeURIComponent(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`)};end`;
    }
    return `intent://maps.google.com/#Intent;scheme=https;package=${app.packageName};S.browser_fallback_url=${safeFallback};end`;
  }

  if (app.id === "chrome") {
    const targetPath = q
      ? /^https?:\/\//i.test(q)
        ? q.replace(/^https?:\/\//i, "")
        : `www.google.com/search?q=${encodeURIComponent(q)}`
      : "www.google.com";
    const fb = q
      ? /^https?:\/\//i.test(q)
        ? encodeURIComponent(sanitizeNavigationUrl(q))
        : encodeURIComponent(`https://www.google.com/search?q=${encodeURIComponent(q)}`)
      : safeFallback;
    return `intent://${targetPath}#Intent;scheme=https;package=${app.packageName};S.browser_fallback_url=${fb};end`;
  }

  if (app.id === "youtube") {
    const targetPath = q
      ? `www.youtube.com/results?search_query=${encodeURIComponent(q)}`
      : "www.youtube.com/";
    const fb = q
      ? encodeURIComponent(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`)
      : safeFallback;
    return `intent://${targetPath}#Intent;scheme=https;package=${app.packageName};S.browser_fallback_url=${fb};end`;
  }

  if (app.id === "whatsapp") {
    if (q) {
      return `intent://send?text=${encodeURIComponent(q)}#Intent;scheme=whatsapp;package=${app.packageName};S.browser_fallback_url=${encodeURIComponent(`https://wa.me/?text=${encodeURIComponent(q)}`)};end`;
    }
    return `intent://send#Intent;scheme=whatsapp;package=${app.packageName};S.browser_fallback_url=${safeFallback};end`;
  }

  if (app.id === "dialer") {
    const cleanNum = q.replace(/[^\d+]/g, "");
    return cleanNum ? `tel:${cleanNum}` : "tel:";
  }

  if (app.id === "messages") {
    const numMatch = q.match(/(\+?\d[\d\s-]{4,}\d)/);
    const cleanNum = numMatch ? numMatch[1].replace(/[^\d+]/g, "") : "";
    const msgBody = numMatch ? q.replace(numMatch[0], "").trim() : q;
    if (cleanNum && msgBody) {
      return `smsto:${cleanNum}?body=${encodeURIComponent(msgBody)}`;
    }
    if (cleanNum) {
      return `smsto:${cleanNum}`;
    }
    return msgBody ? `smsto:?body=${encodeURIComponent(msgBody)}` : "smsto:";
  }

  if (app.appLinkHost) {
    return `intent://${app.appLinkHost}#Intent;scheme=https;package=${app.packageName};S.browser_fallback_url=${safeFallback};end`;
  }

  return app.intentScheme;
}

export function findAndroidAppByIdOrName(input: string): AndroidCompatibleApp | null {
  const norm = input.toLowerCase().trim();
  if (!norm) return null;

  for (const app of ANDROID_COMPATIBLE_APPS) {
    if (
      app.id === norm ||
      app.packageName.toLowerCase() === norm ||
      app.name.toLowerCase() === norm ||
      app.aliases.some((a) => norm === a.toLowerCase())
    ) {
      return app;
    }
  }

  for (const app of ANDROID_COMPATIBLE_APPS) {
    if (
      norm.includes(app.name.toLowerCase()) ||
      app.aliases.some((a) => norm.includes(a.toLowerCase()))
    ) {
      return app;
    }
  }
  return null;
}

/**
 * Parses Urdu (Arabic script + Roman Urdu) & English voice commands into Android launch intent specs.
 */
export function parseAndroidAppCommand(rawTranscript: string): {
  matched: boolean;
  apps: AndroidCompatibleApp[];
  actionQuery?: string;
} {
  const text = rawTranscript.trim();
  const lower = text.toLowerCase();
  if (!text) return { matched: false, apps: [] };

  const hasLaunchVerb =
    /\b(?:open|launch|start|run|kholo|khol|chalo|chalao|dikhao|show|navigate|search\s+on|search\s+in)\b/i.test(
      lower
    ) ||
    /(?:کھولو|کھولیں|چلاؤ|دکھاؤ|اوپن|شروع)/.test(text);

  const matchedApps: AndroidCompatibleApp[] = [];
  for (const app of ANDROID_COMPATIBLE_APPS) {
    const hit = app.aliases.some((alias) => {
      if (/[\u0600-\u06FF]/.test(alias)) {
        return text.includes(alias);
      }
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, "i").test(lower);
    });
    if (hit && !matchedApps.some((m) => m.id === app.id)) {
      matchedApps.push(app);
    }
  }

  if (matchedApps.length === 0) {
    return { matched: false, apps: [] };
  }

  // Require an explicit open/launch verb OR concise single-app command so general chat questions aren't hijacked
  const isConciseAppOnly = text.split(/\s+/).length <= 3;
  if (!hasLaunchVerb && !isConciseAppOnly) {
    return { matched: false, apps: [] };
  }

  // Extract optional query ("open youtube and search lo-fi", "maps par lahore dikhao", "chrome me cricket")
  let actionQuery = "";
  const queryMatch = text.match(
    /\b(?:search|for|to|about|par|pe|me|mein|ka\s+rasta|rasta)\s+(.+)$/i
  );
  if (queryMatch && queryMatch[1]) {
    actionQuery = queryMatch[1]
      .replace(/\b(?:kholo|open|chalao|dikhao|karo|please)\b/gi, "")
      .trim();
  }

  return {
    matched: true,
    apps: matchedApps,
    actionQuery: actionQuery || undefined,
  };
}

/**
 * Safely launches an Android app via MayaAndroidBridge or Android Intent URI with structured error handling.
 */
export async function launchAndroidAppWithResult(
  appOrId: string | AndroidCompatibleApp,
  options?: {
    actionQuery?: string;
    selectedAppIds?: string[];
    availabilityMap?: Record<string, AndroidAvailabilityStatus>;
    onAvailabilityObserved?: (appId: string, status: AndroidAvailabilityStatus) => void;
  }
): Promise<AndroidLaunchResult> {
  const app =
    typeof appOrId === "string" ? findAndroidAppByIdOrName(appOrId) : appOrId;

  if (!app) {
    return {
      ok: false,
      method: "none",
      availability: "unavailable",
      errorCode: "INVALID_TARGET",
      errorMessage: `Compatible app "${typeof appOrId === "string" ? appOrId : ""}" Android launcher registry me nahi mila.`,
    };
  }

  if (options?.selectedAppIds && !options.selectedAppIds.includes(app.id)) {
    return {
      ok: false,
      app,
      method: "none",
      availability: options.availabilityMap?.[app.id] || "unknown",
      errorCode: "APP_DISABLED_BY_USER",
      errorMessage: `${app.name} abhi App Selection list me disabled hai. App Discovery me ja kar enable karein.`,
    };
  }

  const intentUri = buildAndroidIntentUri(app, options?.actionQuery);
  const bridge = typeof window !== "undefined" ? window.MayaAndroidBridge : undefined;

  // 1. Native Android WebView JS Interface
  if (bridge) {
    if (bridge.isAppInstalled) {
      const installed =
        Boolean(bridge.isAppInstalled(app.packageName)) ||
        Boolean(app.altPackages?.some((alt) => bridge.isAppInstalled?.(alt)));
      if (!installed) {
        options?.onAvailabilityObserved?.(app.id, "unavailable");
        return {
          ok: false,
          app,
          method: "native-bridge",
          intentUri,
          availability: "unavailable",
          errorCode: "APP_UNAVAILABLE",
          errorMessage: `${app.name} (${app.packageName}) is Android device par installed nahi hai.`,
        };
      }
      options?.onAvailabilityObserved?.(app.id, "installed");
    }

    try {
      if (bridge.launchIntentUri && (app.id === "settings" || app.id === "gallery" || options?.actionQuery)) {
        const res = bridge.launchIntentUri(intentUri);
        if (res === true || res === "ok") {
          return { ok: true, app, method: "native-bridge", intentUri, availability: "installed" };
        }
      }
      if (bridge.launchApp) {
        const res = bridge.launchApp(app.packageName, intentUri);
        if (res === true || res === "ok") {
          return { ok: true, app, method: "native-bridge", intentUri, availability: "installed" };
        }
      }
    } catch (err: any) {
      return {
        ok: false,
        app,
        method: "native-bridge",
        intentUri,
        availability: "unavailable",
        errorCode: "LAUNCH_FAILED",
        errorMessage: err?.message || `${app.name} launch karte waqt Android Intent error aaya.`,
      };
    }
  }

  // 2. Android Browser / PWA Intent URI dispatch with safe visibility-change check
  if (isAndroidDevice()) {
    let appOpened = false;
    const onVisibility = () => {
      if (document.hidden) appOpened = true;
    };
    document.addEventListener("visibilitychange", onVisibility, { once: true });

    try {
      triggerNativeUri(intentUri);
      await new Promise((resolve) => setTimeout(resolve, 650));
    } finally {
      document.removeEventListener("visibilitychange", onVisibility);
    }

    if (appOpened) {
      options?.onAvailabilityObserved?.(app.id, "installed");
      return {
        ok: true,
        app,
        method: "android-intent",
        intentUri,
        availability: "installed",
      };
    }

    // Even if S.browser_fallback_url did not background the tab, surface clean fallback status
    return {
      ok: true,
      app,
      method: "android-intent",
      intentUri,
      availability: options?.availabilityMap?.[app.id] || "unknown",
    };
  }

  // 3. Non-Android Desktop / Web Preview fallback (never uses window.open; delegates to Universal Portal / Anchor)
  return {
    ok: true,
    app,
    method: "web-fallback",
    intentUri,
    availability: "web-fallback",
  };
}

export const ANDROID_MANIFEST_QUERIES_XML = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <!-- Minimal permission: only INTERNET (no QUERY_ALL_PACKAGES, no SMS/Contacts) -->
  <uses-permission android:name="android.permission.INTERNET" />

  <!-- Targeted Android 11+ (API 30+) Package Visibility -->
  <queries>
    <package android:name="com.whatsapp" />
    <package android:name="com.android.chrome" />
    <package android:name="com.google.android.youtube" />
    <package android:name="com.instagram.android" />
    <package android:name="com.facebook.katana" />
    <package android:name="com.zhiliaoapp.musically" />
    <package android:name="com.google.android.apps.photos" />
    <package android:name="com.android.settings" />
    <package android:name="com.google.android.apps.maps" />
    <package android:name="com.frontrow.vlog" />
    <package android:name="com.google.android.apps.nbu.files" />
    <package android:name="com.android.documentsui" />
    <intent>
      <action android:name="android.intent.action.VIEW" />
      <data android:mimeType="image/*" />
    </intent>
    <intent>
      <action android:name="android.settings.SETTINGS" />
    </intent>
  </queries>
</manifest>`;
