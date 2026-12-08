import { getBestNativeDeepLink } from "./nativeAppLauncher";

export interface PlatformCapabilityTarget {
  id: string;
  name: string;
  emoji: string;
  keywords: string[];
  homeUrl: string;
  signupUrl: string;
  uploadUrl: string;
  nativeUri: string;
  searchUrlTemplate?: (query: string) => string;
  nativeSearchUriTemplate?: (query: string) => string;
  category: string;
}

export const UNIVERSAL_PLATFORMS: PlatformCapabilityTarget[] = [
  {
    id: "youtube",
    name: "YouTube",
    emoji: "▶️",
    keywords: ["youtube", "yt", "shorts", "channel"],
    homeUrl: "https://www.youtube.com",
    signupUrl: "https://accounts.google.com/signup",
    uploadUrl: "https://studio.youtube.com/",
    nativeUri: "vnd.youtube://",
    searchUrlTemplate: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`,
    nativeSearchUriTemplate: (q) => `vnd.youtube://results?search_query=${encodeURIComponent(q)}`,
    category: "Video & Creator",
  },
  {
    id: "instagram",
    name: "Instagram",
    emoji: "📸",
    keywords: ["instagram", "insta", "reels", "reel"],
    homeUrl: "https://www.instagram.com",
    signupUrl: "https://www.instagram.com/accounts/emailsignup/",
    uploadUrl: "https://www.instagram.com/",
    nativeUri: "instagram://app",
    searchUrlTemplate: (q) =>
      `https://www.instagram.com/explore/tags/${encodeURIComponent(q.replace(/\s+/g, ""))}/`,
    category: "Social",
  },
  {
    id: "facebook",
    name: "Facebook",
    emoji: "📘",
    keywords: ["facebook", "fb"],
    homeUrl: "https://www.facebook.com",
    signupUrl: "https://www.facebook.com/reg/",
    uploadUrl: "https://www.facebook.com/reels/create",
    nativeUri: "fb://feed",
    searchUrlTemplate: (q) => `https://www.facebook.com/search/top?q=${encodeURIComponent(q)}`,
    category: "Social",
  },
  {
    id: "tiktok",
    name: "TikTok",
    emoji: "🎵",
    keywords: ["tiktok", "tik tok"],
    homeUrl: "https://www.tiktok.com",
    signupUrl: "https://www.tiktok.com/signup",
    uploadUrl: "https://www.tiktok.com/upload",
    nativeUri: "snssdk1233://",
    searchUrlTemplate: (q) => `https://www.tiktok.com/search?q=${encodeURIComponent(q)}`,
    category: "Video & Creator",
  },
  {
    id: "google",
    name: "Google",
    emoji: "🔍",
    keywords: ["google", "gmail", "google account"],
    homeUrl: "https://www.google.com",
    signupUrl: "https://accounts.google.com/signup",
    uploadUrl: "https://drive.google.com/drive/my-drive",
    nativeUri: "googlechrome://",
    searchUrlTemplate: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
    category: "Web & Account",
  },
  {
    id: "twitter",
    name: "X / Twitter",
    emoji: "𝕏",
    keywords: ["twitter", "x.com", "x app", "tweet"],
    homeUrl: "https://x.com",
    signupUrl: "https://x.com/i/flow/signup",
    uploadUrl: "https://x.com/compose/post",
    nativeUri: "twitter://",
    searchUrlTemplate: (q) => `https://x.com/search?q=${encodeURIComponent(q)}`,
    category: "Social",
  },
  {
    id: "snapchat",
    name: "Snapchat",
    emoji: "👻",
    keywords: ["snapchat", "snap"],
    homeUrl: "https://web.snapchat.com",
    signupUrl: "https://accounts.snapchat.com/accounts/signup",
    uploadUrl: "https://web.snapchat.com/",
    nativeUri: "snapchat://",
    category: "Social",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    emoji: "💼",
    keywords: ["linkedin"],
    homeUrl: "https://www.linkedin.com",
    signupUrl: "https://www.linkedin.com/signup",
    uploadUrl: "https://www.linkedin.com/feed/?shareActive=true",
    nativeUri: "linkedin://",
    searchUrlTemplate: (q) =>
      `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(q)}`,
    category: "Professional",
  },
  {
    id: "telegram",
    name: "Telegram",
    emoji: "✈️",
    keywords: ["telegram", "tg"],
    homeUrl: "https://web.telegram.org",
    signupUrl: "https://web.telegram.org/",
    uploadUrl: "https://web.telegram.org/",
    nativeUri: "tg://resolve",
    category: "Chat",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    emoji: "💬",
    keywords: ["whatsapp", "wa"],
    homeUrl: "https://web.whatsapp.com",
    signupUrl: "https://www.whatsapp.com/download",
    uploadUrl: "https://wa.me/",
    nativeUri: "whatsapp://",
    category: "Chat",
  },
  {
    id: "amazon",
    name: "Amazon",
    emoji: "🛒",
    keywords: ["amazon"],
    homeUrl: "https://www.amazon.in",
    signupUrl: "https://www.amazon.in/ap/register",
    uploadUrl: "https://www.amazon.in",
    nativeUri: "com.amazon.mobile.shopping://",
    searchUrlTemplate: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`,
    category: "Shopping",
  },
  {
    id: "flipkart",
    name: "Flipkart",
    emoji: "🛍️",
    keywords: ["flipkart"],
    homeUrl: "https://www.flipkart.com",
    signupUrl: "https://www.flipkart.com/account/login?signup=true",
    uploadUrl: "https://www.flipkart.com",
    nativeUri: "flipkart://",
    searchUrlTemplate: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`,
    category: "Shopping",
  },
  {
    id: "wikipedia",
    name: "Wikipedia",
    emoji: "📚",
    keywords: ["wikipedia", "wiki"],
    homeUrl: "https://www.wikipedia.org",
    signupUrl: "https://en.wikipedia.org/w/index.php?title=Special:CreateAccount",
    uploadUrl: "https://commons.wikimedia.org/wiki/Special:UploadWizard",
    nativeUri: "https://en.wikipedia.org",
    searchUrlTemplate: (q) =>
      `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`,
    category: "Knowledge",
  },
  {
    id: "github",
    name: "GitHub",
    emoji: "💻",
    keywords: ["github", "git"],
    homeUrl: "https://github.com",
    signupUrl: "https://github.com/signup",
    uploadUrl: "https://github.com/new",
    nativeUri: "https://github.com",
    searchUrlTemplate: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
    category: "Developer",
  },
  {
    id: "maps",
    name: "Google Maps",
    emoji: "🗺️",
    keywords: ["maps", "google maps", "map", "rasta", "directions", "location"],
    homeUrl: "https://www.google.com/maps",
    signupUrl: "https://accounts.google.com/signup",
    uploadUrl: "https://www.google.com/maps",
    nativeUri: "geo:0,0",
    searchUrlTemplate: (q) =>
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`,
    category: "Navigation",
  },
  {
    id: "vn",
    name: "VN Video Editor",
    emoji: "🎞️",
    keywords: ["vn", "vn editor", "vn video editor", "vn app", "vlognow"],
    homeUrl: "https://www.vlognow.me/",
    signupUrl: "https://www.vlognow.me/",
    uploadUrl: "https://www.vlognow.me/",
    nativeUri: "vn://",
    category: "Video & Creator",
  },
  {
    id: "filemanager",
    name: "File Manager",
    emoji: "📁",
    keywords: ["file manager", "filemanager", "my files", "files", "file explorer", "folder"],
    homeUrl: "https://files.google.com/",
    signupUrl: "https://files.google.com/",
    uploadUrl: "https://files.google.com/",
    nativeUri: "content://com.android.externalstorage.documents/root/primary",
    category: "System",
  },
];

export type UniversalWorkActionType = "website_work" | "create_account" | "upload_video";

export interface UniversalWorkPlan {
  actionType: UniversalWorkActionType;
  targetName: string;
  platformId: string;
  emoji: string;
  category: string;
  actionUrl: string;
  homeUrl: string;
  signupUrl: string;
  uploadUrl: string;
  nativeUri: string;
  taskQuery: string;
  detectedDomain?: string;
  shouldInspectLiveWeb: boolean;
}

const DOMAIN_REGEX =
  /\b(?:https?:\/\/)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|org|net|io|ai|co|co\.in|gov|edu|app|dev|tv|me|xyz))(\/[^\s]*)?\b/i;

export function extractDomainUrl(raw: string): { domain: string; fullUrl: string } | null {
  const match = raw.match(DOMAIN_REGEX);
  if (!match) return null;
  const domain = match[1].toLowerCase();
  const pathPart = match[2] || "";
  return {
    domain,
    fullUrl: `https://${domain}${pathPart}`,
  };
}

