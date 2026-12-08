export interface SavedContact {
  id: string;
  name: string;
  phone: string; // digits with country code, e.g., 923001234567 or 919876543210
  relation?: string;
}

const CONTACTS_STORAGE_KEY = "maya_whatsapp_contacts_v1";

export function getSavedContacts(): SavedContact[] {
  try {
    const raw = localStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveContactsList(contacts: SavedContact[]): void {
  try {
    localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // ignore storage errors
  }
}

export function normalizePhoneDigits(raw: string): string {
  return raw.replace(/[^0-9]/g, "");
}

export function findContactByNameOrPhone(query: string, contacts: SavedContact[]): SavedContact | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  const digits = normalizePhoneDigits(q);
  if (digits.length >= 7) {
    const byPhone = contacts.find((c) => normalizePhoneDigits(c.phone).endsWith(digits.slice(-9)));
    if (byPhone) return byPhone;
  }

  // Exact name match first
  const exact = contacts.find((c) => c.name.toLowerCase().trim() === q);
  if (exact) return exact;

  // Partial / fuzzy name match
  return (
    contacts.find(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        q.includes(c.name.toLowerCase()) ||
        (c.relation && c.relation.toLowerCase().includes(q))
    ) || null
  );
}

/**
 * Triggers a native deep-link / Android Intent URI cleanly via an anchor element
 * without calling window.open or blocking UI.
 */
export function triggerNativeUri(uri: string): void {
  if (!uri || typeof document === "undefined") return;
  try {
    const anchor = document.createElement("a");
    anchor.href = uri;
    anchor.target = "_top";
    anchor.rel = "noopener noreferrer";
    anchor.style.position = "fixed";
    anchor.style.left = "-9999px";
    anchor.style.top = "-9999px";
    anchor.style.width = "1px";
    anchor.style.height = "1px";
    anchor.style.opacity = "0.01";
    anchor.style.pointerEvents = "none";
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(() => {
      try {
        if (anchor.parentNode) {
          anchor.parentNode.removeChild(anchor);
        }
      } catch {
        // ignore cleanup
      }
    }, 1500);
  } catch {
    // fallback if synthetic click blocked
  }
}

export function isAndroidDevice(): boolean {
  return typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
}

/**
 * Opens an external HTTPS URL in a new tab using a synthetic anchor click (never window.open).
 */
export function openExternalWebTab(url: string): void {
  if (!url || typeof document === "undefined") return;
  try {
    const cleanUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
    const anchor = document.createElement("a");
    anchor.href = cleanUrl;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.style.position = "fixed";
    anchor.style.left = "-9999px";
    anchor.style.top = "-9999px";
    anchor.style.width = "1px";
    anchor.style.height = "1px";
    anchor.style.opacity = "0.01";
    anchor.style.pointerEvents = "none";
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(() => {
      try {
        if (anchor.parentNode) {
          anchor.parentNode.removeChild(anchor);
        }
      } catch {
        // ignore cleanup
      }
    }, 1500);
  } catch {
    // ignore if blocked
  }
}

export function resolveSavedFacebookProfileUrl(explicitInput?: string): string {
  let raw = (explicitInput || "").trim();
  if (!raw && typeof localStorage !== "undefined") {
    try {
      const saved = localStorage.getItem("maya_fb_account_profile_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.handleOrUrl === "string") {
          raw = parsed.handleOrUrl.trim();
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  if (!raw) return "https://www.facebook.com/me";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^facebook\.com\//i.test(raw)) return `https://www.${raw}`;
  const cleanHandle = raw.replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
  return cleanHandle ? `https://www.facebook.com/${cleanHandle}` : "https://www.facebook.com/me";
}

export function resolveSavedFacebookPageUrl(explicitInput?: string): string {
  let raw = (explicitInput || "").trim();
  if (!raw && typeof localStorage !== "undefined") {
    try {
      const saved = localStorage.getItem("maya_fb_account_profile_v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.pageHandleOrUrl === "string") {
          raw = parsed.pageHandleOrUrl.trim();
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  if (!raw) return "https://www.facebook.com/pages/?category=your_pages";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (/^facebook\.com\//i.test(raw)) return `https://www.${raw}`;
  const cleanHandle = raw.replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
  return cleanHandle
    ? `https://www.facebook.com/${cleanHandle}`
    : "https://www.facebook.com/pages/?category=your_pages";
}

export interface FacebookDirectOpenResult {
  accountUrl: string;
  pageUrl: string;
  hadUserActivation: boolean;
  isAndroid: boolean;
}

/**
 * Directly opens the user's Facebook Account and/or Page without needing a button click:
 * - On Android: launches the installed Facebook app via native intent (with browser fallback).
 * - On Desktop / Web: triggers _blank anchor launches for Account & Page (and optional same-tab direct redirect when outside an iframe).
 */
export function openFacebookAccountAndPageDirect(options?: {
  accountInput?: string;
  pageInput?: string;
  wantAccount?: boolean;
  wantPage?: boolean;
}): FacebookDirectOpenResult {
  const wantAccount = options?.wantAccount ?? true;
  const wantPage = options?.wantPage ?? false;
  const accountUrl = resolveSavedFacebookProfileUrl(options?.accountInput);
  const pageUrl = resolveSavedFacebookPageUrl(options?.pageInput);
  const android = isAndroidDevice();
  const hadUserActivation =
    typeof navigator !== "undefined" && Boolean((navigator as any).userActivation?.isActive);
  const inIframe = typeof window !== "undefined" && window.self !== window.top;
  let zeroClickRedirect = false;
  try {
    zeroClickRedirect = localStorage.getItem("maya_fb_zero_click_redirect_v1") === "true";
  } catch {
    zeroClickRedirect = false;
  }

  if (android) {
    if (wantPage && !wantAccount) {
      const uri =
        pageUrl.includes("pages/?category=your_pages")
          ? `intent://pages#Intent;scheme=fb;package=com.facebook.katana;S.browser_fallback_url=${encodeURIComponent(
              pageUrl
            )};end`
          : getBestNativeDeepLink("facebookpage", "fb://pages", pageUrl);
      triggerNativeUri(uri);
    } else {
      const isDefaultMe = accountUrl === "https://www.facebook.com/me";
      const uri = isDefaultMe
        ? `intent://profile#Intent;scheme=fb;package=com.facebook.katana;S.browser_fallback_url=${encodeURIComponent(
            accountUrl
          )};end`
        : getBestNativeDeepLink("facebookprofile", "fb://profile", accountUrl);
      triggerNativeUri(uri);
      if (wantPage) {
        openExternalWebTab(pageUrl);
      }
    }
  } else {
    if (wantAccount) {
      openExternalWebTab(accountUrl);
    }
    if (wantPage) {
      openExternalWebTab(pageUrl);
    }
    if (!hadUserActivation && !inIframe && zeroClickRedirect) {
      window.location.assign(wantPage && !wantAccount ? pageUrl : accountUrl);
    }
  }

  return {
    accountUrl,
    pageUrl,
    hadUserActivation,
    isAndroid: android,
  };
}

/**
 * Directly opens the user's Facebook account:
 * - On Android: launches the installed Facebook app to their profile (with Chrome fallback).
 * - On Desktop / non-Android web: opens their Facebook account URL in a new browser tab.
 */
export function openFacebookAccountDirect(explicitInput?: string): string {
  return openFacebookAccountAndPageDirect({
    accountInput: explicitInput,
    wantAccount: true,
    wantPage: false,
  }).accountUrl;
}

export function buildWhatsAppNativeUri(phone?: string, message?: string): string {
  const cleanDigits = phone ? normalizePhoneDigits(phone) : "";
  const encodedText = message?.trim() ? encodeURIComponent(message.trim()) : "";

  if (cleanDigits.length >= 7) {
    return `whatsapp://send?phone=${cleanDigits}${encodedText ? `&text=${encodedText}` : ""}`;
  }
  if (encodedText) {
    return `whatsapp://send?text=${encodedText}`;
  }
  return "whatsapp://app";
}

export function buildWhatsAppWebUri(phone?: string, message?: string): string {
  const cleanDigits = phone ? normalizePhoneDigits(phone) : "";
  const encodedText = message?.trim() ? encodeURIComponent(message.trim()) : "";
  if (cleanDigits.length >= 7) {
    return `https://wa.me/${cleanDigits}${encodedText ? `?text=${encodedText}` : ""}`;
  }
  if (encodedText) {
    return `https://wa.me/?text=${encodedText}`;
  }
  return "https://web.whatsapp.com";
}

export function buildSmsNativeUri(phone?: string, message?: string): string {
  const cleanDigits = phone ? normalizePhoneDigits(phone) : "";
  const encodedText = message?.trim() ? encodeURIComponent(message.trim()) : "";
  if (cleanDigits.length >= 5) {
    return encodedText ? `sms:${cleanDigits}?body=${encodedText}` : `sms:${cleanDigits}`;
  }
  return encodedText ? `sms:?body=${encodedText}` : "sms:";
}

export interface ParsedWhatsAppCommand {
  recipientQuery: string;
  matchedContact: SavedContact | null;
  phoneNumber: string;
  messageText: string;
  channel: "whatsapp" | "sms";
}

/**
 * Parses Urdu / Hinglish / English WhatsApp & direct messaging commands such as:
 * - "WhatsApp pe Ali ko message karo main aa raha hoon"
 * - "Ali ko message send karo ke call uthao"
 * - "Ali ko bolo main pahunch gaya"
 * - "WhatsApp +923001234567 salam bhai"
 * - "Message Mom reached safely"
 * - "Ahmed ko SMS bhejo hello"
 */
export function parseWhatsAppVoiceCommand(
  rawText: string,
  contacts: SavedContact[]
): ParsedWhatsAppCommand {
  const original = rawText.trim();
  const isSmsChannel = /\b(sms|text message)\b/i.test(original) && !/whatsapp/i.test(original);

  // Check if explicit phone number exists in the spoken command
  const phoneMatch = original.match(/(?:\+?\d[\d\s-]{6,16}\d)/);
  let extractedPhone = phoneMatch ? normalizePhoneDigits(phoneMatch[0]) : "";

  // Strip prefix fillers
  let cleaned = original
    .replace(/\b(?:maya|please|zara|abhi|turant|sidha|direct|khud|bina\s+send\s+button\s+dabaye|bina\s+button\s+dabaye)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  let recipientQuery = "";
  let messageText = "";

  // Pattern 1: "WhatsApp pe/me/par <Name> ko message karo/bhejo <Msg>"
  const p1 = cleaned.match(
    /(?:whatsapp|whats app)\s*(?:pe|par|me|mein|on|to)?\s+(.+?)\s+(?:ko|to)\s+(?:message|msg|text|sms)?\s*(?:karo|karein|bhejo|likho|send|bol|do|kar|de)?\s*(?:ke|ki|that|:|-)?\s*(.*)$/i
  );

  // Pattern 2: "<Name> ko WhatsApp/SMS (pe/par/me) message karo/bhejo <Msg>"
  const p2 = cleaned.match(
    /^(.+?)\s+ko\s+(?:whatsapp|whats app|sms)\s*(?:pe|par|me|mein)?\s*(?:message|msg)?\s*(?:karo|karein|bhejo|likho|send|de|kar)?\s*(?:ke|ki|that|:|-)?\s*(.*)$/i
  );

  // Pattern 3: "Message/Send WhatsApp to <Name> saying/that <Msg>"
  const p3 = cleaned.match(
    /(?:message|msg|send|text)\s+(?:to\s+)?(.+?)\s+(?:on|via|in)\s+(?:whatsapp|whats app|sms)\s*(?:saying|that|message|:|-)?\s*(.*)$/i
  );

  // Pattern 4: "WhatsApp <Name/Phone> <Msg>"
  const p4 = cleaned.match(
    /^(?:open\s+)?(?:whatsapp|whats app)\s+(?:to\s+)?([a-z0-9+]+)\s+(.*)$/i
  );

  // Pattern 5 (Direct without saying WhatsApp): "<Name> ko message/msg send/bhejo/karo/likho/bolo <Msg>"
  const p5 = cleaned.match(
    /^(.+?)\s+ko\s+(?:sidha\s+|seedha\s+)?(?:message|msg|sms|text|bolo|bol do|keh do|likho|batao)\s*(?:send|bhejo|karo|karein|kar|do|de)?\s*(?:ke|ki|that|:|-)?\s*(.*)$/i
  );

  // Pattern 6 (English direct without saying WhatsApp): "send/text/message (to) <Name> saying/that <Msg>"
  const p6 = cleaned.match(
    /^(?:auto\s*)?(?:send|text|message|msg)\s+(?:a\s+)?(?:message\s+)?(?:to\s+)?([a-z0-9+_.-]+)\s+(?:saying|that|message|:|-)?\s*(.*)$/i
  );

  if (p1) {
    recipientQuery = p1[1].trim();
    messageText = (p1[2] || "").trim();
  } else if (p2) {
    recipientQuery = p2[1].trim();
    messageText = (p2[2] || "").trim();
  } else if (p3) {
    recipientQuery = p3[1].trim();
    messageText = (p3[2] || "").trim();
  } else if (p4 && !/^(?:kholo|open|chalao|pe|me|par|app|web|reply|karo)$/i.test(p4[1])) {
    recipientQuery = p4[1].trim();
    messageText = (p4[2] || "").replace(/^(?:ko|message|karo|bhejo|ke)\s+/i, "").trim();
  } else if (p5) {
    recipientQuery = p5[1].trim();
    messageText = (p5[2] || "").trim();
  } else if (p6 && !/^(?:karo|bhejo|karein|kar|me|button)$/i.test(p6[1])) {
    recipientQuery = p6[1].trim();
    messageText = (p6[2] || "").trim();
  }

  // Clean trailing action words from recipient if any leaked
  recipientQuery = recipientQuery
    .replace(/\b(?:ko|se|ka|ki|message|msg|bhejo|karo|send|open|kholo)\b/gi, "")
    .trim();

  // Check if recipientQuery itself contains a contact name
  let matchedContact = findContactByNameOrPhone(recipientQuery || original, contacts);
  if (!matchedContact && extractedPhone) {
    matchedContact = findContactByNameOrPhone(extractedPhone, contacts);
  }
  if (!matchedContact) {
    // Scan known contact names inside the full sentence
    for (const c of contacts) {
      if (original.toLowerCase().includes(c.name.toLowerCase())) {
        matchedContact = c;
        if (!recipientQuery) recipientQuery = c.name;
        break;
      }
    }
  }

  if (matchedContact && !extractedPhone) {
    extractedPhone = normalizePhoneDigits(matchedContact.phone);
  }

  return {
    recipientQuery: matchedContact?.name || recipientQuery,
    matchedContact,
    phoneNumber: extractedPhone,
    messageText,
    channel: isSmsChannel ? "sms" : "whatsapp",
  };
}

export const ANDROID_APP_PACKAGES: Record<
  string,
  { pkg: string; scheme: string; androidScheme?: string; appLink?: string; webUrl?: string }
> = {
  whatsapp: { pkg: "com.whatsapp", scheme: "whatsapp://app", androidScheme: "whatsapp://app", webUrl: "https://web.whatsapp.com" },
  whatsappbusiness: { pkg: "com.whatsapp.w4b", scheme: "whatsapp://app", androidScheme: "whatsapp://app", webUrl: "https://web.whatsapp.com" },
  instagram: { pkg: "com.instagram.android", scheme: "instagram://app", androidScheme: "instagram://app", appLink: "www.instagram.com/", webUrl: "https://www.instagram.com" },
  facebook: { pkg: "com.facebook.katana", scheme: "fb://feed", androidScheme: "fb://", appLink: "www.facebook.com/", webUrl: "https://www.facebook.com" },
  youtube: { pkg: "com.google.android.youtube", scheme: "vnd.youtube://", androidScheme: "vnd.youtube://", appLink: "www.youtube.com/", webUrl: "https://www.youtube.com" },
  youtubemusic: { pkg: "com.google.android.apps.youtube.music", scheme: "youtubemusic://", androidScheme: "vnd.youtube.music://", appLink: "music.youtube.com/", webUrl: "https://music.youtube.com" },
  spotify: { pkg: "com.spotify.music", scheme: "spotify://", androidScheme: "spotify://", appLink: "open.spotify.com/", webUrl: "https://open.spotify.com" },
  telegram: { pkg: "org.telegram.messenger", scheme: "tg://resolve", androidScheme: "tg://", webUrl: "https://web.telegram.org" },
  snapchat: { pkg: "com.snapchat.android", scheme: "snapchat://", androidScheme: "snapchat://", appLink: "www.snapchat.com/", webUrl: "https://web.snapchat.com" },
  twitter: { pkg: "com.twitter.android", scheme: "twitter://", androidScheme: "twitter://", appLink: "x.com/", webUrl: "https://x.com" },
  x: { pkg: "com.twitter.android", scheme: "twitter://", androidScheme: "twitter://", appLink: "x.com/", webUrl: "https://x.com" },
  gmail: { pkg: "com.google.android.gm", scheme: "mailto:", androidScheme: "mailto:", webUrl: "https://mail.google.com" },
  maps: { pkg: "com.google.android.apps.maps", scheme: "geo:0,0", androidScheme: "geo:0,0", webUrl: "https://www.google.com/maps" },
  googlemaps: { pkg: "com.google.android.apps.maps", scheme: "geo:0,0", androidScheme: "geo:0,0", webUrl: "https://www.google.com/maps" },
  amazon: { pkg: "com.amazon.mShop.android.shopping", scheme: "com.amazon.mobile.shopping://", androidScheme: "com.amazon.mobile.shopping://", appLink: "www.amazon.in/", webUrl: "https://www.amazon.in" },
  flipkart: { pkg: "com.flipkart.android", scheme: "flipkart://", androidScheme: "flipkart://", appLink: "www.flipkart.com/", webUrl: "https://www.flipkart.com" },
  netflix: { pkg: "com.netflix.mediaclient", scheme: "nflx://", androidScheme: "nflx://", appLink: "www.netflix.com/", webUrl: "https://www.netflix.com" },
  paytm: { pkg: "net.one97.paytm", scheme: "paytmmp://", androidScheme: "paytmmp://", webUrl: "https://paytm.com" },
  phonepe: { pkg: "com.phonepe.app", scheme: "phonepe://", androidScheme: "phonepe://", webUrl: "https://www.phonepe.com" },
  gpay: { pkg: "com.google.android.apps.nbu.paisa.user", scheme: "tez://upi/", androidScheme: "tez://upi/", webUrl: "https://pay.google.com" },
  googlepay: { pkg: "com.google.android.apps.nbu.paisa.user", scheme: "tez://upi/", androidScheme: "tez://upi/", webUrl: "https://pay.google.com" },
  playstore: { pkg: "com.android.vending", scheme: "market://search?q=", webUrl: "https://play.google.com/store" },
  tiktok: { pkg: "com.zhiliaoapp.musically", scheme: "snssdk1233://", appLink: "www.tiktok.com/", webUrl: "https://www.tiktok.com" },
  chrome: { pkg: "com.android.chrome", scheme: "googlechrome://", webUrl: "https://www.google.com" },
  google: { pkg: "com.google.android.googlequicksearchbox", scheme: "https://www.google.com", webUrl: "https://www.google.com" },
  zomato: { pkg: "com.application.zomato", scheme: "zomato://", appLink: "www.zomato.com/", webUrl: "https://www.zomato.com" },
  swiggy: { pkg: "in.swiggy.android", scheme: "swiggy://", appLink: "www.swiggy.com/", webUrl: "https://www.swiggy.com" },
  meesho: { pkg: "com.meesho.supply", scheme: "meesho://", appLink: "www.meesho.com/", webUrl: "https://www.meesho.com" },
  myntra: { pkg: "com.myntra.android", scheme: "myntra://", appLink: "www.myntra.com/", webUrl: "https://www.myntra.com" },
  uber: { pkg: "com.ubercab", scheme: "uber://", appLink: "m.uber.com/", webUrl: "https://m.uber.com" },
  ola: { pkg: "com.olacabs.customer", scheme: "olacabs://", webUrl: "https://www.olacabs.com" },
  zoom: { pkg: "us.zoom.videomeetings", scheme: "zoomus://", appLink: "zoom.us/", webUrl: "https://zoom.us" },
  meet: { pkg: "com.google.android.apps.meetings", scheme: "gmeet://", appLink: "meet.google.com/", webUrl: "https://meet.google.com" },
  discord: { pkg: "com.discord", scheme: "discord://", appLink: "discord.com/app", webUrl: "https://discord.com/app" },
  linkedin: { pkg: "com.linkedin.android", scheme: "linkedin://", appLink: "www.linkedin.com/", webUrl: "https://www.linkedin.com" },
  pinterest: { pkg: "com.pinterest", scheme: "pinterest://", appLink: "www.pinterest.com/", webUrl: "https://www.pinterest.com" },
  reddit: { pkg: "com.reddit.frontpage", scheme: "reddit://", appLink: "www.reddit.com/", webUrl: "https://www.reddit.com" },
  canva: { pkg: "com.canva.editor", scheme: "canva://", appLink: "www.canva.com/", webUrl: "https://www.canva.com" },
  truecaller: { pkg: "com.truecaller", scheme: "truecaller://", webUrl: "https://www.truecaller.com" },
  hotstar: { pkg: "in.startv.hotstar", scheme: "hotstar://", appLink: "www.hotstar.com/", webUrl: "https://www.hotstar.com" },
  jiocinema: { pkg: "com.jio.media.ondemand", scheme: "jiocinema://", appLink: "www.jiocinema.com/", webUrl: "https://www.jiocinema.com" },
  phone: { pkg: "com.google.android.dialer", scheme: "tel:" },
  dialer: { pkg: "com.google.android.dialer", scheme: "tel:" },
  messages: { pkg: "com.google.android.apps.messaging", scheme: "sms:" },
  sms: { pkg: "com.google.android.apps.messaging", scheme: "sms:" },
  camera: { pkg: "com.android.camera", scheme: "camera://" },
  settings: { pkg: "com.android.settings", scheme: "app-settings:" },
  calculator: { pkg: "com.google.android.calculator", scheme: "calculator://" },
  clock: { pkg: "com.google.android.deskclock", scheme: "clock://" },
  calendar: { pkg: "com.google.android.calendar", scheme: "calshow://" },
  contacts: { pkg: "com.google.android.contacts", scheme: "contacts://" },
  vn: { pkg: "com.frontrow.vlog", scheme: "vn://", androidScheme: "vn://", webUrl: "https://www.vlognow.me/" },
  filemanager: {
    pkg: "com.google.android.apps.nbu.files",
    scheme: "content://com.android.externalstorage.documents/root/primary",
    androidScheme: "content://com.android.externalstorage.documents/root/primary",
    webUrl: "https://files.google.com/",
  },
  files: {
    pkg: "com.google.android.apps.nbu.files",
    scheme: "content://com.android.externalstorage.documents/root/primary",
    androidScheme: "content://com.android.externalstorage.documents/root/primary",
    webUrl: "https://files.google.com/",
  },
  facebookwatch: {
    pkg: "com.facebook.katana",
    scheme: "fb://watch",
    androidScheme: "fb://watch",
    appLink: "www.facebook.com/watch/",
    webUrl: "https://www.facebook.com/watch/",
  },
  facebooklive: {
    pkg: "com.facebook.katana",
    scheme: "fb://watch/live",
    androidScheme: "fb://watch/live",
    appLink: "www.facebook.com/watch/live/",
    webUrl: "https://www.facebook.com/watch/live/",
  },
  facebookprofile: {
    pkg: "com.facebook.katana",
    scheme: "fb://profile",
    androidScheme: "fb://profile",
    appLink: "www.facebook.com/me",
    webUrl: "https://www.facebook.com/me",
  },
  facebookpage: {
    pkg: "com.facebook.katana",
    scheme: "fb://pages",
    androidScheme: "fb://pages",
    appLink: "www.facebook.com/pages/?category=your_pages",
    webUrl: "https://www.facebook.com/pages/?category=your_pages",
  },
  facebookreels: {
    pkg: "com.facebook.katana",
    scheme: "fb://reels",
    androidScheme: "fb://reels",
    appLink: "www.facebook.com/reel/",
    webUrl: "https://www.facebook.com/reel/",
  },
  instagramreels: {
    pkg: "com.instagram.android",
    scheme: "instagram://reels",
    androidScheme: "instagram://reels",
    appLink: "www.instagram.com/reels/",
    webUrl: "https://www.instagram.com/reels/",
  },
};

/**
 * Returns a real BROWSABLE app scheme or Android App-Link intent with S.browser_fallback_url
 * (never an unresolvable CATEGORY_LAUNCHER intent URI that redirects to Google Play Store).
 */
export function getBestNativeDeepLink(
  appIdOrName: string,
  fallbackDeepLink?: string,
  fallbackWebUrl?: string
): string {
  const key = appIdOrName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const entry = ANDROID_APP_PACKAGES[key];
  if (entry) {
    if (isAndroidDevice()) {
      // Verified App-Link Intent with S.browser_fallback_url opens the REAL installed app
      // and explicitly suppresses Google Play Store if not installed.
      if (entry.appLink && (fallbackWebUrl || entry.webUrl)) {
        const resolvedWeb = fallbackWebUrl || entry.webUrl!;
        const fbUrl = encodeURIComponent(resolvedWeb);
        const appLinkHost = entry.appLink.split("/")[0];
        let targetAppPath = entry.appLink;
        try {
          const parsed = new URL(resolvedWeb);
          if (parsed.hostname.includes(appLinkHost.replace(/^www\./, ""))) {
            targetAppPath = `${parsed.hostname}${parsed.pathname}${parsed.search}`;
          }
        } catch {
          // keep default entry.appLink
        }
        return `intent://${targetAppPath}#Intent;scheme=https;package=${entry.pkg};S.browser_fallback_url=${fbUrl};end`;
      }
      if (entry.androidScheme) {
        return entry.androidScheme;
      }
    }
    return entry.scheme;
  }
  return fallbackDeepLink || `${key}://`;
}

export function getAppWebFallbackUrl(appIdOrName: string, fallbackWebUrl?: string): string {
  const key = appIdOrName.toLowerCase().replace(/[^a-z0-9]/g, "");
  const entry = ANDROID_APP_PACKAGES[key];
  return fallbackWebUrl || entry?.webUrl || `https://www.google.com/search?q=${encodeURIComponent(appIdOrName)}`;
}
