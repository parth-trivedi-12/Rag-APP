"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, MessageSquare, Mic, Zap, Shield, Globe } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-primary-500/30">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 w-full z-50 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-violet-600 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
                Rag App
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/login"
                className="text-sm font-medium text-zinc-400 hover:text-white transition-colors"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-full bg-white text-zinc-950 text-sm font-medium hover:bg-zinc-200 transition-colors"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary-900/20 via-zinc-950 to-zinc-950" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-8 bg-clip-text text-transparent bg-gradient-to-b from-white via-white to-zinc-500">
              Chat with your documents using AI
            </h1>
            <p className="text-xl text-zinc-400 mb-10 leading-relaxed">
              Upload documents, ask questions, and get instant answers with citations.
              Experience the power of RAG with our advanced AI assistant.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/register"
                className="group px-8 py-4 rounded-full bg-white text-zinc-950 font-semibold text-lg hover:bg-zinc-200 transition-all flex items-center gap-2"
              >
                Start for free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="#features"
                className="px-8 py-4 rounded-full border border-zinc-800 text-zinc-300 font-medium hover:bg-zinc-900 transition-colors"
              >
                See how it works
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything you need</h2>
            <p className="text-zinc-400">Powerful features to help you understand your data.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<MessageSquare className="w-6 h-6 text-blue-400" />}
              title="Smart Chat"
              description="Interact with your documents naturally. Ask follow-up questions and get context-aware answers."
            />
            <FeatureCard
              icon={<Mic className="w-6 h-6 text-purple-400" />}
              title="Voice Interaction"
              description="Speak your questions instead of typing. Our advanced speech-to-text makes interaction seamless."
            />
            <FeatureCard
              icon={<Zap className="w-6 h-6 text-yellow-400" />}
              title="Instant Answers"
              description="Get answers in seconds not minutes. Our optimized RAG pipeline ensures lightning-fast responses."
            />
            <FeatureCard
              icon={<Shield className="w-6 h-6 text-green-400" />}
              title="Secure & Private"
              description="Your documents are encrypted and processed securely. We prioritize your data privacy."
            />
            <FeatureCard
              icon={<FileText className="w-6 h-6 text-pink-400" />}
              title="Multi-format Support"
              description="Upload PDF, DOCX, TXT and more. we handle various document formats with ease."
            />
            <FeatureCard
              icon={<Globe className="w-6 h-6 text-cyan-400" />}
              title="Accessible Anywhere"
              description="Access your documents and chats from any device, anywhere in the world."
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-zinc-800 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-zinc-800 rounded-md flex items-center justify-center">
              <MessageSquare className="w-3 h-3 text-zinc-400" />
            </div>
            <span className="text-zinc-400 font-medium">Rag App</span>
          </div>
          <div className="flex gap-8 text-sm text-zinc-500">
            <Link href="#" className="hover:text-zinc-300 transition-colors">Privacy</Link>
            <Link href="#" className="hover:text-zinc-300 transition-colors">Terms</Link>
            <Link href="#" className="hover:text-zinc-300 transition-colors">Contact</Link>
          </div>
          <p className="text-sm text-zinc-600">
            © {new Date().getFullYear()} Rag App. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors">
      <div className="w-12 h-12 rounded-lg bg-zinc-950 flex items-center justify-center mb-4 border border-zinc-800">
        {icon}
      </div>
      <h3 className="text-lg font-semibold mb-2 text-zinc-200">{title}</h3>
      <p className="text-zinc-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

import { FileText } from "lucide-react";
