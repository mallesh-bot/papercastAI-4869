import { motion } from "framer-motion";
import { BookOpen, ArrowRight, Loader2 } from "lucide-react";
import type { RelatedTopic } from "../../stores/studio";

const DIFF_STYLES: Record<string, string> = {
  Beginner: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  Medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  Advanced: "text-red-400 bg-red-500/10 border-red-500/20",
};

const ORDER_LABEL: Record<number, string> = {
  1: "Start here",
  2: "Then",
  3: "Then",
  4: "Then",
  5: "Then",
  6: "Finally",
};

interface Props {
  topics: RelatedTopic[];
  loading?: boolean;
}

export default function ContinueLearning({ topics, loading }: Props) {
  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-zinc-600">
        <Loader2 className="w-6 h-6 animate-spin" />
        <p className="text-sm">Generating recommendations...</p>
      </div>
    );
  }

  if (!topics || topics.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-zinc-600">
        <BookOpen className="w-6 h-6" />
        <p className="text-sm">No recommendations yet.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <BookOpen className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium text-zinc-300">Continue Learning</span>
        <span className="text-xs text-zinc-600 ml-1">based on this paper</span>
      </div>

      <div className="flex flex-col gap-3">
        {[...topics].sort((a, b) => a.order - b.order).map((t, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            className="flex items-start gap-4 p-4 rounded-xl border border-zinc-800/60 bg-zinc-900/40 hover:border-zinc-700 transition-colors group"
          >
            {/* Order badge */}
            <div className="flex flex-col items-center gap-0.5 shrink-0 w-10 mt-0.5">
              <div className="w-7 h-7 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <span className="text-indigo-400 text-xs font-semibold">{t.order}</span>
              </div>
              <span className="text-[9px] text-zinc-600 text-center leading-tight">
                {ORDER_LABEL[t.order] ?? ""}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-sm font-medium text-zinc-200">{t.topic}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] border font-medium ${DIFF_STYLES[t.difficulty] ?? "text-zinc-400 bg-zinc-800 border-zinc-700"}`}>
                  {t.difficulty}
                </span>
              </div>
              <p className="text-xs text-zinc-500 leading-relaxed">{t.why}</p>
            </div>

            <ArrowRight className="w-4 h-4 text-zinc-700 group-hover:text-indigo-400 transition-colors shrink-0 mt-0.5" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
