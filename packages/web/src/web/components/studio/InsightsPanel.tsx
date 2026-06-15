import { motion } from "framer-motion";
import { Lightbulb, Target, FlaskConical, BarChart3, AlertTriangle, Telescope } from "lucide-react";
import type { PaperOverview } from "../../stores/studio";

interface Props {
  takeaways: string[];
  difficulty: string;
  estimatedReadingTime: string;
  mode: string;
  paperOverview?: PaperOverview | null;
}

const DIFFICULTY_COLOR: Record<string, string> = {
  Beginner: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  Intermediate: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  Advanced: "text-red-400 bg-red-500/10 border-red-500/20",
  Expert: "text-violet-400 bg-violet-500/10 border-violet-500/20",
};

function OverviewCard({ icon, label, content }: { icon: React.ReactNode; label: string; content: string }) {
  return (
    <div className="p-4 rounded-xl border border-zinc-800/60 bg-zinc-900/40">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-indigo-400">{icon}</span>
        <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-sm text-zinc-300 leading-relaxed">{content}</p>
    </div>
  );
}

export default function InsightsPanel({ takeaways, difficulty, estimatedReadingTime, mode, paperOverview }: Props) {
  const diffClass = DIFFICULTY_COLOR[difficulty] ?? "text-zinc-400 bg-zinc-800 border-zinc-700";

  return (
    <div className="flex flex-col gap-6">
      {/* Stats row */}
      <div className="flex gap-3 flex-wrap">
        <div className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${diffClass}`}>
          {difficulty}
        </div>
        <div className="px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-400">
          {estimatedReadingTime} read
        </div>
        <div className="px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-400 capitalize">
          {mode} mode
        </div>
      </div>

      {/* Paper Overview section */}
      {paperOverview && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Target className="w-4 h-4 text-indigo-400" />
            <span className="text-sm font-medium text-zinc-300">Paper Overview</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <OverviewCard
              icon={<Target className="w-3.5 h-3.5" />}
              label="Objective"
              content={paperOverview.objective}
            />
            <OverviewCard
              icon={<FlaskConical className="w-3.5 h-3.5" />}
              label="Methodology"
              content={paperOverview.methodology}
            />
            <OverviewCard
              icon={<BarChart3 className="w-3.5 h-3.5" />}
              label="Results"
              content={paperOverview.results}
            />
            <OverviewCard
              icon={<AlertTriangle className="w-3.5 h-3.5" />}
              label="Limitations"
              content={paperOverview.limitations}
            />
            <div className="md:col-span-2">
              <OverviewCard
                icon={<Telescope className="w-3.5 h-3.5" />}
                label="Future Scope"
                content={paperOverview.futureScope}
              />
            </div>
          </div>

          {/* Key Findings */}
          {paperOverview.keyFindings?.length > 0 && (
            <div className="mt-4 p-4 rounded-xl border border-zinc-800/60 bg-zinc-900/40">
              <div className="flex items-center gap-2 mb-3">
                <Lightbulb className="w-3.5 h-3.5 text-indigo-400" />
                <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Key Findings</span>
              </div>
              <div className="flex flex-col gap-2">
                {paperOverview.keyFindings.map((f, i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/60 shrink-0 mt-1.5" />
                    <p className="text-sm text-zinc-300 leading-relaxed">{f}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Takeaways */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-medium text-zinc-300">Key Takeaways</span>
        </div>
        <div className="flex flex-col gap-2">
          {takeaways.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex gap-3 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/60"
            >
              <div className="w-5 h-5 rounded-full bg-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-indigo-400 text-[10px] font-bold">{i + 1}</span>
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed">{t}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
