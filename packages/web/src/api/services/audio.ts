import { exec } from "child_process";
import { promisify } from "util";
import { writeFile, unlink, readFile } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import type { TTSChunk } from "./tts";
import { log } from "../lib/logger";

const execAsync = promisify(exec);

export interface AudioMetadata {
  duration: number;    // seconds
  fileSize: number;    // bytes
  bitrate: number;     // kbps
}

export async function mergeAudio(chunks: TTSChunk[], outputPath: string, jobId?: string): Promise<AudioMetadata> {
  log({ jobId, stage: "audio_merge", status: "start", meta: { chunks: chunks.length } });

  const listPath = outputPath + ".list.txt";
  const listContent = chunks.map(c => `file '${c.filePath}'`).join("\n");
  await writeFile(listPath, listContent);

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await execAsync(`ffmpeg -y -f concat -safe 0 -i "${listPath}" -c copy "${outputPath}"`, { timeout: 120000 });
      if (!existsSync(outputPath)) throw new Error("Output file not created");

      await unlink(listPath).catch(() => {});
      const meta = await extractMetadata(outputPath, jobId);
      log({ jobId, stage: "audio_merge", status: "done", meta });
      return meta;
    } catch (e) {
      log({ jobId, stage: "audio_merge", status: "failed", error: String(e), meta: { attempt } });
      if (attempt === 2) throw new Error(`Audio merge failed: ${e}`);
      await sleep(1000);
    }
  }
  throw new Error("unreachable");
}

async function extractMetadata(filePath: string, jobId?: string): Promise<AudioMetadata> {
  try {
    const { stdout } = await execAsync(
      `ffprobe -v quiet -print_format json -show_format "${filePath}"`,
      { timeout: 15000 }
    );
    const info = JSON.parse(stdout);
    const fmt = info.format ?? {};
    const stat = await readFile(filePath);
    return {
      duration: Math.round(parseFloat(fmt.duration ?? "0")),
      fileSize: stat.length,
      bitrate: Math.round(parseInt(fmt.bit_rate ?? "0") / 1000),
    };
  } catch (e) {
    log({ jobId, stage: "audio_metadata", status: "failed", error: String(e) });
    const stat = await readFile(filePath);
    return { duration: 0, fileSize: stat.length, bitrate: 0 };
  }
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
