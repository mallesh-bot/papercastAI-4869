import { useState } from "react";
import { motion } from "framer-motion";
import { PlayCircle, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";

const DEMOS = [
  { id: "attention-is-all-you-need", label: "Attention Is All You Need", tag: "NLP · 2017" },
  { id: "gpt-3", label: "GPT-3: Language Models are Few-Shot Learners", tag: "LLM · 2020" },
  { id: "alphago", label: "AlphaGo: Mastering the Game of Go", tag: "RL · 2016" },
];

export default function DemoSection() {
  const [, navigate] = useLocation();
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <section className="py-24 px-6 border-t border-zinc-800/60">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-indigo-400 text-sm uppercase tracking-widest mb-3">Try it now</p>
          <h2 className="text-3xl md:text-4xl font-bold text-white">
            Explore demo papers
          </h2>
          <p className="text-zinc-400 mt-3 max-w-lg mx-auto">
            No upload needed. See what a PaperCast looks like on landmark research papers.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {DEMOS.map((demo, i) => (
            <motion.button
              key={demo.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
              onClick={() => navigate(`/studio?demo=${demo.id}`)}
              onHoverStart={() => setHovered(demo.id)}
              onHoverEnd={() => setHovered(null)}
              className="flex items-center justify-between px-6 py-5 rounded-2xl border border-zinc-800 bg-zinc-900/40 hover:border-indigo-500/40 hover:bg-zinc-900/80 transition-all group text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <PlayCircle className="w-5 h-5 text-indigo-400" />
                </div>
                <div>
                  <p className="text-zinc-100 font-medium">{demo.label}</p>
                  <p className="text-zinc-500 text-xs mt-0.5">{demo.tag}</p>
                </div>
              </div>
              <motion.div
                animate={{ x: hovered === demo.id ? 4 : 0 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-indigo-400 transition-colors" />
              </motion.div>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
