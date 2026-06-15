import { lazy, Suspense, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowRight, Headphones } from "lucide-react";
import FeatureCards from "../components/landing/FeatureCards";
import HowItWorks from "../components/landing/HowItWorks";
import DemoSection from "../components/landing/DemoSection";

const HeroCanvas = lazy(() => import("../components/hero/HeroCanvas"));

export default function Index() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b border-zinc-800/60 backdrop-blur-md bg-[#0a0a0a]/80">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
            <Headphones className="w-4 h-4 text-indigo-400" />
          </div>
          <span className="font-semibold text-zinc-100">PaperCast</span>
          <span className="text-zinc-700 text-sm ml-1">AI</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/studio")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium transition-colors"
          >
            Get Started
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <Suspense fallback={null}>
          <HeroCanvas />
        </Suspense>

        {/* Radial glow */}
        <div className="absolute inset-0 bg-gradient-radial from-indigo-900/20 via-transparent to-transparent z-[1]" />

        <div className="relative z-10 text-center px-6 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs uppercase tracking-widest mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
              AI Research Podcast Generator
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-4xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6"
          >
            Turn papers into
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">
              podcasts
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-zinc-400 text-lg md:text-xl max-w-xl mx-auto mb-10 leading-relaxed"
          >
            Upload any research PDF. Get an AI-generated podcast with two voices,
            synced transcript, key insights, and an intelligent Q&A layer — in under 2 minutes.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <button
              onClick={() => navigate("/studio")}
              className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white font-medium text-lg transition-all shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30"
            >
              <Headphones className="w-5 h-5" />
              Upload a Paper
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate("/studio?demo=attention-is-all-you-need")}
              className="flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border border-zinc-700 hover:border-zinc-600 text-zinc-300 hover:text-white font-medium text-lg transition-all bg-zinc-900/40 hover:bg-zinc-900/80"
            >
              Try Demo
            </button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-zinc-600 text-sm mt-6"
          >
            No signup · PDFs auto-deleted after 24h · Powered by edge-tts + Groq
          </motion.p>
        </div>

        {/* Scroll hint */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <div className="w-px h-8 bg-gradient-to-b from-transparent to-zinc-700" />
          <div className="w-1 h-3 rounded-full bg-zinc-700 animate-bounce" />
        </motion.div>
      </section>

      <FeatureCards />
      <HowItWorks />
      <DemoSection />

      {/* Footer */}
      <footer className="border-t border-zinc-800/60 py-10 px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="w-5 h-5 rounded bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
            <Headphones className="w-3 h-3 text-indigo-400" />
          </div>
          <span className="text-zinc-400 text-sm font-medium">PaperCast AI</span>
        </div>
        <p className="text-zinc-600 text-xs">
          Research should be heard, not just read.
        </p>
      </footer>
    </div>
  );
}
