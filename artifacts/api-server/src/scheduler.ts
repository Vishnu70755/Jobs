import cron from "node-cron";
import { logger } from "./lib/logger";
import { db, jobsTable, applicationsTable, savedJobsTable } from "@workspace/db";
import { and, lt, notInArray } from "drizzle-orm";

async function checkInterviewReminders() {
  try {
    logger.info("Intermediate: Skipping interview reminders due to missing notifications table definition.");
  } catch (err) {
    logger.error(err, "Interview reminder scheduler error");
  }
}

async function cleanupOldJobs() {
  try {
    const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000); // 60 days ago

    const savedIds = db.select({ id: savedJobsTable.jobId }).from(savedJobsTable);
    const appliedIds = db.select({ id: applicationsTable.jobId }).from(applicationsTable);
    await db.delete(jobsTable).where(
      and(
        lt(jobsTable.createdAt, cutoff),
        notInArray(jobsTable.id, savedIds),
        notInArray(jobsTable.id, appliedIds),
      )
    );

    logger.info({ cutoff: cutoff.toISOString() }, "Old jobs cleanup completed");
  } catch (err) {
    logger.error(err, "Failed to cleanup old jobs");
    throw err;
  }
}

export function startScheduler(): void {
  cron.schedule("0 * * * *", () => {
    checkInterviewReminders().catch((err) =>
      logger.error(err, "Reminder job failed")
    );
  });

  checkInterviewReminders().catch((err) =>
    logger.error(err, "Startup reminder check failed")
  );

  // Schedule daily cleanup of old jobs (2:00 AM server time)
  cron.schedule("0 2 * * *", () => {
    cleanupOldJobs().catch((err) =>
      logger.error(err, "Failed to cleanup old jobs")
    );
  });

  logger.info("Interview reminder scheduler started (runs every hour)");
  logger.info("Old jobs cleanup scheduler started (runs daily at 2:00 AM)");
}
