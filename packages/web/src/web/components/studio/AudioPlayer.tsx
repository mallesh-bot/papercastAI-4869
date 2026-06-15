import { useEffect, useRef, useState, useCallback } from "react";
import WaveSurfer from "wavesurfer.js";
import { Play, Pause, Volume2, VolumeX, RotateCcw, Download } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  audioUrl: string | null;
  onTimeUpdate?: (time: number) => void;
  duration?: number;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function AudioPlayer({ audioUrl, onTimeUpdate, duration }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WaveSurfer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration ?? 0);
  const [ready, setReady] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    if (!audioUrl || !containerRef.current) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: "#3f3f46",
      progressColor: "#818cf8",
      cursorColor: "#818cf8",
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      height: 56,
      normalize: true,
      interact: true,
    });

    ws.load(audioUrl);

    ws.on("ready", () => {
      setReady(true);
      setTotalDuration(ws.getDuration());
      // Store ref to the underlying audio element for playback rate
      const media = ws.getMediaElement();
      if (media) {
        audioRef.current = media as HTMLAudioElement;
        media.playbackRate = playbackRate;
      }
    });

    ws.on("timeupdate", (t) => {
      setCurrentTime(t);
      onTimeUpdate?.(t);
    });

    ws.on("play", () => setPlaying(true));
    ws.on("pause", () => setPlaying(false));
    ws.on("finish", () => setPlaying(false));

    wsRef.current = ws;
    ws.setVolume(volume);

    return () => {
      ws.destroy();
      wsRef.current = null;
      audioRef.current = null;
    };
  }, [audioUrl]);

  // Apply speed change instantly — no re-generation
  const handleSpeedChange = useCallback((speed: number) => {
    setPlaybackRate(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, []);

  const togglePlay = useCallback(() => {
    wsRef.current?.playPause();
  }, []);

  const toggleMute = useCallback(() => {
    if (!wsRef.current) return;
    const next = !muted;
    wsRef.current.setMuted(next);
    setMuted(next);
  }, [muted]);

  const restart = useCallback(() => {
    wsRef.current?.seekTo(0);
    wsRef.current?.play();
  }, []);

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    wsRef.current?.setVolume(v);
  };

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  if (!audioUrl) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 flex flex-col items-center gap-2">
        <div className="flex items-center gap-2 text-zinc-500">
          <Volume2 className="w-4 h-4" />
          <span className="text-sm">Demo audio not available</span>
        </div>
        <p className="text-zinc-600 text-xs text-center">
          Upload your own PDF to generate real audio
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col gap-4">
      {/* Waveform */}
      <div ref={containerRef} className={`transition-opacity ${ready ? "opacity-100" : "opacity-30"}`} />

      {/* Controls row */}
      <div className="flex items-center gap-4">
        <button
          onClick={restart}
          className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
          title="Restart"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <motion.button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-indigo-500 hover:bg-indigo-400 flex items-center justify-center text-white transition-colors"
          whileTap={{ scale: 0.92 }}
          disabled={!ready}
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </motion.button>

        <div className="flex-1 flex items-center gap-2 text-xs text-zinc-500 font-mono">
          <span>{fmt(currentTime)}</span>
          <span>/</span>
          <span>{fmt(totalDuration)}</span>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={toggleMute} className="text-zinc-500 hover:text-zinc-300 transition-colors">
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={handleVolume}
            className="w-16 accent-indigo-500"
          />
        </div>

        <a
          href={audioUrl}
          download="papercast-podcast.mp3"
          className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
          title="Download"
        >
          <Download className="w-4 h-4" />
        </a>
      </div>

      {/* Playback speed — instant frontend control, no API call */}
      <div className="flex items-center gap-2 pt-1 border-t border-zinc-800/60">
        <span className="text-[11px] text-zinc-600 mr-1">Speed</span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => handleSpeedChange(s)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              playbackRate === s
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 border border-transparent"
            }`}
          >
            {s === 1 ? "1×" : `${s}×`}
          </button>
        ))}
      </div>
    </div>
  );
}
