import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStudioStore } from "../../stores/studio";
import { AlertTriangle, RefreshCw } from "lucide-react";

const STAGES = [
  "Extracting text",
  "Chunking & indexing",
  "Generating script",
  "Generating insights",
  "Synthesizing audio",
  "Finalizing",
];

// Map backend stage strings → frontend stage index
function getStageIndex(stage: string): number {
  if (!stage) return 0;
  const s = stage.toLowerCase();
  if (s.includes("extract")) return 0;
  if (s.includes("chunk") || s.includes("index") || s.includes("clean")) return 1;
  if (s.includes("generat") && (s.includes("script") || s.includes("writing") || s.includes("conversation"))) return 2;
  if (s.includes("insight")) return 3;
  if (s.includes("synth") || s.includes("voice") || s.includes("audio") || s.includes("tts")) return 4;
  if (s.includes("final") || s.includes("upload") || s.includes("ready") || s.includes("merging")) return 5;
  if (s.includes("generat")) return 2;
  return 0;
}

// Frontend timeout: 12 minutes (backend is 10min, +2min buffer)
const FRONTEND_TIMEOUT_MS = 12 * 60 * 1000;
// Max consecutive poll failures before giving up
const MAX_CONSECUTIVE_FAILURES = 10;

interface Props {
  jobId: string;
  podcastId: string;
  onComplete: () => void;
  onError: (msg: string) => void;
}

export default function ProcessingView({ jobId, podcastId, onComplete, onError }: Props) {
  const { setProcessing } = useStudioStore();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  const consecutiveFailsRef = useRef(0);
  const startTimeRef = useRef(Date.now());

  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState("Extracting text");
  const [progress, setProgress] = useState(5);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    let isMounted = true;
    completedRef.current = false;
    consecutiveFailsRef.current = 0;
    startTimeRef.current = Date.now();

    const handleError = (msg: string) => {
      if (!isMounted || completedRef.current) return;
      completedRef.current = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setError(msg);
      onError(msg);
    };

    const poll = async () => {
      if (!isMounted || completedRef.current) return;
      try {
        const res = await fetch(`/api/process/status/${jobId}`);

        if (!isMounted || completedRef.current) return;

        if (res.status === 404) {
          consecutiveFailsRef.current += 1;
          if (consecutiveFailsRef.current >= MAX_CONSECUTIVE_FAILURES) {
            handleError("Job not found. Please try again.");
          }
          return;
        }

        if (!res.ok) {
          consecutiveFailsRef.current += 1;
          if (consecutiveFailsRef.current >= MAX_CONSECUTIVE_FAILURES) {
            handleError("Server error while checking status. Please try again.");
          }
          return;
        }

        const json = await res.json();
        consecutiveFailsRef.current = 0; // reset on success

        if (!json.success) {
          handleError(json.error?.message ?? "Processing failed. Please try again.");
          return;
        }

        const { status, stage: jobStage, progress: jobProgress, error: jobError } = json.data;

        const displayStage = jobStage ?? "Processing...";
        const displayProgress = Math.max(5, jobProgress ?? 0);

        setStage(displayStage);
        setProgress(displayProgress);
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
        setProcessing(jobId, podcastId, displayStage, displayProgress);

        if (status === "completed") {
          completedRef.current = true;
          if (intervalRef.current) clearInterval(intervalRef.current);
          if (timeoutRef.current) clearTimeout(timeoutRef.current);
          onComplete();
        } else if (status === "failed") {
          handleError(jobError ?? "Processing failed. Please try a different PDF.");
        }
      } catch {
        consecutiveFailsRef.current += 1;
        if (consecutiveFailsRef.current >= MAX_CONSECUTIVE_FAILURES) {
          handleError("Lost connection to server. Please check your connection and try again.");
        }
      }
    };

    // Frontend hard timeout — prevents eternal loading
    timeoutRef.current = setTimeout(() => {
      handleError(
        "Generation is taking longer than expected (12+ minutes). " +
        "Try a shorter PDF or a smaller duration setting."
      );
    }, FRONTEND_TIMEOUT_MS);

    // First poll immediately, then every 2 seconds
    poll();
    intervalRef.current = setInterval(poll, 2000);

    return () => {
      isMounted = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [jobId, podcastId]);

  const activeStageIdx = getStageIndex(stage);
  const elapsedMin = Math.floor(elapsed / 60);
  const elapsedSec = elapsed % 60;
  const elapsedStr = elapsed > 0
    ? elapsed < 60
      ? `${elapsed}s`
      : `${elapsedMin}m ${elapsedSec}s`
    : null;

  if (error) {
    return (
      <div className="flex flex-col items-center gap-6 w-full max-w-md mx-auto py-12 text-center">
        <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
          <AlertTriangle className="w-7 h-7 text-red-400" />
        </div>
        <div>
          <p className="text-zinc-200 font-semibold text-lg mb-2">Generation Failed</p>
          <p className="text-zinc-400 text-sm leading-relaxed max-w-xs">{error}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-md mx-auto py-8">
      {/* Animated waveform */}
      <div className="flex items-center gap-1 h-12">
        {Array.from({ length: 24 }).map((_, i) => (
          <motion.div
            key={i}
            className="w-1 rounded-full bg-indigo-500"
            animate={{ scaleY: [0.2, 1, 0.2], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.05, ease: "easeInOut" }}
            style={{ height: "40px" }}
          />
        ))}
      </div>

      <div className="text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={stage}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="text-zinc-200 text-lg font-medium"
          >
            {stage}
          </motion.p>
        </AnimatePresence>
        <p className="text-zinc-500 text-sm mt-1">
          {elapsedStr ? `${elapsedStr} elapsed · ` : ""}This takes 60–120 seconds
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 40, damping: 20 }}
        />
      </div>

      {/* Stage list */}
      <div className="w-full flex flex-col gap-2">
        {STAGES.map((s, i) => {
          const done = i < activeStageIdx;
          const active = i === activeStageIdx;
          return (
            <div
              key={s}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all ${
                active ? "bg-indigo-500/10" : ""
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs transition-all flex-shrink-0 ${
                  done
                    ? "bg-indigo-500 border-indigo-500 text-white"
                    : active
                    ? "border-indigo-400 text-indigo-400"
                    : "border-zinc-700 text-zinc-600"
                }`}
              >
                {done ? "✓" : i + 1}
              </div>
              <span
                className={`text-sm ${
                  active ? "text-zinc-200" : done ? "text-zinc-400" : "text-zinc-600"
                }`}
              >
                {s}
              </span>
              {active && (
                <motion.div
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400"
                  animate={{ opacity: [1, 0.2, 1] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
