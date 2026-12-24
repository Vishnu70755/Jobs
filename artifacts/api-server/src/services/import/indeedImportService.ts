import { BaseImportService } from "./baseImportService";
import { ImportSourceEnum } from "@workspace/db";
import { logger } from "../../lib/logger";
import { Job } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { db, importJobsTable } from "@workspace/db";

/**
 * Indeed job import service
 */
export class IndeedImportService extends BaseImportService {
  constructor() {
    super("indeed" as ImportSourceEnum);
  }

  async fetchJobs(): Promise<Job[]> {
    logger.info({ source: this.source }, "Fetching Indeed jobs (India-focused)");

    // Simulate some delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Return mock data for Indian jobs
    // In production, replace this with actual scraping logic
    return [
      {
        title: "Senior Software Engineer",
        company: "IBM India",
        location: "Bangalore, Karnataka",
        workMode: "hybrid",
        experienceLevel: "senior",
        salaryMin: 1500000,
        salaryMax: 2200000,
        salaryCurrency: "INR",
        description: "Develop cloud and AI solutions for enterprise clients.",
        skills: ["Java", "Python", "Cloud", "AI", "Machine Learning"],
        applyUrl: "https://indeed.com/viewjob?jk=300001",
        postedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        id: "indeed_1",
        externalId: "300001",
        url: "https://indeed.com/viewjob?jk=300001"
      },
      {
        title: "Full Stack Developer",
        company: "IBM India",
        location: "Pune, Maharashtra",
        workMode: "hybrid",
        experienceLevel: "mid-level",
        salaryMin: 900000,
        salaryMax: 1300000,
        salaryCurrency: "INR",
        description: "Build web applications using React and Node.js.",
        skills: ["React", "Node.js", "MongoDB", "Express", "JavaScript"],
        applyUrl: "https://indeed.com/viewjob?jk=300002",
        postedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
        id: "indeed_2",
        externalId: "300002",
        url: "https://indeed.com/viewjob?jk=300002"
      }
    ];
  }

  async processJob(job: Job): Promise<void> {
    logger.info({ jobId: job.id }, `Processing Indeed job: ${job.title}`);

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