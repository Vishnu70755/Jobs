import { BaseImportService } from "./baseImportService";
import { ImportSourceEnum } from "@workspace/db";
import { logger } from "../../lib/logger";
import { Job } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { db, importJobsTable } from "@workspace/db";

/**
 * Naukri job import service
 */
export class NaukriImportService extends BaseImportService {
  constructor() {
    super("naukri" as ImportSourceEnum);
  }

  async fetchJobs(): Promise<Job[]> {
    logger.info({ source: this.source }, "Fetching Naukri jobs (placeholder)");

    // Simulate some delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Return mock data for demonstration
    return [
      {
        title: "Java Developer",
        company: "Infosys",
        location: "Bangalore, India",
        workMode: "hybrid",
        experienceLevel: "mid-level",
        salaryMin: 800000,
        salaryMax: 1200000,
        salaryCurrency: "INR",
        description: "Java developer position with Spring Boot experience",
        skills: ["Java", "Spring Boot", "Microservices"],
        applyUrl: "https://naukri.com/job/view/123456",
        postedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        id: "naukri_1",
        externalId: "123456",
        url: "https://naukri.com/job/view/123456"
      }
    ];
  }

  async processJob(job: Job): Promise<void> {
    logger.info({ jobId: job.id }, `Processing Naukri job: ${job.title}`);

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