import { BaseImportService } from "./baseImportService";
import { ImportSourceEnum } from "@workspace/db";
import { logger } from "../../lib/logger";
import { Job } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { db, importJobsTable } from "@workspace/db";

/**
 * Wellfound (formerly AngelList) job import service
 */
export class WellfoundImportService extends BaseImportService {
  constructor() {
    super("wellfound" as ImportSourceEnum);
  }

  async fetchJobs(): Promise<Job[]> {
    logger.info({ source: this.source }, "Fetching Wellfound jobs (placeholder)");

    // Simulate some delay
    await new Promise(resolve => setTimeout(resolve, 1100));

    // Return mock data for demonstration
    return [
      {
        title: "Senior Full Stack Engineer",
        company: "Stripe",
        location: "San Francisco, CA (Remote OK)",
        workMode: "remote",
        experienceLevel: "senior",
        salaryMin: 160000,
        salaryMax: 220000,
        salaryCurrency: "USD",
        description: "Senior Full Stack Engineer position at Stripe working on payment infrastructure...",
        skills: ["React", "Node.js", "TypeScript", "GraphQL", "PostgreSQL"],
        applyUrl: "https://wellfound.com/job/123456-senior-full-stack-engineer-stripe",
        postedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        id: "wellfound_1",
        externalId: "123456-senior-full-stack-engineer-stripe",
        url: "https://wellfound.com/job/123456-senior-full-stack-engineer-stripe"
      }
    ];
  }

  async processJob(job: Job): Promise<void> {
    logger.info({ jobId: job.id }, `Processing Wellfound job: ${job.title}`);

    // Validate the job
    if (!this.validateJob(job)) {
      throw new Error(`Invalid job data for ${job.id}`);
    }

    // Sanitize job for database insertion
    const sanitizedJob = this.sanitizeJobForDB(job);

    // Check if job already exists (by externalId and source)
    const existingJob = await db
      .select()
      .from(importJobsTable)
      .where(
        and(
          eq(importJobsTable.source, this.serviceName),
          eq(importJobsTable.externalId, job.externalId ?? '')
        )
      )
      .limit(1);

    if (existingJob.length > 0) {
      logger.info({ jobId: job.id }, `Job already exists, updating: ${job.title}`);
      // Update existing job
      await db
        .update(importJobsTable)
        .set(sanitizedJob)
        .where(
          and(
            eq(importJobsTable.source, this.serviceName),
            eq(importJobsTable.externalId, job.externalId ?? '')
          )
        );
    } else {
      logger.info({ jobId: job.id }, `Inserting new job: ${job.title}`);
      // Insert new job
      await db.insert(importJobsTable).values(sanitizedJob);
    }
  }
}