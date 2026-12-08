const ALLOWED_WEB_PROTOCOLS = new Set(["http:", "https:"]);
const ALLOWED_NATIVE_SCHEMES = new Set([
  "http:",
  "https:",
  "whatsapp:",
  "vnd.youtube:",
  "instagram:",
  "fb:",
  "tg:",
  "mailto:",
  "tel:",
  "sms:",
  "geo:",
  "spotify:",
  "twitter:",
  "snapchat:",
  "linkedin:",
  "paytmmp:",
  "phonepe:",
  "googlechrome:",
  "com.amazon.mobile.shopping:",
  "flipkart:",
  "nflx:",
  "market:",
  "snssdk1233:",
  "vn:",
  "content:",
  "app-settings:",
]);

/**
 * Validates any dynamic href/url and rejects dangerous schemes such as javascript:, data:, vbscript:, file:.
 */
export function sanitizeNavigationUrl(rawUrl?: string | null, allowNativeSchemes = true): string {
  if (!rawUrl || typeof rawUrl !== "string") return "#";
  const trimmed = rawUrl.trim();
  if (!trimmed || /^[\u0000-\u0020]*(?:javascript|data|vbscript|file):/i.test(trimmed)) {
    return "#";
  }

  try {
    const parsed = new URL(trimmed, "https://example.com");
    if (allowNativeSchemes && ALLOWED_NATIVE_SCHEMES.has(parsed.protocol)) {
      return trimmed;
    }
    if (ALLOWED_WEB_PROTOCOLS.has(parsed.protocol)) {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}

export function escapeHtmlText(input: string): string {
  return String(input || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
