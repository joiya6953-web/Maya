export type VoiceMimicDetection =
  | { type: "reset" }
  | { type: "listen_audio" }
  | { type: "mimic"; target: string }
  | null;

// Detect Hinglish / Urdu / Hindi / English commands asking J.A.R.V.I.S. to copy/imitate someone's voice & talking style
export function parseVoiceMimicCommand(rawText: string): VoiceMimicDetection {
  const cleaned = rawText
    .replace(/\s+/g, " ")
    .replace(/^(?:hey|hi|ok|suno|please|jarvis|j\.?a\.?r\.?v\.?i\.?s\.?)\s*,?\s*/i, "")
    .trim();

  if (!cleaned) return null;

  // Reset / return to normal human voice
  if (
    /\b(?:stop\s+(?:copy(?:ing)?|mimic(?:king)?|imitat(?:ing|e))|voice\s+copy\s+(?:band|off)|copy\s+(?:band|off)|normal\s+human\s+voice|normal\s+voice\s+me|apni\s+(?:asli|original|normal|pehle\s+wali)\s+(?:aawaz|awaz|voice)|reset\s+voice|original\s+voice)\b/i.test(
      cleaned
    )
  ) {
    return { type: "reset" };
  }

  // Live audio listening & voice cloning intent:
  // "meri awaz copy karke baat karo", "kisi person ki voice suna kar copy karo", "listen to my voice", "record voice to copy"
  if (
    /\b(?:meri|apni|hamari|humari)\s+(?:aawaz|awaz|aawaaz|awaaz|voice)\s+(?:copy|mimic|clone|sun|record)/i.test(
      cleaned
    ) ||
    /\b(?:copy|mimic|clone)\s+(?:my|this|someone'?s|a\s+person'?s)\s+voice\b/i.test(cleaned) ||
    /\b(?:listen\s+(?:to\s+)?(?:my|this|a|someone'?s|person'?s)?\s*voice|sun(?:a|akar|a\s+do|ao|ke)\s+.*?(?:aawaz|awaz|voice)|voice\s+sun(?:a|akar|ao|ke)|kisi\s+(?:bhi\s+)?(?:person|aadmi|insaan|shakhs|ki)\s+(?:ki\s+)?(?:aawaz|awaz|voice)\s+(?:sun|copy|mimic|clone))\b/i.test(
      cleaned
    ) ||
    /\b(?:record\s+(?:a\s+)?voice|voice\s+clon(?:e|ing))\b/i.test(cleaned)
  ) {
    return { type: "listen_audio" };
  }

  // English patterns: "copy voice of X", "speak like X", "talk in X's voice", "imitate X", "sound like X"
  const englishMatch =
    cleaned.match(
      /^(?:please\s+)?(?:copy\s+(?:the\s+)?voice\s+of|mimic\s+(?:the\s+voice\s+of\s+)?|imitate\s+(?:the\s+voice\s+of\s+)?|speak\s+(?:in|like)\s+(?:the\s+voice\s+of\s+)?|talk\s+(?:in|like)\s+(?:the\s+voice\s+of\s+)?|sound\s+like)\s+(.+?)(?:\s+voice|\s+please|\s+now|[.!?])*$/i
    ) ||
    cleaned.match(
      /(?:speak|talk|reply)\s+(?:to\s+me\s+)?in\s+([a-z0-9\s.'-]{2,40}?)(?:'s)?\s+(?:voice|style|tone)/i
    );

  if (englishMatch && englishMatch[1]) {
    const target = englishMatch[1].replace(/(?:'s|voice)$/i, "").trim();
    if (
      target.length >= 2 &&
      !/^(?:a\s+)?(?:normal|human|clear|soft|my|your|someone|person|anyone)$/i.test(target)
    ) {
      return { type: "mimic", target };
    }
  }

  // Hinglish / Urdu / Hindi patterns:
  // "Amitabh Bachchan ki awaz me baat karo", "Shahrukh Khan ki voice copy karo", "Salman ki tarah bolo", "Batman ki awaz nikalo"
  const hinglishPatterns = [
    /^(.+?)\s+(?:ki|ke|ka)\s+(?:aawaz|awaz|aawaaz|awaaz|voice|tone|awaaj|awaj)\s+(?:copy|mimic|nikal\w*|karo|kro|ban\w*|mein|me|main|se)\b/i,
    /^(.+?)\s+(?:ki|ke)\s+(?:tarah|jaisa|jaisi|jaise|style\s+(?:me|mein))\s+(?:baat|baatein?|bat|bolo|bol\w*|reply|kaho)\b/i,
    /(?:meri\s+baat|mujh\s*se|mujhse)\s+(.+?)\s+(?:ki|ke|ka)\s+(?:aawaz|awaz|voice|tarah|style)\s+(?:me|mein|se|copy)?/i,
    /^(.+?)\s+(?:jaisa|jaisi|jaise)\s+(?:baat|bolo|bol|awaz|aawaz)\b/i,
  ];

  for (const regex of hinglishPatterns) {
    const match = cleaned.match(regex);
    if (match && match[1]) {
      const target = match[1]
        .replace(/^(?:ab\s+se|ab|mere\s+liye|tum|aap|yaar|bhai|please|jarvis)\s+/gi, "")
        .replace(/\b(?:ki|ka|ke)\b$/i, "")
        .trim();
      if (
        target.length >= 2 &&
        !/^(?:kisi|kisi\s+bhi|kisi\s+person|person|is\s+person|uss\s+person|meri|apni|hamari|tumhari|aapki|apni|normal|human|ladki|soft|sweet|clear|badal|change)$/i.test(
          target
        )
      ) {
        return { type: "mimic", target };
      }
    }
  }

  return null;
}
