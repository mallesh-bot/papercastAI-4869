import { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, Zap, Globe, Clock, Mic } from "lucide-react";
import { useStudioStore, PodcastMode, PodcastLanguage, PodcastTone } from "../../stores/studio";

const MODES: { id: PodcastMode; label: string; desc: string; emoji: string }[] = [
  { id: "eli12", label: "ELI12", desc: "Simple & fun", emoji: "🧒" },
  { id: "student", label: "Student", desc: "Clear breakdown", emoji: "📚" },
  { id: "researcher", label: "Researcher", desc: "Deep technical", emoji: "🔬" },
  { id: "investor", label: "Investor", desc: "Business focus", emoji: "💼" },
];

const LANGUAGES: { id: PodcastLanguage; label: string; flag: string }[] = [
  { id: "en", label: "English", flag: "🇺🇸" },
  { id: "hi", label: "Hindi", flag: "🇮🇳" },
  { id: "ja", label: "Japanese", flag: "🇯🇵" },
  { id: "zh", label: "Chinese", flag: "🇨🇳" },
  { id: "es", label: "Spanish", flag: "🇪🇸" },
  { id: "fr", label: "French", flag: "🇫🇷" },
  { id: "de", label: "German", flag: "🇩🇪" },
];

const DURATIONS: { value: number; label: string; desc: string }[] = [
  { value: 5, label: "5 min", desc: "Quick" },
  { value: 10, label: "10 min", desc: "Standard" },
  { value: 15, label: "15 min", desc: "Deep" },
  { value: 20, label: "20 min", desc: "Full" },
];

const TONES: { id: PodcastTone; label: string; desc: string; icon: string }[] = [
  { id: "conversational", label: "Conversational", desc: "Friendly back-and-forth", icon: "💬" },
  { id: "academic", label: "Academic", desc: "Formal & precise", icon: "🎓" },
  { id: "engaging", label: "Engaging", desc: "Storytelling & vivid", icon: "📖" },
  { id: "professional", label: "Professional", desc: "Business style", icon: "💼" },
];

export interface UploadStartParams {
  file: File;
  mode: PodcastMode;
  language: PodcastLanguage;
  durationMins: number;
  tone: PodcastTone;
  voiceSpeed: "1.0";
}

interface Props {
  onStart: (params: UploadStartParams) => void;
  isUploading: boolean;
  uploadProgress: number;
}


function SectionLabel({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-zinc-500">{icon}</span>
      <p className="text-zinc-500 text-xs uppercase tracking-widest">{children}</p>
    </div>
  );
}

export default function UploadPortal({ onStart, isUploading, uploadProgress }: Props) {
  const {
    mode, setMode,
    language, setLanguage,
    durationMins, setDurationMins,
    tone, setTone,
  } = useStudioStore();

  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f?.type === "application/pdf") setSelectedFile(f);
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setSelectedFile(f);
  };

  const handleGenerate = () => {
    if (!selectedFile || isUploading) return;
    onStart({ file: selectedFile, mode, language, durationMins, tone, voiceSpeed: "1.0" });
  };

  return (
    <div className="flex flex-col gap-7 w-full max-w-2xl mx-auto">

      {/* --- PODCAST STYLE --- */}
      <div>
        <SectionLabel icon={<Mic className="w-3.5 h-3.5" />}>Podcast Style</SectionLabel>
        <div className="grid grid-cols-4 gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={`p-3 rounded-xl border text-center transition-all ${
                mode === m.id
                  ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-300"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <div className="text-lg mb-1">{m.emoji}</div>
              <div className="text-xs font-medium">{m.label}</div>
              <div className="text-[10px] text-zinc-500 mt-0.5">{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* --- LANGUAGE --- */}
      <div>
        <SectionLabel icon={<Globe className="w-3.5 h-3.5" />}>Language</SectionLabel>
        <div className="grid grid-cols-7 gap-1.5">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => setLanguage(l.id)}
              className={`flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl border text-center transition-all ${
                language === l.id
                  ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-300"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <span className="text-base">{l.flag}</span>
              <span className="text-[10px] font-medium leading-none">{l.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* --- DURATION --- */}
      <div>
        <SectionLabel icon={<Clock className="w-3.5 h-3.5" />}>Duration</SectionLabel>
        <div className="grid grid-cols-4 gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d.value}
              onClick={() => setDurationMins(d.value)}
              className={`flex flex-col items-center py-2.5 rounded-xl border text-center transition-all ${
                durationMins === d.value
                  ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-300"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <span className="text-sm font-semibold">{d.label}</span>
              <span className="text-[10px] text-zinc-500">{d.desc}</span>
            </button>
          ))}
        </div>
      </div>

      {/* --- TONE --- */}
      <div>
        <SectionLabel icon={<span className="text-xs">🎭</span>}>Tone</SectionLabel>
        <div className="grid grid-cols-4 gap-2">
          {TONES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTone(t.id)}
              className={`p-3 rounded-xl border text-center transition-all ${
                tone === t.id
                  ? "border-indigo-500/60 bg-indigo-500/10 text-indigo-300"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700"
              }`}
            >
              <div className="text-lg mb-1">{t.icon}</div>
              <div className="text-xs font-medium">{t.label}</div>
              <div className="text-[10px] text-zinc-500 mt-0.5 leading-tight">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* --- DROP ZONE --- */}
      <motion.div
        className={`relative rounded-2xl border-2 border-dashed transition-all cursor-pointer overflow-hidden ${
          dragOver
            ? "border-indigo-400/80 bg-indigo-500/10"
            : selectedFile
            ? "border-indigo-500/40 bg-indigo-500/5"
            : "border-zinc-700/60 bg-zinc-900/30 hover:border-zinc-600"
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !selectedFile && fileRef.current?.click()}
        whileHover={{ scale: 1.003 }}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={handleFile}
        />

        <div className="flex flex-col items-center gap-3 py-9 px-6">
          <AnimatePresence mode="wait">
            {selectedFile ? (
              <motion.div
                key="file"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex flex-col items-center gap-2"
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-indigo-400" />
                </div>
                <p className="text-zinc-200 text-sm font-medium truncate max-w-xs">{selectedFile.name}</p>
                <p className="text-zinc-500 text-xs">{(selectedFile.size / 1024 / 1024).toFixed(1)} MB</p>
                <button
                  onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                  className="text-xs text-zinc-600 hover:text-zinc-400 mt-1 transition-colors"
                >
                  Change file
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-2"
              >
                <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center">
                  <Upload className="w-5 h-5 text-zinc-500" />
                </div>
                <p className="text-zinc-300 text-sm">Drop your PDF here</p>
                <p className="text-zinc-600 text-xs">or click to browse · max 25MB</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Upload progress bar */}
        {isUploading && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-800">
            <motion.div
              className="h-full bg-indigo-500"
              animate={{ width: `${uploadProgress}%` }}
              transition={{ type: "spring", stiffness: 60 }}
            />
          </div>
        )}
      </motion.div>

      {/* --- CTA --- */}
      <motion.button
        disabled={!selectedFile || isUploading}
        onClick={handleGenerate}
        className={`flex items-center justify-center gap-2 py-4 rounded-xl font-medium transition-all ${
          selectedFile && !isUploading
            ? "bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/20"
            : "bg-zinc-800 text-zinc-600 cursor-not-allowed"
        }`}
        whileTap={selectedFile && !isUploading ? { scale: 0.98 } : {}}
      >
        {isUploading ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <Zap className="w-4 h-4" />
            Generate Podcast
          </>
        )}
      </motion.button>
    </div>
  );
}