function cleanTaskInstruction(raw: string, platformKeywords: string[], domain?: string): string {
  let cleaned = raw;
  if (domain) {
    cleaned = cleaned.replace(new RegExp(domain.replace(/\./g, "\\."), "gi"), " ");
  }
  for (const kw of platformKeywords) {
    cleaned = cleaned.replace(new RegExp(`\\b${kw}\\b`, "gi"), " ");
  }
  cleaned = cleaned
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(
      /\b(?:maya|please|kisi\s+bhi|any|app|aap|website|site|web|me|mein|par|pe|ja\s+kar|jakar|jao|karo|kare|kre|kr|kaam|work|search|dhundo|nikalo|batao|dikhao|padho|open|launch|kholo|chalao|account|bana\s*do|bana\s*de|banao|create|new|signup|sign\s*up|id|video|upload|post|daalo|aur|and|to|for|ko|ka|ki|ke)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
  return cleaned;
}

export function resolveUniversalWorkPlan(rawCommand: string): UniversalWorkPlan {
  const lower = rawCommand.toLowerCase().trim();

  const isVideoUpload =
    /\b(?:video\s*(?:upload|post|daalo|dal|bhejo|share)|upload\s*video|post\s*video|shorts?\s*upload|reels?\s*(?:upload|post|daalo)|any\s+account.*video|video.*any\s+account)\b/i.test(
      lower
    );

  const isAccountCreate =
    !isVideoUpload &&
    /\b(?:account\s*(?:bana|banao|bana\s*de|bana\s*do|create|open|kholo)|create\s*(?:an?\s+)?(?:new\s+)?account|new\s+account|sign\s*up|signup|id\s*bana|profile\s*bana|koi\s+bhi\s+account)\b/i.test(
      lower
    );

  const actionType: UniversalWorkActionType = isVideoUpload
    ? "upload_video"
    : isAccountCreate
    ? "create_account"
    : "website_work";

  const domainInfo = extractDomainUrl(rawCommand);

  // Match known platform first
  const matchedPlatform = UNIVERSAL_PLATFORMS.find((p) =>
    p.keywords.some((kw) => new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower))
  );

  if (matchedPlatform) {
    const taskQuery = cleanTaskInstruction(rawCommand, matchedPlatform.keywords, domainInfo?.domain);
    const homeUrl = domainInfo?.fullUrl || matchedPlatform.homeUrl;
    let actionUrl = homeUrl;
    let nativeUri = getBestNativeDeepLink(
      matchedPlatform.id,
      matchedPlatform.nativeUri,
      matchedPlatform.homeUrl
    );

    if (actionType === "create_account") {
      actionUrl = matchedPlatform.signupUrl;
    } else if (actionType === "upload_video") {
      actionUrl = matchedPlatform.uploadUrl;
    } else if (taskQuery && matchedPlatform.searchUrlTemplate) {
      actionUrl = matchedPlatform.searchUrlTemplate(taskQuery);
      if (matchedPlatform.nativeSearchUriTemplate) {
        nativeUri = matchedPlatform.nativeSearchUriTemplate(taskQuery);
      }
    }

    return {
      actionType,
      targetName: matchedPlatform.name,
      platformId: matchedPlatform.id,
      emoji: matchedPlatform.emoji,
      category: matchedPlatform.category,
      actionUrl,
      homeUrl,
      signupUrl: matchedPlatform.signupUrl,
      uploadUrl: matchedPlatform.uploadUrl,
      nativeUri,
      taskQuery,
      detectedDomain: domainInfo?.domain,
      shouldInspectLiveWeb: Boolean(
        actionType === "website_work" && (domainInfo || matchedPlatform.id === "wikipedia" || matchedPlatform.id === "github")
      ),
    };
  }

  // Custom website domain entered/spoken (e.g. "canva.com me jao", "zomato.com par pizza dekho")
  if (domainInfo) {
    const taskQuery = cleanTaskInstruction(rawCommand, [], domainInfo.domain);
    const origin = `https://${domainInfo.domain}`;
    const prettyName = domainInfo.domain.replace(/^www\./, "");
    return {
      actionType,
      targetName: prettyName,
      platformId: "custom",
      emoji: "🌐",
      category: "Custom Website",
      actionUrl:
        actionType === "create_account"
          ? `${origin}/signup`
          : actionType === "upload_video"
          ? `${origin}/upload`
          : domainInfo.fullUrl,
      homeUrl: domainInfo.fullUrl,
      signupUrl: `${origin}/signup`,
      uploadUrl: `${origin}/upload`,
      nativeUri: domainInfo.fullUrl,
      taskQuery,
      detectedDomain: domainInfo.domain,
      shouldInspectLiveWeb: actionType === "website_work",
    };
  }

  // Generic App / Website Task fallback (defaults safely to YouTube for video upload or Web Agent Hub)
  const genericTask = cleanTaskInstruction(rawCommand, []);
  if (actionType === "upload_video") {
    const yt = UNIVERSAL_PLATFORMS[0];
    return {
      actionType: "upload_video",
      targetName: "Any Account Studio",
      platformId: "any",
      emoji: "🎬",
      category: "Multi-Account Upload",
      actionUrl: yt.uploadUrl,
      homeUrl: yt.homeUrl,
      signupUrl: yt.signupUrl,
      uploadUrl: yt.uploadUrl,
      nativeUri: yt.nativeUri,
      taskQuery: genericTask,
      shouldInspectLiveWeb: false,
    };
  }

  if (actionType === "create_account") {
    const gg = UNIVERSAL_PLATFORMS[4];
    return {
      actionType: "create_account",
      targetName: "Universal Account Hub",
      platformId: "any",
      emoji: "🪪",
      category: "Account Setup",
      actionUrl: gg.signupUrl,
      homeUrl: gg.homeUrl,
      signupUrl: gg.signupUrl,
      uploadUrl: gg.uploadUrl,
      nativeUri: gg.homeUrl,
      taskQuery: genericTask,
      shouldInspectLiveWeb: false,
    };
  }

  const searchUrl = genericTask
    ? `https://www.google.com/search?q=${encodeURIComponent(genericTask)}`
    : "https://www.google.com";

  return {
    actionType: "website_work",
    targetName: genericTask ? `Web Agent: ${genericTask.slice(0, 28)}` : "Universal Web & App Agent",
    platformId: "custom",
    emoji: "🌐",
    category: "Web & App Agent",
    actionUrl: searchUrl,
    homeUrl: searchUrl,
    signupUrl: "https://accounts.google.com/signup",
    uploadUrl: "https://studio.youtube.com/",
    nativeUri: searchUrl,
    taskQuery: genericTask,
    shouldInspectLiveWeb: false,
  };
}
