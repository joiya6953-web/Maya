import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Copy,
  Check,
  Volume2,
  VolumeX,
  PlusCircle,
  BookmarkPlus,
  User,
  Sparkles,
  ListTodo,
} from "lucide-react";
import { Message } from "../types";
import { MayaAvatar } from "./MayaAvatar";

interface ChatMessageProps {
  message: Message;
  userName?: string;
  isSpeakingThis?: boolean;
  onSpeak?: (text: string) => void;
  onStopSpeak?: () => void;
  onExtractTasks?: (tasks: string[]) => void;
  onSaveToMemory?: (text: string) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  userName = "You",
  isSpeakingThis = false,
  onSpeak,
  onStopSpeak,
  onExtractTasks,
  onSaveToMemory,
}) => {
  const [copied, setCopied] = useState(false);
  const [memorySaved, setMemorySaved] = useState(false);
  const [tasksAdded, setTasksAdded] = useState(false);

  const isUser = message.role === "user";

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeechToggle = () => {
    if (isSpeakingThis) {
      onStopSpeak?.();
    } else {
      onSpeak?.(message.content);
    }
  };

  // Helper to extract potential bullet task items from assistant markdown
  const extractTaskCandidates = () => {
    const lines = message.content.split("\n");
    const tasks: string[] = [];
    for (const line of lines) {
      const match = line.match(/^[-*•]\s+(.+)/) || line.match(/^\d+\.\s+(.+)/);
      if (match && match[1] && match[1].length > 4 && match[1].length < 150) {
        tasks.push(match[1].replace(/[*_`]/g, "").trim());
      }
    }
    return tasks.slice(0, 8);
  };

  const potentialTasks = !isUser ? extractTaskCandidates() : [];

  const handleAddTasks = () => {
    if (potentialTasks.length > 0 && onExtractTasks) {
      onExtractTasks(potentialTasks);
      setTasksAdded(true);
      setTimeout(() => setTasksAdded(false), 3000);
    }
  };

  const handleSaveMemory = () => {
    if (onSaveToMemory) {
      // Take first 150 chars or trimmed summary
      const textToSave = message.content.slice(0, 200);
      onSaveToMemory(textToSave);
      setMemorySaved(true);
      setTimeout(() => setMemorySaved(false), 3000);
    }
  };

  return (
    <div
      className={`group flex gap-3.5 w-full max-w-4xl mx-auto py-3 px-2 sm:px-4 transition-colors ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      {/* Avatar column */}
      <div className="shrink-0 mt-0.5">
        {isUser ? (
          <div className="w-8 h-8 rounded-full bg-linear-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-xs">
            <User className="w-4 h-4" />
          </div>
        ) : (
          <MayaAvatar
            state={isSpeakingThis ? "speaking" : message.isStreaming ? "thinking" : "idle"}
            size="sm"
          />
        )}
      </div>

      {/* Message content container */}
      <div
        className={`flex flex-col max-w-[85%] sm:max-w-[78%] ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {/* Name and timestamp header */}
        <div className="flex items-center gap-2 mb-1 text-xs text-slate-400 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {isUser ? userName : "J.A.R.V.I.S."}
          </span>
          <span>•</span>
          <span>
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {!isUser && isSpeakingThis && (
            <span className="inline-flex items-center gap-1 text-violet-500 font-medium animate-pulse">
              <Volume2 className="w-3 h-3" /> Speaking...
            </span>
          )}
        </div>

        {/* Message bubble */}
        <div
          className={`relative rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs transition-all ${
            isUser
              ? "bg-linear-to-r from-violet-600 to-indigo-600 text-white rounded-tr-xs"
              : "bg-white dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-tl-xs shadow-slate-200/40 dark:shadow-none"
          }`}
        >
          {/* Attached image preview if available */}
          {message.image && (
            <div className="mb-2.5 overflow-hidden rounded-lg border border-white/20 max-w-sm">
              <img
                src={message.image.previewUrl}
                alt="User upload"
                className="max-h-60 w-auto object-cover rounded-lg"
              />
            </div>
          )}

          {/* Render text with Markdown */}
          <div className={`markdown-content break-words ${isUser ? "text-white" : ""}`}>
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || "");
                    const isInline = !match && !String(children).includes("\n");
                    return isInline ? (
                      <code
                        className="px-1.5 py-0.5 rounded-sm bg-purple-100 dark:bg-purple-900/40 text-purple-800 dark:text-purple-200 font-mono text-xs"
                        {...props}
                      >
                        {children}
                      </code>
                    ) : (
                      <div className="my-2 rounded-lg overflow-hidden bg-slate-900 text-slate-100 text-xs font-mono border border-slate-700">
                        <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/80 text-[11px] text-slate-400 border-b border-slate-800">
                          <span>{match ? match[1] : "code"}</span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(String(children));
                            }}
                            className="hover:text-white transition-colors"
                          >
                            Copy code
                          </button>
                        </div>
                        <pre className="p-3 overflow-x-auto">
                          <code {...props}>{children}</code>
                        </pre>
                      </div>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}

            {message.isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-violet-500 animate-pulse rounded-xs" />
            )}
          </div>
        </div>

        {/* Action bar for assistant messages */}
        {!isUser && (
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-xs text-slate-400 dark:text-slate-400 opacity-80 group-hover:opacity-100 transition-opacity">
            {/* Copy button */}
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              title="Copy answer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>

            {/* Read aloud toggle */}
            <button
              onClick={handleSpeechToggle}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${
                isSpeakingThis
                  ? "bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-300 font-medium"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
              title={isSpeakingThis ? "Stop speaking" : "Listen to J.A.R.V.I.S. read this"}
            >
              {isSpeakingThis ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isSpeakingThis ? "Stop voice" : "Read aloud"}</span>
            </button>

            {/* If Jarvis suggested action items, offer 1-click add to tasks */}
            {potentialTasks.length > 0 && onExtractTasks && (
              <button
                onClick={handleAddTasks}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-medium transition-colors"
                title={`Convert ${potentialTasks.length} bullet points into actionable tasks`}
              >
                {tasksAdded ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <ListTodo className="w-3.5 h-3.5" />
                )}
                <span>{tasksAdded ? "Added to Tasks!" : `Convert to Tasks (${potentialTasks.length})`}</span>
              </button>
            )}

            {/* Save to memory */}
            {onSaveToMemory && (
              <button
                onClick={handleSaveMemory}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 dark:text-purple-400 transition-colors"
                title="Add key context into Jarvis memory bank"
              >
                {memorySaved ? (
                  <Check className="w-3.5 h-3.5 text-purple-500" />
                ) : (
                  <BookmarkPlus className="w-3.5 h-3.5" />
                )}
                <span>{memorySaved ? "Saved to Memory" : "Save insight"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
