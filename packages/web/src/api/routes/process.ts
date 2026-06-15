import { Hono } from "hono";
import { db } from "../database";
import { podcasts, jobs } from "../database/schema";
import { eq } from "drizzle-orm";
import { rateLimit } from "../lib/ratelimit";
import { runJob } from "../services/worker";
import { runCleanup } from "../services/cleanup";
import { log } from "../lib/logger";

function cuid() {
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

const VALID_MODES = ["eli12", "student", "researcher", "investor"];
const VALID_LANGUAGES = ["en", "hi", "ja", "zh", "es", "fr", "de"];
const VALID_TONES = ["conversational", "academic", "engaging", "professional"];
const VALID_SPEEDS = ["0.75", "1.0", "1.25", "1.5"];
const VALID_DURATIONS = [5, 10, 15, 20];

export const processRoutes = new Hono()
  .post("/start", rateLimit(10), async (c) => {
    try {
      const body = await c.req.json();
      const {
        pdfKey,
        mode = "student",
        language = "en",
        durationMins = 10,
        tone = "conversational",
        voiceSpeed = "1.0",
        ttsEngine = "edge",
      } = body;

      if (!pdfKey) {
        return c.json({ success: false, error: { code: "MISSING_PDF_KEY", message: "pdfKey is required." } }, 400);
      }
      if (!VALID_MODES.includes(mode)) {
        return c.json({ success: false, error: { code: "INVALID_MODE", message: "Invalid podcast mode." } }, 400);
      }
      if (!VALID_LANGUAGES.includes(language)) {
        return c.json({ success: false, error: { code: "INVALID_LANGUAGE", message: "Invalid language." } }, 400);
      }
      if (!VALID_TONES.includes(tone)) {
        return c.json({ success: false, error: { code: "INVALID_TONE", message: "Invalid tone." } }, 400);
      }
      if (!VALID_SPEEDS.includes(String(voiceSpeed))) {
        return c.json({ success: false, error: { code: "INVALID_SPEED", message: "Invalid voice speed." } }, 400);
      }
      if (!VALID_DURATIONS.includes(Number(durationMins))) {
        return c.json({ success: false, error: { code: "INVALID_DURATION", message: "Invalid duration." } }, 400);
      }
      if (!["edge", "elevenlabs"].includes(ttsEngine)) {
        return c.json({ success: false, error: { code: "INVALID_TTS_ENGINE", message: "Invalid TTS engine." } }, 400);
      }

      // Run cleanup async (best effort)
      runCleanup().catch(() => {});

      const podcastId = cuid();
      const jobId = cuid();

      await db.insert(podcasts).values({
        id: podcastId,
        pdfKey,
        status: "queued",
        mode,
        language,
        durationMins: Number(durationMins),
        tone,
        voiceSpeed,
        ttsEngine,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      await db.insert(jobs).values({
        id: jobId,
        podcastId,
        status: "queued",
        stage: "Queued",
        progress: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      log({ jobId, stage: "job_queued", status: "info", meta: { podcastId, mode, language, durationMins, tone, voiceSpeed, ttsEngine, pdfKey } });

      // Fire background job async (no await — detached)
      setTimeout(() => {
        runJob(jobId).catch((err) => {
          log({ jobId, stage: "job_unhandled", status: "failed", error: String(err) });
        });
      }, 100);

      return c.json({ success: true, data: { jobId, podcastId } }, 200);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      log({ jobId: "unknown", stage: "start_error", status: "failed", error: msg });
      return c.json({ success: false, error: { code: "START_ERROR", message: "Failed to start processing." } }, 500);
    }
  })

  // Polling endpoint — returns current job state as JSON (used by frontend)
  .get("/status/:jobId", async (c) => {
    const { jobId } = c.req.param();
    try {
      const job = await db.select().from(jobs).where(eq(jobs.id, jobId)).get();
      if (!job) {
        return c.json({ success: false, error: { code: "NOT_FOUND", message: "Job not found." } }, 404);
      }
      return c.json({
        success: true,
        data: {
          status: job.status,
          stage: job.stage,
          progress: job.progress ?? 0,
          error: job.error ?? null,
        }
      }, 200);
    } catch (e) {
      return c.json({ success: false, error: { code: "DB_ERROR", message: "Failed to fetch status." } }, 500);
    }
  })

  // SSE streaming endpoint (optional - for future use)
  .get("/stream/:jobId", async (c) => {
    const { jobId } = c.req.param();

    c.header("Content-Type", "text/event-stream");
    c.header("Cache-Control", "no-cache");
    c.header("Connection", "keep-alive");
    c.header("X-Accel-Buffering", "no");

    const stream = new ReadableStream({
      async start(controller) {
        const send = (data: object) => {
          try {
            controller.enqueue(`data: ${JSON.stringify(data)}\n\n`);
          } catch { /* stream closed */ }
        };

        let done = false;
        let polls = 0;
        const MAX_POLLS = 600; // 10 min max

        while (!done && polls < MAX_POLLS) {
          try {
            const job = await db.select().from(jobs).where(eq(jobs.id, jobId)).get();
            if (!job) {
              send({ status: "error", error: "Job not found" });
              break;
            }
            send({
              status: job.status,
              stage: job.stage,
              progress: job.progress ?? 0,
              error: job.error ?? null,
            });
            if (job.status === "completed" || job.status === "failed") {
              done = true;
            } else {
              await sleep(1000);
              polls++;
            }
          } catch {
            await sleep(2000);
            polls += 2;
          }
        }

        if (!done) send({ status: "error", error: "Processing timeout after 10 minutes" });
        try { controller.enqueue("data: [DONE]\n\n"); controller.close(); } catch { /* closed */ }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
      },
    });
  });
