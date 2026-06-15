import { db } from "../database";
import { podcasts, jobs, chunks } from "../database/schema";
import { eq } from "drizzle-orm";
import { extractPdf } from "./pdf";
import { generatePodcastScript, type PodcastMode, type PodcastTone, type PodcastLanguage } from "./script";
import { generateTTSChunks, cleanupChunks } from "./tts";
import { mergeAudio } from "./audio";
import { generateInsights } from "./insights";
import { downloadToBuffer, getPresignedDownloadUrl } from "../lib/s3";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "../lib/s3";
import { readFile, mkdir, unlink, rm } from "fs/promises";
import path from "path";
import { log } from "../lib/logger";

const JOB_TIMEOUT_MS = 10 * 60 * 1000; // 10 min overall

export async function runJob(jobId: string) {
  log({ jobId, stage: "job_start", status: "info" });

  const timeoutHandle = setTimeout(async () => {
    log({ jobId, stage: "job_timeout", status: "failed" });
    await failJob(jobId, "Processing timed out after 10 minutes. Try a shorter PDF or smaller duration.");
  }, JOB_TIMEOUT_MS);

  try {
    await _runJob(jobId);
  } finally {
    clearTimeout(timeoutHandle);
  }
}

async function _runJob(jobId: string) {
  const job = await db.select().from(jobs).where(eq(jobs.id, jobId)).get();
  if (!job) return log({ jobId, stage: "job_start", status: "failed", error: "Job not found" });

  const podcast = await db.select().from(podcasts).where(eq(podcasts.id, job.podcastId)).get();
  if (!podcast) return log({ jobId, stage: "job_start", status: "failed", error: "Podcast not found" });
  if (!podcast.pdfKey) return await failJob(jobId, "No PDF key associated with this podcast.");

  const tmpDir = `/tmp/papercast_${jobId}`;
  await mkdir(tmpDir, { recursive: true });

  // Read customization params
  const mode = (podcast.mode as PodcastMode) ?? "student";
  const language = (podcast.language as PodcastLanguage) ?? "en";
  const durationMins = podcast.durationMins ?? 10;
  const tone = (podcast.tone as PodcastTone) ?? "conversational";
  const voiceSpeed = podcast.voiceSpeed ?? "1.0";
  const ttsEngine = podcast.ttsEngine ?? "edge";

  log({ jobId, stage: "job_params", status: "info", meta: { mode, language, durationMins, tone, voiceSpeed, ttsEngine } });

  try {
    // ── 1. Download PDF ──────────────────────────────────────────────
    await updateJob(jobId, "Uploading PDF", 5);
    log({ jobId, stage: "pdf_download", status: "start" });
    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await downloadToBuffer(podcast.pdfKey);
      log({ jobId, stage: "pdf_download", status: "done", meta: { bytes: pdfBuffer.length } });
    } catch (e) {
      throw new Error(`Failed to download PDF: ${e instanceof Error ? e.message : e}`);
    }

    // ── 2. Extract text ──────────────────────────────────────────────
    await updateJob(jobId, "Extracting text", 12);
    log({ jobId, stage: "pdf_extract", status: "start" });
    let extractResult: Awaited<ReturnType<typeof extractPdf>>;
    try {
      extractResult = await extractPdf(pdfBuffer, jobId);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "PDF extraction failed.";
      log({ jobId, stage: "pdf_extract", status: "failed", error: msg });
      throw e instanceof Error ? e : new Error(msg);
    }
    const { text, chunks: textChunks } = extractResult;
    log({ jobId, stage: "pdf_done", status: "done", meta: { chars: text.length, chunks: textChunks.length } });

    // ── 3. Chunk & index ─────────────────────────────────────────────
    await updateJob(jobId, "Chunking & indexing", 22);
    if (textChunks.length > 0) {
      const chunkInserts = textChunks.map((c, i) => ({
        id: `${job.podcastId}_chunk_${i}`,
        podcastId: job.podcastId,
        text: c.text,
        pageNumber: c.pageNumber,
        chunkIndex: c.chunkIndex,
      }));
      for (let i = 0; i < chunkInserts.length; i += 20) {
        await db.insert(chunks).values(chunkInserts.slice(i, i + 20)).onConflictDoNothing();
      }
    }

    // ── 4. Generate script ───────────────────────────────────────────
    await updateJob(jobId, "Generating script", 35);
    log({ jobId, stage: "script_generation", status: "start", meta: { mode, durationMins, tone, language } });
    let script: Awaited<ReturnType<typeof generatePodcastScript>>;
    try {
      script = await generatePodcastScript(text, mode, jobId, { durationMins, tone, language });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Script generation failed.";
      log({ jobId, stage: "script_generation", status: "failed", error: msg });
      throw e instanceof Error ? e : new Error(msg);
    }

    // Build plain transcript text
    const transcriptText = script.conversation
      .map(c => `[${c.speaker}]: ${c.text}`)
      .join("\n\n");

    await db.update(podcasts).set({
      title: script.title,
      scriptJson: JSON.stringify(script),
      transcriptText,
      updatedAt: Date.now(),
    }).where(eq(podcasts.id, job.podcastId));

    // ── 4b. Generate insights (async, non-blocking for audio) ────────────────
    await updateJob(jobId, "Generating insights", 45);
    generateInsights(text, script.title, jobId)
      .then(async (insights) => {
        await db.update(podcasts).set({
          continueLearningJson: JSON.stringify(insights.continueLearning),
          hackathonIdeasJson: JSON.stringify(insights.hackathonIdeas),
          paperOverviewJson: JSON.stringify(insights.paperOverview),
          updatedAt: Date.now(),
        }).where(eq(podcasts.id, job.podcastId));
        log({ jobId, stage: "insights_saved", status: "done" });
      })
      .catch((e) => log({ jobId, stage: "insights_save", status: "failed", error: String(e) }));

    log({ jobId, stage: "script_done", status: "info", meta: { title: script.title, turns: script.conversation.length } });

    // ── 5. Synthesize audio ──────────────────────────────────────────
    await updateJob(jobId, "Synthesizing audio", 50);
    log({ jobId, stage: "tts_start", status: "info", meta: { turns: script.conversation.length, language, engine: ttsEngine } });
    let ttsChunks: Awaited<ReturnType<typeof generateTTSChunks>>;
    try {
      ttsChunks = await generateTTSChunks(
        script.conversation.map(c => ({ speaker: c.speaker, text: c.text })),
        tmpDir,
        jobId,
        { language, voiceSpeed, ttsEngine }
      );
    } catch (e) {
      const msg = `Audio synthesis failed: ${e instanceof Error ? e.message : e}`;
      log({ jobId, stage: "tts_start", status: "failed", error: msg });
      throw new Error(msg);
    }

    // ── 6. Merge audio ───────────────────────────────────────────────
    await updateJob(jobId, "Finalizing", 82);
    const outputPath = path.join(tmpDir, "final_podcast.mp3");
    let meta: Awaited<ReturnType<typeof mergeAudio>>;
    try {
      meta = await mergeAudio(ttsChunks, outputPath, jobId);
    } catch (e) {
      throw new Error(`Audio merge failed: ${e instanceof Error ? e.message : e}`);
    }
    await cleanupChunks(ttsChunks);

    // ── 7. Upload audio ──────────────────────────────────────────────
    await updateJob(jobId, "Finalizing", 92);
    const audioKey = `audio/${job.podcastId}/podcast.mp3`;
    try {
      const audioBuffer = await readFile(outputPath);
      await s3.send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: audioKey,
        Body: audioBuffer,
        ContentType: "audio/mpeg",
      }));
      await unlink(outputPath).catch(() => {});
    } catch (e) {
      throw new Error(`Audio upload failed: ${e instanceof Error ? e.message : e}`);
    }

    const audioUrl = await getPresignedDownloadUrl(audioKey, 86400);

    // ── Complete ─────────────────────────────────────────────────────
    await db.update(podcasts).set({
      audioKey,
      audioUrl,
      status: "completed",
      duration: meta.duration,
      audioSize: meta.fileSize,
      audioBitrate: meta.bitrate,
      updatedAt: Date.now(),
    }).where(eq(podcasts.id, job.podcastId));

    await db.update(jobs).set({
      status: "completed",
      stage: "Podcast ready",
      progress: 100,
      updatedAt: Date.now(),
    }).where(eq(jobs.id, jobId));

    log({ jobId, stage: "job_complete", status: "done", meta: { podcastId: job.podcastId, duration: meta.duration } });

  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    log({ jobId, stage: "job_failed", status: "failed", error: errMsg });
    await failJob(jobId, errMsg);
  } finally {
    rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function updateJob(jobId: string, stage: string, progress: number) {
  await db.update(jobs).set({ stage, progress, status: "processing", updatedAt: Date.now() }).where(eq(jobs.id, jobId));
  log({ jobId, stage, status: "info", meta: { progress } });
}

async function failJob(jobId: string, message: string) {
  try {
    const job = await db.select().from(jobs).where(eq(jobs.id, jobId)).get();
    if (!job) return;
    await db.update(jobs).set({ status: "failed", error: message, updatedAt: Date.now() }).where(eq(jobs.id, jobId));
    await db.update(podcasts).set({ status: "failed", updatedAt: Date.now() }).where(eq(podcasts.id, job.podcastId));
  } catch { /* best effort */ }
}
