"use client";

import React, { useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { chatAPI, ChatSession, ChatMessage } from "@/lib/api";
import {
  MessageSquare,
  Clock,
  ChevronRight,
  Bot,
  User,
  FileText,
  ArrowLeft,
  CalendarDays,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const res = await chatAPI.getSessions();
      setSessions(res.data);
    } catch (err) {
      console.error("Failed to load sessions:", err);
    } finally {
      setLoading(false);
    }
  };

  const viewSession = async (sessionId: number) => {
    setLoadingMessages(true);
    try {
      const res = await chatAPI.getSessionMessages(sessionId);
      setMessages(res.data.messages);
      setSelectedSession(sessionId);
    } catch (err) {
      console.error("Failed to load messages:", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const selectedSessionData = sessions.find((s) => s.id === selectedSession);

  return (
    <ProtectedRoute>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedSession ? (
          /* Message View */
          <div className="animate-fade-in">
            <button
              onClick={() => {
                setSelectedSession(null);
                setMessages([]);
              }}
              className="flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-200 mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to History
            </button>

            <div className="mb-8 border-b border-zinc-800 pb-4">
              <h1 className="text-xl font-semibold text-zinc-100 truncate">
                {selectedSessionData?.title}
              </h1>
              <p className="text-zinc-500 text-sm mt-1 flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" />
                {selectedSessionData &&
                  formatDate(selectedSessionData.created_at)}
              </p>
            </div>

            {loadingMessages ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className="flex gap-4 animate-slide-up"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${msg.role === "assistant"
                        ? "bg-zinc-800"
                        : "bg-zinc-700"
                        }`}
                    >
                      {msg.role === "assistant" ? (
                        <Bot className="w-4 h-4 text-zinc-300" />
                      ) : (
                        <User className="w-4 h-4 text-zinc-300" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-zinc-500 mb-1 font-medium">
                        {msg.role === "assistant" ? "AI Assistant" : "You"} •{" "}
                        {formatDate(msg.created_at)}
                      </p>
                      <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 text-sm text-zinc-300 leading-relaxed">
                        {msg.role === "assistant" ? (
                          <ReactMarkdown className="prose prose-invert prose-sm max-w-none [&>p]:mb-2 [&>ul]:list-disc [&>ul]:pl-4">
                            {msg.content}
                          </ReactMarkdown>
                        ) : (
                          <p>{msg.content}</p>
                        )}
                      </div>
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {msg.sources.map((source: any, i: number) => (
                            <div
                              key={i}
                              className="px-2.5 py-1.5 rounded-md bg-zinc-800/50 border border-zinc-800 text-xs flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3 text-zinc-400" />
                              <span className="text-zinc-300">
                                {source.filename}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Sessions List */
          <div className="animate-fade-in">
            <div className="mb-8">
              <h1 className="text-2xl font-semibold text-zinc-100">Chat History</h1>
              <p className="text-zinc-500 mt-1 text-sm">
                Review your past conversations
              </p>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
                ))}
              </div>
            ) : sessions.length > 0 ? (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => viewSession(session.id)}
                    className="w-full text-left group flex items-center gap-4 p-4 rounded-xl bg-zinc-900/30 border border-zinc-800 hover:bg-zinc-900 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0 group-hover:bg-zinc-700 transition-colors">
                      <MessageSquare className="w-5 h-5 text-zinc-400 group-hover:text-zinc-200" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-zinc-200 truncate">{session.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(session.created_at)}
                        </span>
                        <span>{session.message_count} messages</span>
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-zinc-400 transition-colors flex-shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 rounded-xl border border-zinc-800 border-dashed">
                <MessageSquare className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                <h3 className="text-sm font-medium text-zinc-300 mb-1">No history yet</h3>
                <p className="text-xs text-zinc-500">
                  Start a conversation in the Chat page
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
