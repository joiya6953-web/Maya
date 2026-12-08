import React, { useState, useEffect } from "react";
import {
  X,
  MessageCircle,
  Send,
  Sparkles,
  Copy,
  Check,
  Phone,
  UserPlus,
  Users,
  Trash2,
  Zap,
  Briefcase,
  Smile,
  Maximize2,
  Minimize2,
  Smartphone,
  Mic,
  MicOff,
  Radio,
  Volume2,
} from "lucide-react";
import {
  SavedContact,
  getSavedContacts,
  saveContactsList,
  normalizePhoneDigits,
  findContactByNameOrPhone,
  buildWhatsAppNativeUri,
  buildWhatsAppWebUri,
  buildSmsNativeUri,
  parseWhatsAppVoiceCommand,
  triggerNativeUri,
} from "../utils/nativeAppLauncher";

export interface WhatsAppPrefill {
  recipientName?: string;
  phoneNumber?: string;
  messageText?: string;
  autoDispatched?: boolean;
  channel?: "whatsapp" | "sms";
}

interface WhatsAppReplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAnnounceVoice?: (text: string) => void;
  initialPrefill?: WhatsAppPrefill | null;
  activeCompanion?: "jarvis" | "maya";
  autoStartListenNonce?: number;
  voiceAction?: { id: number; command: string } | null;
}

