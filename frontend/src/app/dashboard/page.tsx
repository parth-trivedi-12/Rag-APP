"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ProtectedRoute from "@/components/ProtectedRoute";
import { documentsAPI, chatAPI, Document, ChatSession } from "@/lib/api";
import { getUser } from "@/lib/auth";
import {
  FileText,
  MessageSquare,
  Upload,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const user = getUser();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [docsRes, sessionsRes] = await Promise.all([
        documentsAPI.list(),
        chatAPI.getSessions(),
      ]);
      setDocuments(docsRes.data.documents);
      setSessions(sessionsRes.data);
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    {
      label: "Documents",
      value: documents.length,
      icon: FileText,
    },
    {
      label: "Processed Chunks",
      value: documents.reduce((sum, d) => sum + d.chunk_count, 0),
      icon: TrendingUp,
    },
    {
      label: "Chat Sessions",
      value: sessions.length,
      icon: MessageSquare,
    },
  ];

  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-zinc-100">
            Welcome, {user?.full_name?.split(" ")[0]}
          </h1>
          <p className="text-zinc-500 mt-1 text-sm">
            Overview of your knowledge base
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-zinc-900 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              {stats.map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="p-6 rounded-xl bg-zinc-900/50 border border-zinc-800"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-zinc-500 font-medium">
                          {stat.label}
                        </p>
                        <p className="text-3xl font-bold text-zinc-100 mt-1">{stat.value}</p>
                      </div>
                      <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-zinc-400" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <Link href="/upload" className="group cursor-pointer p-6 rounded-xl bg-zinc-900/50 border border-zinc-800 hover:bg-zinc-900 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                    <Upload className="w-5 h-5 text-zinc-400 group-hover:text-zinc-200" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-zinc-200">Upload Documents</h3>
                    <p className="text-sm text-zinc-500 mt-0.5">
                      Add PDF, TXT, or DOCX files
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                </div>
              </Link>

              <Link href="/chat" className="group cursor-pointer p-6 rounded-xl bg-zinc-900/50 border border-zinc-800 hover:bg-zinc-900 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-zinc-800 flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                    <MessageSquare className="w-5 h-5 text-zinc-400 group-hover:text-zinc-200" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-zinc-200">Start Chatting</h3>
                    <p className="text-sm text-zinc-500 mt-0.5">
                      Ask questions about your data
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                </div>
              </Link>
            </div>

            {/* Recent Documents */}
            {documents.length > 0 && (
              <div className="border border-zinc-800 rounded-xl overflow-hidden">
                <div className="px-6 py-4 bg-zinc-900/30 border-b border-zinc-800 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-200">Recent Documents</h2>
                  <Link
                    href="/upload"
                    className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    View All
                  </Link>
                </div>
                <div className="divide-y divide-zinc-800">
                  {documents.slice(0, 5).map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center gap-4 px-6 py-4 hover:bg-zinc-900/50 transition-colors"
                    >
                      <FileText className="w-5 h-5 text-zinc-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-300 truncate">
                          {doc.filename}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {doc.chunk_count} chunks •{" "}
                          {(doc.file_size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <span
                        className={`text-xs px-2 py-1 rounded-md font-medium ${doc.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-500"
                            : doc.status === "processing"
                              ? "bg-amber-500/10 text-amber-500"
                              : "bg-red-500/10 text-red-500"
                          }`}
                      >
                        {doc.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
