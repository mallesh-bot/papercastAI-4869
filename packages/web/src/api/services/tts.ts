import { exec } from "child_process";
import { promisify } from "util";
import { existsSync, statSync, mkdirSync } from "fs";
import { unlink, writeFile } from "fs/promises";
import path from "path";
import { log } from "../lib/logger";

const execAsync = promisify(exec);

// ─── Voice maps per language ──────────────────────────────────────────────────
// Each language has a Female (Host A) and Male (Host B) voice
const LANGUAGE_VOICES: Record<string, { A: string; B: string }> = {
  en: { A: "en-US-JennyNeural",    B: "en-US-GuyNeural" },
  hi: { A: "hi-IN-SwaraNeural",    B: "hi-IN-MadhurNeural" },
  es: { A: "es-ES-ElviraNeural",   B: "es-ES-AlvaroNeural" },
  fr: { A: "fr-FR-DeniseNeural",   B: "fr-FR-HenriNeural" },
  de: { A: "de-DE-AmalaNeural",    B: "de-DE-ConradNeural" },
  ja: { A: "ja-JP-NanamiNeural",   B: "ja-JP-KeitaNeural" },
  zh: { A: "zh-CN-XiaoxiaoNeural", B: "zh-CN-YunyangNeural" },
};

const FALLBACK_VOICES = { A: "en-US-JennyNeural", B: "en-US-GuyNeural" };

// Speed rate map: edge-tts uses +X% or -X% format
const SPEED_RATE_MAP: Record<string, string> = {
  "0.75": "-25%",
  "1.0":  "+0%",
  "1.25": "+25%",
  "1.5":  "+50%",
};

export interface TTSChunk {
  index: number;
  filePath: string;
  speaker: "Host A" | "Host B";
}

function sanitizeText(text: string): string {
  return text
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2500);
}

// ─── ElevenLabs TTS ───────────────────────────────────────────────────────────
// Host A: Rachel (ID: 21m00Tcm4TlvDq8ikWAM), Host B: Adam (ID: pNInz6obpgDQGcFmaJgB)
const ELEVENLABS_VOICES = {
  "Host A": "21m00Tcm4TlvDq8ikWAM", // Rachel
  "Host B": "pNInz6obpgDQGcFmaJgB", // Adam
};

async function generateElevenLabsChunk(
  text: string,
  speaker: "Host A" | "Host B",
  filePath: string,
  voiceSpeed: string,
  jobId?: string
): Promise<void> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY not set");

  const voiceId = ELEVENLABS_VOICES[speaker];
  const stability = 0.5;
  const similarityBoost = 0.75;
  // ElevenLabs speed: 0.7-1.2 range
  const speedMap: Record<string, number> = { "0.75": 0.75, "1.0": 1.0, "1.25": 1.1, "1.5": 1.2 };
  const speed = speedMap[voiceSpeed] ?? 1.0;

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      "Accept": "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: "eleven_multilingual_v2",
      voice_settings: { stability, similarity_boost: similarityBoost, speed },
    }),
    signal: AbortSignal.timeout(90000),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`ElevenLabs API error ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const { writeFile: wf } = await import("fs/promises");
  await wf(filePath, Buffer.from(arrayBuffer));
}

// ─── Edge TTS ─────────────────────────────────────────────────────────────────
async function generateEdgeChunk(
  text: string,
  speaker: "Host A" | "Host B",
  filePath: string,
  textFilePath: string,
  language: string,
  voiceSpeed: string
): Promise<void> {
  const voices = LANGUAGE_VOICES[language] ?? FALLBACK_VOICES;
  const voice = speaker === "Host A" ? voices.A : voices.B;
  const rate = SPEED_RATE_MAP[voiceSpeed] ?? "+0%";

  await writeFile(textFilePath, text, "utf8");
  await execAsync(
    `edge-tts --voice "${voice}" --rate="${rate}" --file "${textFilePath}" --write-media "${filePath}"`,
    { timeout: 90000 }
  );
}

// ─── Main generator ───────────────────────────────────────────────────────────
export async function generateTTSChunks(
  conversation: Array<{ speaker: "Host A" | "Host B"; text: string }>,
  tmpDir: string,
  jobId?: string,
  options?: {
    language?: string;
    voiceSpeed?: string;
    ttsEngine?: string;
  }
): Promise<TTSChunk[]> {
  mkdirSync(tmpDir, { recursive: true });

  const language = options?.language ?? "en";
  const voiceSpeed = options?.voiceSpeed ?? "1.0";
  const ttsEngine = options?.ttsEngine ?? "edge";
  const useElevenLabs = ttsEngine === "elevenlabs" && !!process.env.ELEVENLABS_API_KEY;

  log({
    jobId,
    stage: "tts_generation",
    status: "start",
    meta: { turns: conversation.length, language, voiceSpeed, engine: useElevenLabs ? "elevenlabs" : "edge" }
  });

  const tasks = conversation.map((turn, i) => async (): Promise<TTSChunk | null> => {
    const filePath = path.join(tmpDir, `chunk_${String(i).padStart(4, "0")}.mp3`);
    const textFilePath = path.join(tmpDir, `text_${String(i).padStart(4, "0")}.txt`);
    const text = sanitizeText(turn.text);
    const speaker = (turn.speaker === "Host A" || turn.speaker === "Host B") ? turn.speaker : "Host A";

    if (!text || text.length < 2) {
      log({ jobId, stage: "tts_chunk", status: "skipped", meta: { index: i, reason: "empty" } });
      return null;
    }

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        if (useElevenLabs) {
          await generateElevenLabsChunk(text, speaker, filePath, voiceSpeed, jobId);
        } else {
          await generateEdgeChunk(text, speaker, filePath, textFilePath, language, voiceSpeed);
        }

        if (!existsSync(filePath) || statSync(filePath).size < 100) {
          throw new Error("Output file empty or missing");
        }

        await unlink(textFilePath).catch(() => {});
        return { index: i, filePath, speaker };
      } catch (e) {
        const errMsg = e instanceof Error ? e.message : String(e);
        log({ jobId, stage: "tts_chunk", status: "failed", error: errMsg, meta: { attempt, index: i } });
        if (attempt === 3) {
          await unlink(textFilePath).catch(() => {});
          log({ jobId, stage: "tts_chunk", status: "skipped", meta: { index: i, reason: "max retries exhausted" } });
          return null;
        }
        await sleep(1200 * attempt);
      }
    }
    return null;
  });

  // Run in batches of 4
  const results: TTSChunk[] = [];
  const BATCH = 4;
  for (let i = 0; i < tasks.length; i += BATCH) {
    const batchResults = await Promise.all(tasks.slice(i, i + BATCH).map(fn => fn()));
    for (const r of batchResults) {
      if (r !== null) results.push(r);
    }
    log({ jobId, stage: "tts_progress", status: "info", meta: { done: Math.min(i + BATCH, tasks.length), total: tasks.length } });
  }

  if (results.length === 0) {
    throw new Error("TTS generated no audio chunks. Check edge-tts installation and language support.");
  }

  log({ jobId, stage: "tts_generation", status: "done", meta: { chunks: results.length } });
  return results.sort((a, b) => a.index - b.index);
}

export async function cleanupChunks(chunks: TTSChunk[]) {
  await Promise.all(chunks.map(c => unlink(c.filePath).catch(() => {})));
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
