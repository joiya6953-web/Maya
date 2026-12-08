import React, { useState, useRef, useEffect } from "react";
import {
  X,
  MessageSquare,
  Plus,
  Trash2,
  Send,
  Mic,
  MicOff,
  Search,
  Volume2,
} from "lucide-react";
import { Conversation } from "../types";
import { ChatMessage } from "./ChatMessage";

interface ChatHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeConversation: Conversation;
  userName: string;
  isListening: boolean;
  speakingMessageId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onSendMessage: (text: string) => void;
  onToggleVoice: () => void;
  onSpeakMessage: (id: string, text: string) => void;
  onStopSpeaking: () => void;
  onSaveToMemory: (text: string) => void;
  onExtractTasks: (tasks: string[]) => void;
}

export const ChatHistoryModal: React.FC<ChatHistoryModalProps> = ({
  isOpen,
  onClose,
  conversations,
  activeConversation,
  userName,
  isListening,
  speakingMessageId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onSendMessage,
  onToggleVoice,
  onSpeakMessage,
  onStopSpeaking,
  onSaveToMemory,
  onExtractTasks,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [isOpen, activeConversation?.messages?.length]);

  if (!isOpen) return null;

  const filteredConvs = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.messages.some((m) => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage(draft.trim());
    setDraft("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-5">
      <div className="w-full max-w-5xl h-[88vh] rounded-2xl border border-cyan-500/35 bg-[#030b12]/95 text-slate-100 shadow-[0_0_50px_rgba(6,182,212,0.2)] overflow-hidden flex flex-col">
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-cyan-500/20 flex items-center justify-between bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 cyber-chamfer-badge bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold tracking-wider uppercase text-cyan-100">
                Chat History & Live Console
              </h2>
              <p className="text-[11px] text-slate-400">
                Past chats, fast AI text/voice replies & memory extraction
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onNewConversation}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Chat</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Split: Conversations List + Messages Thread */}
        <div className="flex-1 flex min-h-0 flex-col md:flex-row">
          {/* Left Conversations Rail */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-white/10 flex flex-col max-h-44 md:max-h-none bg-slate-950/60 shrink-0">
            <div className="p-2.5 border-b border-white/5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chats..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredConvs.map((conv) => {
                const isActive = conv.id === activeConversation?.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => onSelectConversation(conv.id)}
                    className={`group px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isActive
                        ? "bg-cyan-500/15 border border-cyan-400/45 text-cyan-100"
                        : "hover:bg-slate-900 text-slate-300 border border-transparent"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{conv.title}</div>
                      <div className="text-[10px] text-slate-500">
                        {conv.messages.length} msgs
                      </div>
                    </div>
                    {conversations.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="p-1 text-slate-500 hover:text-red-400 opacity-70 group-hover:opacity-100 cursor-pointer"
                        title="Delete chat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Messages Thread & Fast Input */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-3">
              {activeConversation?.messages?.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  userName={userName}
                  isSpeakingThis={speakingMessageId === msg.id}
                  onSpeak={(text) => onSpeakMessage(msg.id, text)}
                  onStopSpeak={onStopSpeaking}
                  onSaveToMemory={onSaveToMemory}
                  onExtractTasks={onExtractTasks}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Bottom Fast Chat & Voice Reply Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3 border-t border-white/10 bg-slate-900/70 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={onToggleVoice}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                  isListening
                    ? "bg-cyan-500/25 border-cyan-400 text-cyan-200 animate-pulse"
                    : "bg-slate-800 border-white/10 text-slate-300 hover:text-cyan-300"
                }`}
                title="Voice Input"
              >
                {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="J.A.R.V.I.S. se likh kar ya bol kar baat karein..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-950/90 border border-cyan-500/25 focus:border-cyan-400 text-xs sm:text-sm text-white placeholder-slate-500 outline-none"
              />

              {speakingMessageId && (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="px-2.5 py-2 rounded-xl bg-red-500/20 border border-red-400/45 text-red-200 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                  title="Stop Voice Reply"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Stop</span>
                </button>
              )}

              <button
                type="submit"
                disabled={!draft.trim()}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
