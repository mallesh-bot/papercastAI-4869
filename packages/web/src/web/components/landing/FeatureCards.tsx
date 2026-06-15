import { motion } from "framer-motion";
import { Mic2, Brain, MessageSquare, Zap, Lock, Globe } from "lucide-react";

const features = [
  {
    icon: Mic2,
    title: "AI-Synthesized Audio",
    desc: "Two-voice podcast with host & guest dynamics. Natural pacing, emphasis, and conversational flow.",
    accent: "indigo",
  },
  {
    icon: Brain,
    title: "RAG-Powered Q&A",
    desc: "Ask any question about the paper. Answers grounded in actual content, not hallucinations.",
    accent: "violet",
  },
  {
    icon: MessageSquare,
    title: "Synced Transcript",
    desc: "Click any line to jump there. Follow along or read ahead — fully in sync with audio.",
    accent: "blue",
  },
  {
    icon: Zap,
    title: "4 Podcast Modes",
    desc: "ELI12, Student, Researcher, Investor — same paper, completely different framing.",
    accent: "indigo",
  },
  {
    icon: Lock,
    title: "Private by Default",
    desc: "Your PDFs are processed and auto-deleted after 24 hours. No training on your data.",
    accent: "violet",
  },
  {
    icon: Globe,
    title: "Any Research Paper",
    desc: "Works on arxiv, IEEE, ACM, clinical trials, whitepapers — if it has text, we can podcast it.",
    accent: "blue",
  },
];

const accentMap: Record<string, string> = {
  indigo: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
  violet: "bg-violet-500/10 text-violet-400 border-violet-500/20",
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

export default function FeatureCards() {
  return (
    <section className="py-24 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-indigo-400 text-sm uppercase tracking-widest mb-3">Features</p>
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Everything your research needs
          </h2>
          <p className="text-zinc-400 mt-3 text-lg max-w-xl mx-auto">
            Not just audio. A full research intelligence layer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/60 transition-all group"
            >
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-4 ${accentMap[f.accent]}`}>
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="text-zinc-100 font-semibold mb-2">{f.title}</h3>
              <p className="text-zinc-500 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
