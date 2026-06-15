import { generateText } from "ai";
import { z } from "zod";
import { model } from "../lib/gateway";
import { log } from "../lib/logger";

export type PodcastMode = "eli12" | "student" | "researcher" | "investor";
export type PodcastTone = "academic" | "conversational" | "engaging" | "professional";
export type PodcastLanguage = "en" | "hi" | "es" | "fr" | "de" | "ja" | "zh";

const ConversationItem = z.object({
  speaker: z.enum(["Host A", "Host B"]),
  text: z.string().min(5),
  startTime: z.number().default(0),
  endTime: z.number().default(0),
});

const TimelineItem = z.object({
  year: z.string(),
  event: z.string(),
});

export const PodcastScriptSchema = z.object({
  title: z.string(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  duration: z.string(),
  estimatedReadingTime: z.string(),
  takeaways: z.array(z.string()).min(3).max(8),
  timeline: z.array(TimelineItem).min(1),
  conversation: z.array(ConversationItem).min(8),
});

export type PodcastScript = z.infer<typeof PodcastScriptSchema>;

// ─── Mode instructions ────────────────────────────────────────────────────────
const MODE_INSTRUCTIONS: Record<PodcastMode, string> = {
  eli12: "Use extremely simple language as if explaining to a 12-year-old. Use lots of analogies, relatable examples, and avoid jargon completely.",
  student: "Use balanced language appropriate for an undergraduate student. Explain technical terms when first used. Build intuition before depth.",
  researcher: "Use full technical depth. Assume PhD-level background. Include methodology details, statistical significance, limitations, and future directions.",
  investor: "Focus on market impact, real-world applications, competitive advantages, and investment implications. Lead with the 'so what'.",
};

// ─── Tone instructions ────────────────────────────────────────────────────────
const TONE_INSTRUCTIONS: Record<PodcastTone, string> = {
  academic: "Maintain formal, research-focused language. Use precise scientific terminology. The conversation should feel like a recorded academic seminar.",
  conversational: "Keep it a natural, flowing podcast conversation. Include light humor, short affirmations ('Exactly!', 'Right'), and natural interruptions. Feels like two friends discussing something fascinating.",
  engaging: "Use a storytelling arc. Build narrative tension, use vivid analogies, pose rhetorical questions to the listener, and keep energy high throughout. Prioritize 'aha' moments.",
  professional: "Present information with clarity and authority. Business-appropriate tone. Organized like a structured executive briefing.",
};

// ─── Duration controls ────────────────────────────────────────────────────────
interface DurationConfig {
  turnCount: string;
  depth: string;
  sections: string;
  maxInputChars: number;
}

const DURATION_CONFIGS: Record<number, DurationConfig> = {
  5: {
    turnCount: "10-14 conversation turns",
    depth: "Concise overview. Cover only the key problem, main finding, and one practical implication.",
    sections: "Introduction → Core finding → One key implication → Wrap-up",
    maxInputChars: 5000,
  },
  10: {
    turnCount: "18-24 conversation turns",
    depth: "Balanced coverage. Cover background, core methodology, main results, and implications.",
    sections: "Introduction → Background → Methods (brief) → Results → Implications → Wrap-up",
    maxInputChars: 8000,
  },
  15: {
    turnCount: "28-36 conversation turns",
    depth: "Detailed discussion. Cover background, problem, methodology, experiments, results, limitations.",
    sections: "Introduction → Background → Problem → Methods → Experiments → Results → Limitations → Conclusion",
    maxInputChars: 10000,
  },
  20: {
    turnCount: "40-55 conversation turns",
    depth: "Deep dive. Cover all sections thoroughly: background context, problem statement, methodology in detail, all experiments, results analysis, limitations, comparison with prior work, and future directions.",
    sections: "Introduction → Historical Context → Problem Statement → Methodology (detailed) → Experiments (all) → Results Analysis → Comparison with Prior Work → Limitations → Future Directions → Conclusion",
    maxInputChars: 12000,
  },
};

// ─── Language settings ────────────────────────────────────────────────────────
const LANGUAGE_NAMES: Record<PodcastLanguage, string> = {
  en: "English",
  hi: "Hindi",
  es: "Spanish",
  fr: "French",
  de: "German",
  ja: "Japanese",
  zh: "Chinese (Simplified)",
};

// ─── JSON extractor ───────────────────────────────────────────────────────────
function extractJson(raw: string): string {
  let s = raw.replace(/^```(?:json)?\s*/im, "").replace(/\s*```\s*$/im, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    s = s.slice(start, end + 1);
  }
  return s;
}

// ─── Main generation function ─────────────────────────────────────────────────
export async function generatePodcastScript(
  text: string,
  mode: PodcastMode,
  jobId?: string,
  options?: {
    durationMins?: number;
    tone?: PodcastTone;
    language?: PodcastLanguage;
  }
): Promise<PodcastScript> {
  const durationMins = options?.durationMins ?? 10;
  const tone = options?.tone ?? "conversational";
  const language = options?.language ?? "en";

  const modeInstr = MODE_INSTRUCTIONS[mode];
  const toneInstr = TONE_INSTRUCTIONS[tone];
  const durConfig = DURATION_CONFIGS[durationMins] ?? DURATION_CONFIGS[10];
  const langName = LANGUAGE_NAMES[language];
  const isEnglish = language === "en";

  const docSlice = text.slice(0, durConfig.maxInputChars);

  const languageInstr = isEnglish
    ? ""
    : `\nLANGUAGE REQUIREMENT: Generate the ENTIRE podcast script in ${langName}. All host dialogue, title, takeaways, and timeline entries must be in ${langName}. Maintain scientific accuracy while using natural, native-sounding ${langName}. Do not translate literally — write as a native ${langName} speaker would naturally speak.`;

  const prompt = `You are creating a ${durationMins}-minute podcast episode from a research paper. Two hosts discuss it naturally.

Host A: Sarah — curious, asks questions the audience would ask.  
Host B: Dr. James — the domain expert who explains clearly.

━━ STYLE ━━
Mode: ${mode.toUpperCase()} — ${modeInstr}

Tone: ${tone.toUpperCase()} — ${toneInstr}

━━ LENGTH & DEPTH ━━
Target duration: ${durationMins} minutes of audio
Number of turns: ${durConfig.turnCount}
Depth: ${durConfig.depth}
Structure to follow: ${durConfig.sections}${languageInstr}

━━ RESEARCH PAPER ━━
${docSlice}

━━ OUTPUT FORMAT ━━
Return ONLY valid JSON — no markdown, no code fences, no commentary before or after.

{
  "title": "podcast episode title (in ${langName})",
  "difficulty": "Beginner",
  "duration": "~${durationMins} min",
  "estimatedReadingTime": "~20 min",
  "takeaways": ["key point 1", "key point 2", "key point 3"],
  "timeline": [{"year": "2020", "event": "description"}],
  "conversation": [
    {"speaker": "Host A", "text": "...", "startTime": 0, "endTime": 8},
    {"speaker": "Host B", "text": "...", "startTime": 8, "endTime": 30}
  ]
}

Rules:
- difficulty must be exactly: "Beginner", "Intermediate", or "Advanced"
- startTime/endTime are cumulative seconds (estimate ~1.8 chars/sec for speech)
- Alternate between Host A and Host B naturally
- All text content must be in ${langName}
- Return raw JSON only`;

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    log({ jobId, stage: "script_generation", status: "start", meta: { attempt, durationMins, tone, language } });
    try {
      const { text: raw } = await generateText({ model, prompt, maxTokens: 6000 });
      const jsonStr = extractJson(raw);
      if (!jsonStr) throw new Error("Empty response from AI model");

      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonStr);
      } catch (parseErr) {
        throw new Error(`JSON parse error: ${parseErr}. First 500 chars: ${jsonStr.slice(0, 500)}`);
      }

      const validated = PodcastScriptSchema.parse(parsed);
      log({
        jobId,
        stage: "script_generation",
        status: "done",
        meta: { turns: validated.conversation.length, title: validated.title, language }
      });
      return validated;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
      log({
        jobId,
        stage: "script_generation",
        status: "failed",
        error: lastError.message.slice(0, 300),
        meta: { attempt }
      });
      if (attempt < 3) await sleep(1500 * attempt);
    }
  }

  throw new Error(`Script generation failed after 3 attempts: ${lastError?.message}`);
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
