import { db } from "../database";
import { podcasts, jobs, chunks } from "../database/schema";
import { lt, eq, and } from "drizzle-orm";
import { deleteObject } from "../lib/s3";
import { log } from "../lib/logger";

const ANON_RETENTION_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function runCleanup() {
  const cutoff = Date.now() - ANON_RETENTION_MS;
  log({ stage: "cleanup", status: "start" });

  try {
    // Find old non-demo podcasts
    const old = await db.select().from(podcasts).where(
      and(
        lt(podcasts.createdAt, cutoff),
        eq(podcasts.isDemo, false)
      )
    );

    for (const p of old) {
      // Delete S3 files
      if (p.pdfKey) await deleteObject(p.pdfKey);
      if (p.audioKey) await deleteObject(p.audioKey);

      // Delete chunks and jobs
      await db.delete(chunks).where(eq(chunks.podcastId, p.id));
      await db.delete(jobs).where(eq(jobs.podcastId, p.id));
      await db.delete(podcasts).where(eq(podcasts.id, p.id));
    }

    log({ stage: "cleanup", status: "done", meta: { deleted: old.length } });
    return old.length;
  } catch (e) {
    log({ stage: "cleanup", status: "failed", error: String(e) });
    return 0;
  }
}

// Called once on server startup — marks any jobs that were in-progress during a crash as failed.
// These jobs lost their in-memory runner and will never complete.
export async function recoverOrphanedJobs() {
  try {
    const orphaned = await db.select().from(jobs).where(
      // any job that's still "queued" or "processing" is stranded from a previous run
      and(
        // updatedAt older than 15 minutes means no recent progress
        lt(jobs.updatedAt, Date.now() - 15 * 60 * 1000)
      )
    ).all();

    const strandedJobs = orphaned.filter(j => j.status === "queued" || j.status === "processing");

    for (const j of strandedJobs) {
      await db.update(jobs).set({
        status: "failed",
        error: "Server restarted during processing. Please try uploading again.",
        updatedAt: Date.now(),
      }).where(eq(jobs.id, j.id));
      await db.update(podcasts).set({
        status: "failed",
        updatedAt: Date.now(),
      }).where(eq(podcasts.id, j.podcastId));
    }

    if (strandedJobs.length > 0) {
      log({ stage: "startup_recovery", status: "done", meta: { recovered: strandedJobs.length } });
    }
    return strandedJobs.length;
  } catch (e) {
    log({ stage: "startup_recovery", status: "failed", error: String(e) });
    return 0;
  }
}
