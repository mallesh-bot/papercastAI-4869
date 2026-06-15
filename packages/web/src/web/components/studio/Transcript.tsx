import { useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Line {
  speaker: string;
  text: string;
  startTime: number;
}

interface Props {
  lines: Line[];
  currentTime: number;
  onSeek?: (time: number) => void;
}

export default function Transcript({ lines, currentTime, onSeek }: Props) {
  const activeRef = useRef<HTMLDivElement>(null);

  const activeIdx = lines.reduce((acc, line, i) => {
    if (line.startTime <= currentTime) return i;
    return acc;
  }, 0);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeIdx]);

  if (!lines.length) {
    return (
      <div className="text-center py-8 text-zinc-600 text-sm">
        No transcript available
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
      {lines.map((line, i) => {
        const active = i === activeIdx;
        const isHost = line.speaker === "host" || line.speaker === "Host A" || i % 2 === 0;
        return (
          <motion.div
            key={i}
            ref={active ? activeRef : null}
            onClick={() => onSeek?.(line.startTime)}
            className={`flex gap-3 p-3 rounded-lg cursor-pointer transition-all ${
              active
                ? "bg-indigo-500/10 border border-indigo-500/20"
                : "hover:bg-zinc-800/50"
            }`}
            initial={false}
            animate={{ opacity: i < activeIdx ? 0.5 : 1 }}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                isHost
                  ? "bg-indigo-500/20 text-indigo-300"
                  : "bg-violet-500/20 text-violet-300"
              }`}
            >
              {isHost ? "H" : "G"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`text-[11px] font-medium ${
                    isHost ? "text-indigo-400" : "text-violet-400"
                  }`}
                >
                  {isHost ? "Host" : "Guest"}
                </span>
                <span className="text-zinc-600 text-[10px] font-mono">
                  {Math.floor(line.startTime / 60)}:{(line.startTime % 60).toString().padStart(2, "0")}
                </span>
              </div>
              <p className={`text-sm leading-relaxed ${active ? "text-zinc-100" : "text-zinc-400"}`}>
                {line.text}
              </p>
            </div>
          </motion.div>
        );
      })}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 2px; }
      `}</style>
    </div>
  );
}
