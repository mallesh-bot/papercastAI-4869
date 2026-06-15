import { Hono } from "hono";
import { db } from "../database";
import { podcasts, jobs } from "../database/schema";
import { eq } from "drizzle-orm";
import { getPresignedDownloadUrl } from "../lib/s3";

export const podcastRoutes = new Hono()
  .get("/:jobId", async (c) => {
    try {
      const { jobId } = c.req.param();
      const job = await db.select().from(jobs).where(eq(jobs.id, jobId)).get();
      if (!job) {
        return c.json({ success: false, error: { code: "NOT_FOUND", message: "Job not found." } }, 404);
      }

      const podcast = await db.select().from(podcasts).where(eq(podcasts.id, job.podcastId)).get();
      if (!podcast) {
        return c.json({ success: false, error: { code: "NOT_FOUND", message: "Podcast not found." } }, 404);
      }

      if (podcast.status !== "completed") {
        return c.json({ success: false, error: { code: "NOT_READY", message: "Podcast is not ready yet." } }, 202);
      }

      // Refresh audio URL
      let audioUrl = podcast.audioUrl;
      if (podcast.audioKey) {
        audioUrl = await getPresignedDownloadUrl(podcast.audioKey, 3600);
      }

      const script = podcast.scriptJson ? JSON.parse(podcast.scriptJson) : null;
      const continueLearning = podcast.continueLearningJson ? JSON.parse(podcast.continueLearningJson) : [];
      const hackathonIdeas = podcast.hackathonIdeasJson ? JSON.parse(podcast.hackathonIdeasJson) : [];
      const paperOverview = podcast.paperOverviewJson ? JSON.parse(podcast.paperOverviewJson) : null;

      return c.json({
        success: true,
        data: {
          id: podcast.id,
          title: podcast.title,
          mode: podcast.mode,
          language: podcast.language ?? "en",
          durationMins: podcast.durationMins ?? 10,
          tone: podcast.tone ?? "conversational",
          voiceSpeed: podcast.voiceSpeed ?? "1.0",
          audioUrl,
          audioKey: podcast.audioKey ?? null,
          duration: podcast.duration,
          audioSize: podcast.audioSize,
          audioBitrate: podcast.audioBitrate,
          transcriptText: podcast.transcriptText ?? null,
          script,
          takeaways: script?.takeaways ?? [],
          timeline: script?.timeline ?? [],
          difficulty: script?.difficulty ?? "Intermediate",
          estimatedReadingTime: script?.estimatedReadingTime ?? "~20 min",
          conversation: script?.conversation ?? [],
          continueLearning,
          hackathonIdeas,
          paperOverview,
        }
      }, 200);
    } catch (e) {
      return c.json({ success: false, error: { code: "FETCH_ERROR", message: "Failed to fetch podcast." } }, 500);
    }
  });
