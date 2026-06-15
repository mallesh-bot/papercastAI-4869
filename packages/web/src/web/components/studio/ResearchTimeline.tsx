import { motion } from "framer-motion";
import { Clock } from "lucide-react";

interface TimelineEvent {
  year: string;
  event: string;
}

interface Props {
  timeline: TimelineEvent[];
}

export default function ResearchTimeline({ timeline }: Props) {
  if (!timeline?.length) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium text-zinc-300">Research Timeline</span>
      </div>
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-[60px] top-0 bottom-0 w-px bg-zinc-800" />

        <div className="flex flex-col gap-5">
          {timeline.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex gap-4 items-start"
            >
              {/* Year label */}
              <div className="w-[52px] text-right shrink-0">
                <span className="text-xs font-mono text-indigo-400">{item.year}</span>
              </div>

              {/* Dot */}
              <div className="relative flex items-center justify-center shrink-0 mt-1" style={{ width: "16px" }}>
                <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 ring-2 ring-indigo-500/20 z-10" />
              </div>

              {/* Event */}
              <p className="text-sm text-zinc-400 leading-relaxed pt-0.5">{item.event}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
