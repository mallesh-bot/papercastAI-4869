import { motion } from "framer-motion";
import { Zap, Loader2, Code2 } from "lucide-react";
import type { HackathonIdea } from "../../stores/studio";

const DIFF_STYLES: Record<string, { badge: string; bg: string }> = {
  Easy: { badge: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", bg: "border-emerald-500/10" },
  Medium: { badge: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20", bg: "border-yellow-500/10" },
  Hard: { badge: "text-red-400 bg-red-500/10 border-red-500/20", bg: "border-red-500/10" },
};

interface Props {
  ideas: HackathonIdea[];
  loading?: boolean;
}

export default function HackathonIdeas({ ideas, loading }: Props) {
  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-zinc-600">
        <Loader2 className="w-6 h-6 animate-spin" />
        <p className="text-sm">Generating project ideas...</p>
      </div>
    );
  }

  if (!ideas || ideas.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-zinc-600">
        <Zap className="w-6 h-6" />
        <p className="text-sm">No ideas generated yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <Zap className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium text-zinc-300">Build Ideas From This Research</span>
        <span className="text-xs text-zinc-600 ml-1">hackathon-ready</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ideas.map((idea, i) => {
          const styles = DIFF_STYLES[idea.difficulty] ?? DIFF_STYLES["Medium"];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className={`flex flex-col gap-3 p-5 rounded-xl border bg-zinc-900/40 hover:bg-zinc-900/70 transition-all ${styles.bg}`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-zinc-100 leading-tight">{idea.title}</h3>
                <span className={`shrink-0 px-2 py-0.5 rounded text-[10px] border font-medium ${styles.badge}`}>
                  {idea.difficulty}
                </span>
              </div>

              {/* Problem */}
              <p className="text-xs text-zinc-400 leading-relaxed">{idea.problem}</p>

              {/* Features */}
              {idea.features?.length > 0 && (
                <div>
                  <p className="text-[10px] text-zinc-600 uppercase tracking-wider mb-1.5">Features</p>
                  <div className="flex flex-col gap-1">
                    {idea.features.slice(0, 3).map((f, fi) => (
                      <div key={fi} className="flex items-center gap-2">
                        <div className="w-1 h-1 rounded-full bg-indigo-500/60 shrink-0" />
                        <span className="text-xs text-zinc-400">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tech stack */}
              {idea.techStack?.length > 0 && (
                <div>
                  <div className="flex items-center gap-1 mb-1.5">
                    <Code2 className="w-3 h-3 text-zinc-600" />
                    <p className="text-[10px] text-zinc-600 uppercase tracking-wider">Tech Stack</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {idea.techStack.map((t, ti) => (
                      <span key={ti} className="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700/60 text-xs text-zinc-400">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