export const WhatsAppReplyModal: React.FC<WhatsAppReplyModalProps> = ({
  isOpen,
  onClose,
  onAnnounceVoice,
  initialPrefill,
  activeCompanion = "jarvis",
  autoStartListenNonce = 0,
  voiceAction = null,
}) => {
  const companionLabel = activeCompanion === "maya" ? "Maya" : "J.A.R.V.I.S.";
  const [contacts, setContacts] = useState<SavedContact[]>(() => getSavedContacts());
  const [recipientName, setRecipientName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [incomingMessage, setIncomingMessage] = useState("");
  const [replyText, setReplyText] = useState("");
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"direct_send" | "smart_reply">("direct_send");
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [isAddingContact, setIsAddingContact] = useState(false);
  const [contactSavedNotice, setContactSavedNotice] = useState<string | null>(null);
  const [autoSendOnVoice, setAutoSendOnVoice] = useState<boolean>(() => {
    const saved = localStorage.getItem("maya_auto_send_message_v1");
    return saved !== null ? saved === "true" : true;
  });
  const [isVoiceDictating, setIsVoiceDictating] = useState(false);
  const [autoSendStatus, setAutoSendStatus] = useState<string | null>(null);
  const [spokenHistory, setSpokenHistory] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("maya_wa_spoken_history_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
    } catch {
      return [];
    }
  });
  const voiceRecognitionRef = React.useRef<any>(null);
  const autoDispatchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastHandledWaVoiceIdRef = React.useRef<number>(0);
  const lastAutoListenNonceRef = React.useRef<number>(0);

  const pushSpokenMessage = (msg: string) => {
    const clean = msg.trim();
    if (!clean) return;
    try {
      localStorage.setItem("maya_last_spoken_message_v1", clean);
    } catch {}
    setSpokenHistory((prev) => {
      const next = [clean, ...prev.filter((m) => m !== clean)].slice(0, 8);
      try {
        localStorage.setItem("maya_wa_spoken_history_v1", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Generated suggestions based on incoming message
  const [smartReplies, setSmartReplies] = useState<{
    friendly: string;
    professional: string;
    quick: string;
  }>({
    friendly: "Haan bhai, bilkul! Main abhi free hota hoon phir baat karte hain. All good! 👍",
    professional:
      "Hello, message received. I am reviewing this right now and will get back to you shortly. Thank you!",
    quick: "Theek hai, note kar liya! Thodi der me update deta hoon.",
  });

  // Sync voice prefill whenever modal opens with recipient / message
  useEffect(() => {
    if (!isOpen) {
      if (autoDispatchTimerRef.current) {
        clearTimeout(autoDispatchTimerRef.current);
        autoDispatchTimerRef.current = null;
      }
      if (voiceRecognitionRef.current) {
        try {
          voiceRecognitionRef.current.abort();
        } catch {}
        voiceRecognitionRef.current = null;
      }
      setIsVoiceDictating(false);
      setAutoSendStatus(null);
      return;
    }
    const latestContacts = getSavedContacts();
    setContacts(latestContacts);

    if (initialPrefill) {
      let resolvedPhone = initialPrefill.phoneNumber || "";
      if (initialPrefill.recipientName) {
        setRecipientName(initialPrefill.recipientName);
      }
      if (resolvedPhone) {
        setPhoneNumber(resolvedPhone);
      } else if (initialPrefill.recipientName) {
        const found = findContactByNameOrPhone(initialPrefill.recipientName, latestContacts);
        if (found) {
          resolvedPhone = found.phone;
          setPhoneNumber(found.phone);
        }
      }
      if (initialPrefill.messageText) {
        setReplyText(initialPrefill.messageText);
        pushSpokenMessage(initialPrefill.messageText);
      }
      if (initialPrefill.autoDispatched && resolvedPhone && initialPrefill.messageText) {
        setAutoSendStatus(
          `⚡ Bina Send button dabaye ${companionLabel} ne ${
            initialPrefill.recipientName || resolvedPhone
          } ko ${initialPrefill.channel === "sms" ? "SMS" : "WhatsApp"} auto-launch kar diya hai!`
        );
      }
      if (initialPrefill.recipientName || initialPrefill.phoneNumber || initialPrefill.messageText) {
        setActiveTab("direct_send");
      }
    }
  }, [isOpen, initialPrefill]);

  useEffect(() => {
    if (!isOpen || !voiceAction || voiceAction.id === lastHandledWaVoiceIdRef.current) return;
    lastHandledWaVoiceIdRef.current = voiceAction.id;
    const spoken = voiceAction.command.trim();
    if (!spoken) return;

    const latestContacts = getSavedContacts();
    const parsed = parseWhatsAppVoiceCommand(spoken, latestContacts);
    const strippedMeta = spoken
      .replace(
        /\b(?:maya|jarvis|direct|directly|connect|with|my|to|whatsapp|whats\s*app|and|automatically|auto|play|send|messages?|which|i|said|jo|maine|bola|please)\b/gi,
        " "
      )
      .replace(/\s+/g, " ")
      .trim();

    const targetName = parsed.recipientQuery || recipientName;
    const targetPhone = parsed.phoneNumber || normalizePhoneDigits(phoneNumber);
    const candidateMsg = parsed.messageText || (strippedMeta.length >= 2 ? strippedMeta : "");

    if (targetName) setRecipientName(targetName);
    if (targetPhone) setPhoneNumber(targetPhone);
    if (candidateMsg) {
      setReplyText(candidateMsg);
      pushSpokenMessage(candidateMsg);
      setActiveTab("direct_send");

      if (autoSendOnVoice && targetPhone.length >= 7) {
        const uri =
          parsed.channel === "sms"
            ? buildSmsNativeUri(targetPhone, candidateMsg)
            : buildWhatsAppNativeUri(targetPhone, candidateMsg);
        setAutoSendStatus(
          `⚡ ${companionLabel} ne aapka bola hua message "${candidateMsg}" ${targetName || targetPhone} ko WhatsApp par auto-launch kar diya!`
        );
        onAnnounceVoice?.(
          `${targetName || targetPhone} ko aapka message "${candidateMsg}" WhatsApp par bhej rahi hoon!`
        );
        triggerNativeUri(uri);
      } else {
        setAutoSendStatus(
          `🎙️ Message "${candidateMsg}" save ho gaya! Recipient select karein ya WhatsApp par bhejein.`
        );
      }
    }
  }, [isOpen, voiceAction]);

  useEffect(() => {
    if (!isOpen || !autoStartListenNonce || autoStartListenNonce === lastAutoListenNonceRef.current) {
      return;
    }
    lastAutoListenNonceRef.current = autoStartListenNonce;
    const timer = setTimeout(() => {
      try {
        handleHandsFreeVoiceMessage();
      } catch {}
    }, 650);
    return () => clearTimeout(timer);
  }, [isOpen, autoStartListenNonce]);

  if (!isOpen) return null;

  const handleSaveContact = () => {
    const cleanDigits = normalizePhoneDigits(phoneNumber);
    const cleanName = recipientName.trim();
    if (!cleanName || cleanDigits.length < 7) {
      setContactSavedNotice("Name aur valid mobile number (country code ke saath, e.g. 92300... / 9198...) daalein.");
      return;
    }

    const existingIdx = contacts.findIndex(
      (c) => c.name.toLowerCase() === cleanName.toLowerCase()
    );
    let updated: SavedContact[];
    if (existingIdx >= 0) {
      updated = contacts.map((c, idx) =>
        idx === existingIdx ? { ...c, name: cleanName, phone: cleanDigits } : c
      );
    } else {
      updated = [
        { id: Date.now().toString(), name: cleanName, phone: cleanDigits },
        ...contacts,
      ];
    }
    setContacts(updated);
    saveContactsList(updated);
    setIsAddingContact(false);
    setContactSavedNotice(`${cleanName} save ho gaya! Agli baar sirf naam bolne par sidha inke WhatsApp me jayegi.`);
    onAnnounceVoice?.(
      `${cleanName} ka WhatsApp contact save ho gaya! Ab jab bhi aap inka naam bolenge, main sidha inke chat me message open kar dungi.`
    );
  };

  const handlePickFromPhoneContacts = async () => {
    const contactsApi = (navigator as any).contacts;
    if (!contactsApi || typeof contactsApi.select !== "function") {
      setIsAddingContact(true);
      setContactSavedNotice(
        "Browser me direct Phone Contact Picker supported nahi hai — ek baar niche naam aur number save karein."
      );
      return;
    }
    try {
      const selected = await contactsApi.select(["name", "tel"], { multiple: false });
      if (selected && selected.length > 0) {
        const picked = selected[0];
        const name = picked.name?.[0] || recipientName || "Contact";
        const tel = normalizePhoneDigits(picked.tel?.[0] || "");
        if (tel) {
          setRecipientName(name);
          setPhoneNumber(tel);
          const updated = [
            { id: Date.now().toString(), name, phone: tel },
            ...contacts.filter((c) => c.name.toLowerCase() !== name.toLowerCase()),
          ];
          setContacts(updated);
          saveContactsList(updated);
          setContactSavedNotice(`${name} phone contacts se import ho gaya!`);
          onAnnounceVoice?.(`${name} phone contacts se add ho gaya. Ab Send par tap karein!`);
        }
      }
    } catch {
      setIsAddingContact(true);
    }
  };

  const handleDeleteContact = (id: string) => {
    const next = contacts.filter((c) => c.id !== id);
    setContacts(next);
    saveContactsList(next);
  };

  const handleGenerateReplies = (textToAnalyze?: string) => {
    const input = (textToAnalyze || incomingMessage).toLowerCase();

    let friendly = "Haan dost! Bilkul theek hai, main ready hoon. Milte hain jaldi!";
    let professional = "Thank you for the update. I have noted this and will proceed accordingly.";
    let quick = "Got it! Thanks.";

    if (input.includes("kahan ho") || input.includes("where are you")) {
      friendly = "Arre main bas raste me hoon, agle 10-15 minute me pahunchta hoon dost!";
      professional = "I am currently en route and should arrive in approximately 15 minutes.";
      quick = "On my way! 10 mins.";
    } else if (input.includes("kab milna") || input.includes("time") || input.includes("meeting")) {
      friendly = "Kal shaam 5 baje kaisa rahega? Ya phir weekend pe milte hain araam se!";
      professional =
        "Would tomorrow at 5:00 PM work for a brief discussion? Please confirm your availability.";
      quick = "Let's connect tomorrow at 5 PM.";
    } else if (input.includes("kaam") || input.includes("project") || input.includes("update")) {
      friendly = "Kaam almost complete ho gaya hai dost! Bas final touch deke bhej raha hoon.";
      professional = "The task is progressing well and is near completion. I will share the draft shortly.";
      quick = "Working on it, will share in 30 mins.";
    } else if (input.includes("free") || input.includes("call")) {
      friendly = "Haan main abhi free hoon, call kar lo!";
      professional = "Yes, I am available now. Please feel free to call.";
      quick = "Free now, please call.";
    }

    setSmartReplies({ friendly, professional, quick });
    setReplyText(friendly);
    onAnnounceVoice?.("Maine aapke liye teen smart replies prepare kar diye hain.");
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cleanPhone = normalizePhoneDigits(phoneNumber);
  const waNativeAppUrl = buildWhatsAppNativeUri(cleanPhone, replyText);
  const waWebSendUrl = buildWhatsAppWebUri(cleanPhone, replyText);

  const toggleAutoSendOnVoice = () => {
    setAutoSendOnVoice((prev) => {
      const next = !prev;
      localStorage.setItem("maya_auto_send_message_v1", String(next));
      return next;
    });
  };

  const handleHandsFreeVoiceMessage = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setAutoSendStatus("Voice recognition is browser me supported nahi hai.");
      return;
    }

    if (isVoiceDictating && voiceRecognitionRef.current) {
      try {
        voiceRecognitionRef.current.stop();
      } catch {}
      setIsVoiceDictating(false);
      return;
    }

    if (autoDispatchTimerRef.current) {
      clearTimeout(autoDispatchTimerRef.current);
      autoDispatchTimerRef.current = null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsVoiceDictating(true);
      setAutoSendStatus("🎙️ Sun rahi hoon... Bolein: 'Ali ko message bhejo main aa raha hoon' ya seedha message bolein.");
    };

    recognition.onresult = (event: any) => {
      const spoken = String(event.results?.[0]?.[0]?.transcript || "").trim();
      setIsVoiceDictating(false);
      if (!spoken) return;

      const latestContacts = getSavedContacts();
      const parsed = parseWhatsAppVoiceCommand(spoken, latestContacts);

      const targetName = parsed.recipientQuery || recipientName;
      const targetPhone = parsed.phoneNumber || normalizePhoneDigits(phoneNumber);
      const targetMsg = parsed.messageText || spoken;

      if (targetName) setRecipientName(targetName);
      if (targetPhone) setPhoneNumber(targetPhone);
      setReplyText(targetMsg);
      pushSpokenMessage(targetMsg);

      if (autoSendOnVoice && targetPhone.length >= 7) {
        const uri =
          parsed.channel === "sms"
            ? buildSmsNativeUri(targetPhone, targetMsg)
            : buildWhatsAppNativeUri(targetPhone, targetMsg);

        setAutoSendStatus(
          `⚡ Bina Send button dabaye 1s me ${targetName || targetPhone} ko auto-send launch ho raha hai...`
        );
        onAnnounceVoice?.(
          `Bina send button dabaye ${targetName || targetPhone} ko message khud bhej rahi hoon!`
        );

        autoDispatchTimerRef.current = setTimeout(() => {
          triggerNativeUri(uri);
          setAutoSendStatus(
            `✅ ${targetName || targetPhone} ki ${parsed.channel === "sms" ? "SMS" : "WhatsApp"} chat bina Send button dabaye auto-open ho gayi!`
          );
        }, 900);
      } else if (!targetPhone) {
        setAutoSendStatus(
          `Message "${targetMsg}" ready hai — bas niche person ka number select/save karein, agli baar voice se auto-launch hoga.`
        );
      }
    };

    recognition.onerror = () => {
      setIsVoiceDictating(false);
    };
    recognition.onend = () => {
      setIsVoiceDictating(false);
    };

    voiceRecognitionRef.current = recognition;
    recognition.start();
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
            : "max-w-3xl max-h-[92vh] rounded-3xl border border-emerald-500/30"
        } bg-slate-900 shadow-[0_0_50px_rgba(16,185,129,0.25)] overflow-hidden flex flex-col transition-all duration-200`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-emerald-500/20 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 p-2 flex items-center justify-center text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  {companionLabel} • WhatsApp Direct Connect &amp; Auto-Sender
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  AUTO-PLAY VOICE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Bolein: &quot;Ali ko message bhejo main aa raha hoon&quot; — {companionLabel} bina Send button dabaye WhatsApp launch karega
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleAutoSendOnVoice}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                autoSendOnVoice
                  ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                  : "bg-white/5 text-slate-400 border-white/10"
              }`}
              title="Voice bolte hi bina Send button dabaye auto-dispatch"
            >
              <Radio className="w-3 h-3" />
              <span>{autoSendOnVoice ? "Auto-Send: ON" : "Auto-Send: OFF"}</span>
            </button>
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

        {/* Native WhatsApp + Hands-Free Voice Launch Bar */}
        <div className="px-6 py-3 bg-emerald-950/40 border-b border-emerald-500/20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleHandsFreeVoiceMessage}
              className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all ${
                isVoiceDictating
                  ? "bg-rose-500 text-white animate-pulse shadow-[0_0_20px_rgba(244,63,94,0.45)]"
                  : "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.35)]"
              }`}
            >
              {isVoiceDictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>
                {isVoiceDictating
                  ? "Listening... (Tap to Stop)"
                  : "Bol kar Auto-Send (No Send Button)"}
              </span>
            </button>

            <a
              href={waNativeAppUrl}
              target="_top"
              rel="noopener noreferrer"
              onClick={() =>
                onAnnounceVoice?.(
                  recipientName
                    ? `WhatsApp app me ${recipientName} ko message karne ke liye open ho raha hai.`
                    : "WhatsApp Mobile App open ho raha hai."
                )
              }
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all shadow-[0_0_20px_rgba(16,185,129,0.35)]"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>
                {recipientName && cleanPhone.length >= 7
                  ? `Open ${recipientName}'s WhatsApp Chat`
                  : "Enter WhatsApp Mobile App"}
              </span>
            </a>
          </div>
          <button
            onClick={handlePickFromPhoneContacts}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-emerald-300" />
            <span>Phone Contacts</span>
          </button>
        </div>

        {autoSendStatus && (
          <div className="px-6 py-2 bg-cyan-950/60 border-b border-cyan-400/30 flex items-center justify-between gap-2 text-xs text-cyan-200">
            <span>{autoSendStatus}</span>
            {autoDispatchTimerRef.current && (
              <button
                onClick={() => {
                  if (autoDispatchTimerRef.current) {
                    clearTimeout(autoDispatchTimerRef.current);
                    autoDispatchTimerRef.current = null;
                  }
                  setAutoSendStatus("Auto-send cancel kar diya gaya.");
                }}
                className="px-2 py-0.5 rounded bg-rose-500/30 text-rose-200 text-[11px] font-bold cursor-pointer shrink-0"
              >
                Cancel
              </button>
            )}
          </div>
        )}

        {/* Tab Selector */}
        <div className="px-6 pt-3 flex gap-2 border-b border-white/10 bg-slate-950/30">
          <button
            onClick={() => setActiveTab("direct_send")}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "direct_send"
                ? "border-emerald-500 text-emerald-300"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Direct Person & Contacts ({contacts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("smart_reply")}
            className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === "smart_reply"
                ? "border-emerald-500 text-emerald-300"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Smart Reply Generator</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5 max-w-4xl mx-auto w-full">
          {activeTab === "direct_send" ? (
            <div className="space-y-4">
              {/* Saved Quick Contacts Strip */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Saved Contacts (Voice bolne par auto-select hote hain):</span>
                  </span>
                  <button
                    onClick={() => setIsAddingContact(!isAddingContact)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-400/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>{isAddingContact ? "Close" : "Save Person"}</span>
                  </button>
                </div>

                {contacts.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {contacts.map((c) => {
                      const isActive =
                        cleanPhone === normalizePhoneDigits(c.phone) &&
                        recipientName.toLowerCase() === c.name.toLowerCase();
                      return (
                        <div
                          key={c.id}
                          className={`flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-xl border text-xs transition-all ${
                            isActive
                              ? "bg-emerald-500/25 border-emerald-400 text-white"
                              : "bg-slate-800/80 border-white/10 text-slate-200 hover:border-emerald-400/40"
                          }`}
                        >
                          <button
                            onClick={() => {
                              setRecipientName(c.name);
                              setPhoneNumber(c.phone);
                              setContactSavedNotice(null);
                            }}
                            className="font-semibold cursor-pointer"
                          >
                            {c.name} <span className="text-[10px] text-slate-400">({c.phone})</span>
                          </button>
                          <button
                            onClick={() => handleDeleteContact(c.id)}
                            className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                            title="Delete contact"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Abhi koi contact saved nahi hai — kisi person ka naam aur WhatsApp number ek baar save karein taaki jab bhi aap bolein, {companionLabel} sidha unki chat open kar de.
                  </p>
                )}

                {contactSavedNotice && (
                  <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-3 py-1.5 rounded-lg">
                    {contactSavedNotice}
                  </div>
                )}
              </div>

              {spokenHistory.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-cyan-500/25 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-300">
                      Messages Which I Said ({spokenHistory.length}) — Tap to Auto-Play or Send
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {spokenHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200"
                      >
                        <button
                          onClick={() => {
                            setReplyText(msg);
                            onAnnounceVoice?.(msg);
                          }}
                          className="text-cyan-300 hover:text-cyan-200 cursor-pointer"
                          title="Auto-Play & Load Message"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setReplyText(msg)}
                          className="max-w-[220px] truncate font-medium hover:text-white cursor-pointer"
                          title={msg}
                        >
                          {msg}
                        </button>
                        <a
                          href={buildWhatsAppNativeUri(cleanPhone, msg)}
                          target="_top"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 text-[10px] font-bold"
                        >
                          Send
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recipient Name + Number Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300">
                    Person Name (Jise message karna hai):
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRecipientName(val);
                      const matched = findContactByNameOrPhone(val, contacts);
                      if (matched) {
                        setPhoneNumber(matched.phone);
                      }
                    }}
                    placeholder="e.g., Ali, Mom, Ahmed..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-950 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>WhatsApp Number (Country code ke saath):</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="e.g., 923001234567 ya +919876543210"
                      className="flex-1 px-4 py-2.5 text-xs bg-slate-950 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500"
                    />
                    {(isAddingContact || (recipientName.trim() && cleanPhone.length >= 7)) && (
                      <button
                        onClick={handleSaveContact}
                        className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                      >
                        Save
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Template Chips */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-400">Quick Ready Messages:</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Assalam o Alaikum, kaise hain?",
                    "Main 10 min me call karta hoon!",
                    "Reached safely! Thanks for asking.",
                    "Please check karke reply dein.",
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => setReplyText(preset)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-white/10 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Incoming Message Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span>Aapko WhatsApp par kya message aaya?</span>
                  <span className="text-[11px] text-slate-400 font-normal">Paste or type</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={incomingMessage}
                    onChange={(e) => setIncomingMessage(e.target.value)}
                    placeholder="e.g., 'Kal meeting ka kya time hai?', 'Where are you?'..."
                    className="flex-1 px-4 py-2.5 text-xs bg-slate-950 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500"
                  />
                  <button
                    onClick={() => handleGenerateReplies()}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div
                  onClick={() => setReplyText(smartReplies.friendly)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                    replyText === smartReplies.friendly
                      ? "bg-emerald-950/40 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                      : "bg-slate-800/40 border-white/10 hover:border-emerald-500/40"
                  }`}
                >
                  <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                    <Smile className="w-3.5 h-3.5" />
                    <span>Dostana / Casual Tone</span>
                  </span>
                  <p className="text-xs text-slate-200">{smartReplies.friendly}</p>
                </div>

                <div
                  onClick={() => setReplyText(smartReplies.professional)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                    replyText === smartReplies.professional
                      ? "bg-emerald-950/40 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                      : "bg-slate-800/40 border-white/10 hover:border-emerald-500/40"
                  }`}
                >
                  <span className="text-[11px] font-bold text-sky-400 flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Professional & Formal</span>
                  </span>
                  <p className="text-xs text-slate-200">{smartReplies.professional}</p>
                </div>

                <div
                  onClick={() => setReplyText(smartReplies.quick)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                    replyText === smartReplies.quick
                      ? "bg-emerald-950/40 border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                      : "bg-slate-800/40 border-white/10 hover:border-emerald-500/40"
                  }`}
                >
                  <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Quick 1-Liner Acknowledge</span>
                  </span>
                  <p className="text-xs text-slate-200">{smartReplies.quick}</p>
                </div>
              </div>
            </div>
          )}

          {/* Selected Message Editor & Native Action Bar */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="font-bold flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  {recipientName ? `Message for ${recipientName}:` : "Message to Send on WhatsApp:"}
                </span>
              </span>
              <button
                onClick={() => handleCopy(replyText)}
                className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "Copied" : "Copy Text"}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Type or speak a message to send..."
              className="w-full px-4 py-3 text-xs bg-slate-950 border border-emerald-500/40 rounded-2xl text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-400 resize-none"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={waNativeAppUrl}
                target="_top"
                rel="noopener noreferrer"
                onClick={() =>
                  onAnnounceVoice?.(
                    recipientName
                      ? `WhatsApp me ${recipientName} ki chat khul rahi hai, message ready hai!`
                      : "Mobile WhatsApp open ho raha hai, message ready hai!"
                  )
                }
                className="py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-[0_0_20px_rgba(16,185,129,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>
                  {recipientName && cleanPhone.length >= 7
                    ? `Go Inside WhatsApp → ${recipientName}`
                    : "Go Inside Mobile WhatsApp"}
                </span>
              </a>
              <a
                href={waWebSendUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onAnnounceVoice?.("WhatsApp Web / Desktop chat open ho raha hai!")}
                className="py-3.5 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-emerald-500/40 font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp Desktop / Web</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
