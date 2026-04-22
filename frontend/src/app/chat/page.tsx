"use client";

import React, { useState, useRef, useEffect } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { chatAPI, ChatMessage, ChatSession, Source } from "@/lib/api";
import {
  Send,
  Plus,
  MessageSquare,
  ChevronLeft,
  MoreHorizontal,
  FileText,
  Mic,
  MicOff,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

export default function ChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Use a ref to track streaming text correctly without closure issues
  const streamingTextRef = useRef("");

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingText]);

  const loadSessions = async () => {
    try {
      const res = await chatAPI.getSessions();
      setSessions(res.data);
    } catch (err) {
      console.error("Failed to load sessions:", err);
    }
  };

  const loadSessionMessages = async (sessionId: number) => {
    try {
      const res = await chatAPI.getSessionMessages(sessionId);
      setMessages(res.data.messages);
      setActiveSessionId(sessionId);
      setSources([]);
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setSources([]);
    setStreamingText("");
    streamingTextRef.current = "";
    inputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || streaming) return;

    const question = input.trim();
    setInput("");
    setStreaming(true);
    setStreamingText("");
    streamingTextRef.current = "";
    setSources([]);

    // Add user message to UI immediately
    const userMsg: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: question,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      await chatAPI.query(
        question,
        activeSessionId,
        // onToken
        (token) => {
          streamingTextRef.current += token;
          setStreamingText(streamingTextRef.current);
        },
        // onSources
        (sourcesData) => {
          setSources(sourcesData);
        },
        // onSessionId
        (sessionId) => {
          if (sessionId !== activeSessionId) {
            setActiveSessionId(sessionId);
            loadSessions(); // Refresh sidebar to show new chat
          }
        },
        // onDone
        () => {
          setStreaming(false);
          // Move streaming text to messages state safely
          const finalText = streamingTextRef.current;
          const assistantMsg: ChatMessage = {
            id: Date.now() + 1,
            role: "assistant",
            content: finalText,
            sources: sources, // Use current sources state
            created_at: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, assistantMsg]);
          setStreamingText("");
          streamingTextRef.current = "";
        }
      );
    } catch (err) {
      setStreaming(false);
      setStreamingText("");
      streamingTextRef.current = "";
      const errorMsg: ChatMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const startListening = () => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition =
        (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = "en-US";

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => prev + (prev ? " " : "") + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current.start();
    } else {
      alert("Speech recognition is not supported in this browser.");
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <ProtectedRoute>
      <div className="flex h-[calc(100vh-4rem)] bg-zinc-950 text-zinc-50 font-sans">
        {/* Sidebar */}
        <div
          className={`${sidebarOpen ? "w-64" : "w-0"
            } transition-all duration-300 overflow-hidden border-r border-zinc-800 bg-zinc-950 flex flex-col`}
        >
          <div className="p-4">
            <button
              onClick={handleNewChat}
              className="w-full flex items-center gap-2 px-4 py-3 rounded-lg bg-zinc-50 text-zinc-950 font-medium text-sm hover:bg-zinc-200 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
            {sessions.length > 0 ? (
              sessions.map((session) => (
                <button
                  key={session.id}
                  onClick={() => loadSessionMessages(session.id)}
                  className={`w-full text-left px-3 py-3 rounded-lg text-sm transition-all truncate flex items-center gap-3 ${activeSessionId === session.id
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
                    }`}
                >
                  <MessageSquare className="w-4 h-4 flex-shrink-0 opacity-70" />
                  <span className="truncate">{session.title}</span>
                </button>
              ))
            ) : (
              <p className="text-xs text-zinc-500 text-center mt-8">
                No conversations yet
              </p>
            )}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-zinc-950 relative">
          {/* Chat Header */}
          <header className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between sticky top-0 bg-zinc-950 z-10">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
              >
                <ChevronLeft
                  className={`w-5 h-5 transition-transform ${sidebarOpen ? "" : "rotate-180"
                    }`}
                />
              </button>
              <span className="text-sm font-medium text-zinc-200">
                {activeSessionId ? "Chat" : "New Conversation"}
              </span>
            </div>
            <button className="p-2 text-zinc-500 hover:text-zinc-300">
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </header>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 md:px-0 py-6">
            <div className="max-w-3xl mx-auto space-y-8">
              {messages.length === 0 && !streaming && (
                <div className="h-[60vh] flex flex-col items-center justify-center text-center px-4">
                  <div className="w-12 h-12 rounded-full bg-zinc-900 flex items-center justify-center mb-6">
                    <MessageSquare className="w-6 h-6 text-zinc-500" />
                  </div>
                  <h2 className="text-xl font-medium text-zinc-100 mb-2">
                    How can I help you today?
                  </h2>
                  <p className="text-zinc-500 text-sm max-w-sm mx-auto">
                    I can answer questions about your uploaded documents using RAG.
                  </p>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                >
                  <div
                    className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${msg.role === "user"
                      ? "bg-zinc-800 text-zinc-50 rounded-br-none"
                      : "bg-transparent text-zinc-300 pl-0 md:pl-0"
                      }`}
                  >
                    <ReactMarkdown
                      className={`prose prose-invert prose-sm max-w-none ${msg.role === "user" ? "text-zinc-50" : "text-zinc-300"
                        } [&>p]:mb-2 [&>ul]:list-disc [&>ul]:pl-4 [&>ol]:list-decimal [&>ol]:pl-4 font-normal`}
                    >
                      {msg.content}
                    </ReactMarkdown>

                    {/* Sources (for assistant messages) */}
                    {msg.role === "assistant" &&
                      msg.sources &&
                      msg.sources.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-zinc-800/50">
                          <p className="text-xs font-medium text-zinc-500 mb-2 flex items-center gap-1.5">
                            <FileText className="w-3 h-3" />
                            Sources
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {msg.sources.map((source, i) => (
                              <div
                                key={i}
                                className="px-2.5 py-1.5 rounded-md bg-zinc-900 border border-zinc-800/50 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors cursor-pointer"
                              >
                                <span className="truncate max-w-[150px] inline-block align-bottom">{source.filename}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              ))}

              {/* Streaming Message */}
              {streaming && (
                <div className="flex justify-start">
                  <div className="max-w-[85%] md:max-w-[75%] text-sm leading-relaxed text-zinc-300">
                    {streamingText ? (
                      <ReactMarkdown className="prose prose-invert prose-sm max-w-none [&>p]:mb-2 [&>ul]:list-disc [&>ul]:pl-4">
                        {streamingText}
                      </ReactMarkdown>
                    ) : (
                      <div className="flex gap-1 py-1 px-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-1.5 h-1.5 rounded-full bg-zinc-500 animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} className="h-4" />
            </div>
          </div>

          {/* Input Area */}
          <div className="p-4 bg-zinc-950">
            <div className="max-w-3xl mx-auto relative group">
              <form
                onSubmit={handleSubmit}
                className="relative flex items-end gap-2 bg-zinc-900 border border-zinc-800 rounded-2xl px-2 py-2 focus-within:ring-1 focus-within:ring-zinc-700 transition-all shadow-sm"
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything..."
                  rows={1}
                  disabled={streaming}
                  className="w-full bg-transparent border-none text-zinc-100 placeholder-zinc-500 px-3 py-2.5 focus:ring-0 resize-none max-h-32 min-h-[44px] text-sm"
                  style={{ height: "44px" }}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = "auto";
                    target.style.height = Math.min(target.scrollHeight, 128) + "px";
                  }}
                />
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`p-2 mb-1 rounded-xl transition-all duration-200 ${isListening
                      ? "bg-red-500 text-white animate-pulse"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                    }`}
                  disabled={streaming}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="submit"
                  disabled={!input.trim() || streaming}
                  className="p-2 mb-1 rounded-xl bg-zinc-100 text-zinc-950 hover:bg-white disabled:opacity-0 disabled:pointer-events-none transition-all duration-200"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              <p className="text-[10px] text-zinc-600 text-center mt-2 font-medium">
                AI can make mistakes. Check important info.
              </p>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
