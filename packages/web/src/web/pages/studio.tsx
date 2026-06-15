import { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Headphones, RefreshCw, Download, FileText, Copy, Check } from "lucide-react";
import { useStudioStore } from "../stores/studio";
import UploadPortal, { UploadStartParams } from "../components/upload/UploadPortal";
import ProcessingView from "../components/upload/ProcessingView";
import AudioPlayer from "../components/studio/AudioPlayer";
import Transcript from "../components/studio/Transcript";
import ChatPanel from "../components/studio/ChatPanel";
import InsightsPanel from "../components/studio/InsightsPanel";
import ResearchTimeline from "../components/studio/ResearchTimeline";
import ContinueLearning from "../components/studio/ContinueLearning";
import HackathonIdeas from "../components/studio/HackathonIdeas";
import { StudioLoader } from "../components/shared";

type Tab = "insights" | "transcript" | "chat" | "timeline" | "learn" | "build";

const LANG_LABELS: Record<string, string> = {
  en: "English", hi: "Hindi", ja: "Japanese",
  zh: "Chinese", es: "Spanish", fr: "French", de: "German",
};

export default function Studio() {
  const [location, navigate] = useLocation();
  const {
    state,
    podcastData,
    language,
    durationMins,
    tone,
    voiceSpeed,
    setUploading,
    setProcessing,
    setReady,
    setDemo,
    setPodcastData,
    reset,
  } = useStudioStore();

  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("insights");
  const [currentTime, setCurrentTime] = useState(0);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [copied, setCopied] = useState(false);

  // Read ?demo= param
  const params = new URLSearchParams(location.split("?")[1] ?? "");
  const demoId = params.get("demo");

  // Load demo on mount if param present
  useEffect(() => {
    if (!demoId) return;
    if (state.phase === "demo" && podcastData) return;

    setLoadingDemo(true);
    fetch(`/api/demo/${demoId}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error?.message ?? "Demo not found");
        setDemo(demoId);
        setPodcastData(json.data);
      })
      .catch((e) => setError(e.message ?? "Failed to load demo"))
      .finally(() => setLoadingDemo(false));
  }, [demoId]);

  // After processing → load podcast data
  useEffect(() => {
    if (state.phase !== "ready") return;
    const { jobId } = state;
    setError(null);
    fetch(`/api/podcast/${jobId}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) throw new Error(json.error?.message ?? "Failed to load podcast");
        setPodcastData(json.data);
      })
      .catch((e) => {
        const msg = e instanceof Error ? e.message : "Failed to load podcast data";
        setError(msg);
        reset(); // go back to idle so user can retry
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, (state as { jobId?: string }).jobId]);

  // Upload + start processing
  const handleStart = useCallback(
    async ({ file, mode, language, durationMins, tone, voiceSpeed }: UploadStartParams) => {
      setError(null);
      try {
        // 1. Get presigned URL
        setUploading(5);
        const presignRes = await fetch("/api/upload/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size }),
        });
        const presign = await presignRes.json();
        if (!presign.success) throw new Error(presign.error?.message ?? "Failed to get upload URL");

        const { url, key } = presign.data;

        // 2. Upload to S3
        setUploading(20);
        const xhr = new XMLHttpRequest();
        await new Promise<void>((resolve, reject) => {
          xhr.open("PUT", url);
          xhr.setRequestHeader("Content-Type", file.type);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = 20 + Math.floor((e.loaded / e.total) * 70);
              setUploading(pct);
            }
          };
          xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error("S3 upload failed")));
          xhr.onerror = () => reject(new Error("Network error during upload"));
          xhr.send(file);
        });

        setUploading(95);

        // 3. Start processing
        const startRes = await fetch("/api/process/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfKey: key, mode, language, durationMins, tone, voiceSpeed }),
        });
        const start = await startRes.json();
        if (!start.success) throw new Error(start.error?.message ?? "Failed to start processing");

        const { jobId, podcastId } = start.data;
        setUploading(100);
        setTimeout(() => setProcessing(jobId, podcastId, "Starting...", 0), 200);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Upload failed";
        setError(msg);
        reset();
      }
    },
    []
  );

  const handleProcessingComplete = useCallback(() => {
    if (state.phase === "processing") {
      setReady(state.jobId, state.podcastId);
    }
  }, [state]);

  const handleReset = () => {
    reset();
    setError(null);
    navigate("/studio");
  };

  // Export: Download Transcript
  const handleDownloadTranscript = () => {
    if (!podcastData) return;
    const text = podcastData.transcriptText
      ?? podcastData.conversation.map((l) => `[${l.speaker}]: ${l.text}`).join("\n\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${podcastData.title ?? "transcript"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export: Copy Summary (takeaways)
  const handleCopySummary = async () => {
    if (!podcastData) return;
    const text = podcastData.takeaways.map((t, i) => `${i + 1}. ${t}`).join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDemo = state.phase === "demo";
  const podcastReady = (state.phase === "ready" || state.phase === "demo") && podcastData;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* NAV */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 border-b border-zinc-800/60 backdrop-blur-md bg-[#0a0a0a]/80">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="w-px h-4 bg-zinc-800" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
              <Headphones className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <span className="text-zinc-300 text-sm font-medium">
              {podcastData?.title ?? "PaperCast Studio"}
            </span>
            {isDemo && (
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] uppercase tracking-wider">
                Demo
              </span>
            )}
          </div>
        </div>
        {(podcastReady || error) && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            New Paper
          </button>
        )}
      </nav>

      <div className="pt-16 px-4 md:px-6 max-w-6xl mx-auto">
        {/* ERROR */}
        {error && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <div className="p-6 rounded-2xl border border-red-500/20 bg-red-500/5 text-center max-w-md">
              <p className="text-red-400 mb-3">{error}</p>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-xl bg-red-500/10 text-red-300 border border-red-500/20 hover:bg-red-500/20 text-sm transition-colors"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* IDLE — Upload Portal */}
        {!error && state.phase === "idle" && !demoId && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center min-h-[80vh] py-12"
          >
            <div className="text-center mb-10">
              <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">Upload your paper</h1>
              <p className="text-zinc-500">Customise style, drop your PDF, and we'll make it a podcast.</p>
            </div>
            <UploadPortal
              onStart={handleStart}
              isUploading={false}
              uploadProgress={0}
            />
          </motion.div>
        )}

        {/* UPLOADING */}
        {!error && state.phase === "uploading" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center min-h-[80vh] py-12"
          >
            <div className="text-center mb-10">
              <h1 className="text-3xl font-bold text-white mb-3">Uploading your paper</h1>
              <p className="text-zinc-500">Hang tight...</p>
            </div>
            <UploadPortal
              onStart={handleStart}
              isUploading={true}
              uploadProgress={state.progress}
            />
          </motion.div>
        )}

        {/* PROCESSING */}
        {!error && state.phase === "processing" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center min-h-[80vh] py-12"
          >
            <div className="text-center mb-10">
              <h1 className="text-3xl font-bold text-white mb-3">Generating your podcast</h1>
              <p className="text-zinc-500">Takes about 60–90 seconds</p>
            </div>
            <ProcessingView
              jobId={state.jobId}
              podcastId={state.podcastId}
              onComplete={handleProcessingComplete}
              onError={(msg) => setError(msg)}
            />
          </motion.div>
        )}

        {/* LOADING DEMO */}
        {!error && loadingDemo && (
          <div className="flex items-center justify-center min-h-[80vh]">
            <StudioLoader label="Loading demo..." />
          </div>
        )}

        {/* STUDIO — Ready/Demo */}
        {!error && podcastReady && podcastData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-8 flex flex-col gap-6"
          >
            {/* Title + meta */}
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                {podcastData.title}
              </h1>
              <div className="flex gap-3 mt-2 flex-wrap items-center">
                <span className="text-xs text-zinc-500 capitalize">{podcastData.mode} mode</span>
                <span className="text-zinc-700">·</span>
                <span className="text-xs text-zinc-500">{LANG_LABELS[podcastData.language] ?? podcastData.language}</span>
                <span className="text-zinc-700">·</span>
                <span className="text-xs text-zinc-500">{podcastData.durationMins} min</span>
                <span className="text-zinc-700">·</span>
                <span className="text-xs text-zinc-500 capitalize">{podcastData.tone}</span>
                <span className="text-zinc-700">·</span>
                <span className="text-xs text-zinc-500">{podcastData.voiceSpeed}× speed</span>
                <span className="text-zinc-700">·</span>
                <span className="text-xs text-zinc-500">{podcastData.difficulty}</span>
              </div>
            </div>

            {/* Audio player */}
            <AudioPlayer
              audioUrl={podcastData.audioUrl}
              onTimeUpdate={setCurrentTime}
              duration={podcastData.duration}
            />

            {/* Export bar */}
            <div className="flex gap-3 flex-wrap">
              {podcastData.audioUrl && (
                <a
                  href={podcastData.audioUrl}
                  download={`${podcastData.title ?? "podcast"}.mp3`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-300 transition-all text-sm font-medium"
                >
                  <Download className="w-4 h-4" />
                  Download MP3
                </a>
              )}
              <button
                onClick={handleDownloadTranscript}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-300 transition-all text-sm font-medium"
              >
                <FileText className="w-4 h-4" />
                Download Transcript
              </button>
              <button
                onClick={handleCopySummary}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-indigo-500/50 hover:text-indigo-300 transition-all text-sm font-medium"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied!" : "Copy Summary"}
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 p-1 rounded-xl bg-zinc-900/60 border border-zinc-800 w-fit flex-wrap">
              {([
                { id: "insights", label: "Insights" },
                { id: "transcript", label: "Transcript" },
                { id: "chat", label: "Ask AI" },
                { id: "timeline", label: "Timeline" },
                { id: "learn", label: "Continue Learning" },
                { id: "build", label: "Hackathon Ideas" },
              ] as { id: Tab; label: string }[]).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    tab === t.id
                      ? "bg-indigo-500 text-white"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6"
              >
                {tab === "insights" && (
                  <InsightsPanel
                    takeaways={podcastData.takeaways}
                    difficulty={podcastData.difficulty}
                    estimatedReadingTime={podcastData.estimatedReadingTime}
                    mode={podcastData.mode}
                    paperOverview={podcastData.paperOverview}
                  />
                )}
                {tab === "transcript" && (
                  <Transcript
                    lines={podcastData.conversation}
                    currentTime={currentTime}
                    onSeek={() => {}}
                  />
                )}
                {tab === "chat" && (
                  <ChatPanel
                    podcastId={podcastData.id}
                    isDemo={isDemo}
                    demoId={isDemo && state.phase === "demo" ? state.demoId : undefined}
                  />
                )}
                {tab === "timeline" && (
                  <ResearchTimeline timeline={podcastData.timeline} />
                )}
                {tab === "learn" && (
                  <ContinueLearning
                    topics={podcastData.continueLearning ?? []}
                    loading={!podcastData.continueLearning?.length}
                  />
                )}
                {tab === "build" && (
                  <HackathonIdeas
                    ideas={podcastData.hackathonIdeas ?? []}
                    loading={!podcastData.hackathonIdeas?.length}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  );
}
