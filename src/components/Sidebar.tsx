import React, { useState } from "react";
import {
  MessageSquare,
  Plus,
  Trash2,
  Settings,
  Sparkles,
  SunMedium,
  CheckSquare,
  Database,
  Search,
  ChevronRight,
  Flame,
  Volume2,
  X,
  Bot,
} from "lucide-react";
import { Conversation, PersonaPreset } from "../types";
import { PERSONA_PRESETS } from "../constants";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onNewConversation: (personaId?: string) => void;
  onDeleteConversation: (id: string) => void;
  currentPersona: PersonaPreset;
  onSelectPersona: (persona: PersonaPreset) => void;
  onOpenDailyBriefing: () => void;
  onOpenTasks: () => void;
  onOpenMemory: () => void;
  onOpenSettings: () => void;
  activeTasksCount: number;
  memoryCount: number;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  currentPersona,
  onSelectPersona,
  onOpenDailyBriefing,
  onOpenTasks,
  onOpenMemory,
  onOpenSettings,
  activeTasksCount,
  memoryCount,
  isOpen,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed md:relative inset-y-0 left-0 z-50 flex flex-col w-72 sm:w-80 bg-slate-900 text-slate-200 border-r border-slate-800 transition-all duration-300 ease-in-out shrink-0 ${
          isOpen
            ? "translate-x-0 opacity-100"
            : "-translate-x-full opacity-0 pointer-events-none md:w-0 md:border-r-0 md:p-0 overflow-hidden"
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="relative w-8 h-8 rounded-lg bg-linear-to-tr from-cyan-500 via-sky-500 to-blue-600 p-0.5 shadow-md flex items-center justify-center">
              <span className="font-extrabold text-sm text-white tracking-wider">J</span>
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-bold text-base text-white tracking-tight">J.A.R.V.I.S.</h1>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  AI Companion
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Intelligent • Empathetic</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              aria-label="Close sidebar"
              title="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Primary Action: New Chat */}
        <div className="p-3">
          <button
            onClick={() => onNewConversation()}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium text-sm shadow-md shadow-violet-900/30 transition-all hover:shadow-violet-900/50 cursor-pointer active:scale-98"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat with J.A.R.V.I.S.</span>
          </button>
        </div>

        {/* Feature Navigation Hub */}
        <div className="px-3 py-1 space-y-1">
          {/* Daily Briefing */}
          <button
            onClick={onOpenDailyBriefing}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <SunMedium className="w-3.5 h-3.5" />
              </div>
              <span>Daily Morning Briefing</span>
            </div>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-sm">
              Today
            </span>
          </button>

          {/* Action Tasks */}
          <button
            onClick={onOpenTasks}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <CheckSquare className="w-3.5 h-3.5" />
              </div>
              <span>Task Planner</span>
            </div>
            {activeTasksCount > 0 && (
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full font-semibold">
                {activeTasksCount}
              </span>
            )}
          </button>

          {/* Memory Bank */}
          <button
            onClick={onOpenMemory}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-purple-500/10 text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Database className="w-3.5 h-3.5" />
              </div>
              <span>J.A.R.V.I.S. Memory Bank</span>
            </div>
            <span className="text-[10px] bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded-full">
              {memoryCount} facts
            </span>
          </button>
        </div>

        {/* Persona Switcher Section */}
        <div className="px-3 pt-3 pb-1 border-t border-slate-800/60 mt-1">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              J.A.R.V.I.S. Persona
            </span>
            <span className="text-[11px] text-violet-400 font-medium">
              {currentPersona.name}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PERSONA_PRESETS.map((p) => {
              const isSelected = p.id === currentPersona.id;
              return (
                <button
                  key={p.id}
                  onClick={() => onSelectPersona(p)}
                  className={`flex flex-col items-start p-2 rounded-lg text-left text-xs transition-all cursor-pointer ${
                    isSelected
                      ? "bg-violet-600/30 text-violet-200 border border-violet-500/50 shadow-xs"
                      : "bg-slate-800/40 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent"
                  }`}
                >
                  <span className="font-semibold text-[11px] leading-tight truncate w-full">
                    {p.name}
                  </span>
                  <span className="text-[10px] opacity-75 truncate w-full mt-0.5">
                    {p.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation List Search */}
        <div className="px-3 pt-3 pb-1">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-950/60 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-violet-500 transition-colors"
            />
          </div>
        </div>

        {/* Conversations Scrollable List */}
        <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
          <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recent Chats
          </div>

          {filteredConversations.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-slate-500">
              No conversations found.
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  onClick={() => onSelectConversation(conv.id)}
                  className={`group flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                    isActive
                      ? "bg-slate-800 text-white font-medium border-l-2 border-violet-500"
                      : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate flex-1 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span className="truncate">{conv.title}</span>
                  </div>

                  {conversations.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteConversation(conv.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition-opacity ml-1 rounded-sm"
                      title="Delete chat"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer info & Settings */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px]">J.A.R.V.I.S. Online</span>
          </div>

          <button
            onClick={onOpenSettings}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Assistant Settings & Voice"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  );
};
