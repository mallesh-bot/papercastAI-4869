import { create } from "zustand";
import { persist } from "zustand/middleware";

export type PodcastMode = "eli12" | "student" | "researcher" | "investor";
export type PodcastLanguage = "en" | "hi" | "ja" | "zh" | "es" | "fr" | "de";
export type PodcastTone = "conversational" | "academic" | "engaging" | "professional";
export type PodcastSpeed = "0.75" | "1.0" | "1.25" | "1.5" | "2";

export type StudioState =
  | { phase: "idle" }
  | { phase: "uploading"; progress: number }
  | { phase: "processing"; jobId: string; podcastId: string; stage: string; progress: number }
  | { phase: "ready"; jobId: string; podcastId: string }
  | { phase: "demo"; demoId: string };

export interface RelatedTopic {
  topic: string;
  why: string;
  difficulty: "Beginner" | "Medium" | "Advanced";
  order: number;
}

export interface HackathonIdea {
  title: string;
  problem: string;
  features: string[];
  techStack: string[];
  difficulty: "Easy" | "Medium" | "Hard";
}

export interface PaperOverview {
  topic: string;
  objective: string;
  keyFindings: string[];
  methodology: string;
  results: string;
  limitations: string;
  futureScope: string;
}

export interface PodcastData {
  id: string;
  title: string;
  mode: PodcastMode;
  language: PodcastLanguage;
  durationMins: number;
  tone: PodcastTone;
  voiceSpeed: PodcastSpeed;
  audioUrl: string | null;
  audioKey: string | null;
  duration: number;
  audioSize: number;
  difficulty: string;
  estimatedReadingTime: string;
  takeaways: string[];
  timeline: Array<{ year: string; event: string }>;
  conversation: Array<{ speaker: string; text: string; startTime: number }>;
  transcript: string;
  transcriptText: string | null;
  continueLearning: RelatedTopic[];
  hackathonIdeas: HackathonIdea[];
  paperOverview: PaperOverview | null;
}

interface StudioStore {
  state: StudioState;
  mode: PodcastMode;
  language: PodcastLanguage;
  durationMins: number;
  tone: PodcastTone;
  voiceSpeed: PodcastSpeed;
  podcastData: PodcastData | null;
  chatHistory: Array<{ role: "user" | "assistant"; content: string }>;

  setMode: (mode: PodcastMode) => void;
  setLanguage: (language: PodcastLanguage) => void;
  setDurationMins: (durationMins: number) => void;
  setTone: (tone: PodcastTone) => void;
  setVoiceSpeed: (voiceSpeed: PodcastSpeed) => void;
  setUploading: (progress: number) => void;
  setProcessing: (jobId: string, podcastId: string, stage: string, progress: number) => void;
  setReady: (jobId: string, podcastId: string) => void;
  setDemo: (demoId: string) => void;
  setPodcastData: (data: PodcastData) => void;
  addChatMessage: (role: "user" | "assistant", content: string) => void;
  reset: () => void;
}

export const useStudioStore = create<StudioStore>()(
  persist(
    (set) => ({
      state: { phase: "idle" },
      mode: "student",
      language: "en",
      durationMins: 10,
      tone: "conversational",
      voiceSpeed: "1.0",
      podcastData: null,
      chatHistory: [],

      setMode: (mode) => set({ mode }),
      setLanguage: (language) => set({ language }),
      setDurationMins: (durationMins) => set({ durationMins }),
      setTone: (tone) => set({ tone }),
      setVoiceSpeed: (voiceSpeed) => set({ voiceSpeed }),
      setUploading: (progress) => set({ state: { phase: "uploading", progress } }),
      setProcessing: (jobId, podcastId, stage, progress) =>
        set({ state: { phase: "processing", jobId, podcastId, stage, progress } }),
      setReady: (jobId, podcastId) => set({ state: { phase: "ready", jobId, podcastId } }),
      setDemo: (demoId) => set({ state: { phase: "demo", demoId } }),
      setPodcastData: (data) => set({ podcastData: data }),
      addChatMessage: (role, content) =>
        set((s) => ({ chatHistory: [...s.chatHistory, { role, content }] })),
      reset: () => set({ state: { phase: "idle" }, podcastData: null, chatHistory: [] }),
    }),
    {
      name: "papercast-studio",
      partialize: (s) => ({
        mode: s.mode,
        language: s.language,
        durationMins: s.durationMins,
        tone: s.tone,
        voiceSpeed: s.voiceSpeed,
      }),
    }
  )
);
