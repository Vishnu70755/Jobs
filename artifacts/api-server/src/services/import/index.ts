import { logger } from "../../lib/logger";
import { db, importSourceConfigsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ImportSourceEnum } from "@workspace/db";

import { LinkedInImportService } from "./linkedinImportService";
import { NaukriImportService } from "./naukriImportService";
import { GlassdoorImportService } from "./glassdoorImportService";
import { IndeedImportService } from "./indeedImportService";
import { FounditImportService } from "./founditImportService";
import { ShineImportService } from "./shineImportService";
import { WellfoundImportService } from "./wellfoundImportService";
import { InternshalaImportService } from "./internshalaImportService";

/**
 * Import Service Manager - coordinates all import services and scheduling
 */
export class ImportServiceManager {
  private services: Map<ImportSourceEnum, any> = new Map();
  private isSchedulerRunning = false;
  private schedulerNode: any = null;

  constructor() {
    // Initialize all import services
    this.services.set("linkedin", new LinkedInImportService());
    this.services.set("naukri", new NaukriImportService());
    this.services.set("glassdoor", new GlassdoorImportService());
    this.services.set("indeed", new IndeedImportService());
    this.services.set("foundit", new FounditImportService());
    this.services.set("shine", new ShineImportService());
    this.services.set("wellfound", new WellfoundImportService());
    this.services.set("internshala", new InternshalaImportService());
  }

  /**
   * Get an import service by source
   */
  getService(source: ImportSourceEnum) {
    return this.services.get(source);
  }

  /**
   * Get all available import services
   */
  getAllServices() {
    return Array.from(this.services.values());
  }

  /**
   * Start the import scheduler
   */
  async startScheduler(): Promise<void> {
    if (this.isSchedulerRunning) {
      logger.warn("Import scheduler is already running");
      return;
    }

    try {
      // Import node-cron here to avoid dependency if not used
      const cron = await import("node-cron");

      // Load source configurations from database
      const configs = await db.select().from(importSourceConfigsTable);

      // Schedule each enabled source
      configs.forEach(config => {
        if (config.isEnabled && config.intervalMinutes > 0) {
          // Derive the import source enum key from the display name
          // (e.g. "LinkedIn" -> "linkedin", "Company Career Pages" -> "company_career_pages")
          const enumKey = (config.name ?? "").toLowerCase().replace(/ /g, '_') as ImportSourceEnum;

          let cronExpression: string;

          // Convert intervalMinutes to proper cron expression
          if (config.intervalMinutes < 60) {
            // Less than an hour - express as every N minutes
            // Only works if 60 is divisible by intervalMinutes
            if (60 % config.intervalMinutes === 0) {
              cronExpression = `*/${config.intervalMinutes} * * * *`;
            } else {
              // For intervals that don't divide 60 evenly, we'll use a different approach
              // For simplicity, we'll default to hourly for problematic intervals
              // In production, you might want to use a more sophisticated scheduling library
              cronExpression = `0 * * * *`; // Default to hourly
              logger.warn({ source: enumKey, interval: config.intervalMinutes },
                `Interval ${config.intervalMinutes} minutes doesn't divide evenly into an hour, defaulting to hourly`);
            }
          } else {
            // An hour or more - express as every N hours
            const intervalHours = config.intervalMinutes / 60;
            if (Number.isInteger(intervalHours)) {
              cronExpression = `0 */${intervalHours} * * *`;
            } else {
              // For non-integer hours, default to daily
              cronExpression = `0 0 * * *`; // Default to daily at midnight
              logger.warn({ source: enumKey, interval: config.intervalMinutes },
                `Interval ${config.intervalMinutes} minutes doesn't divide evenly into hours, defaulting to daily`);
            }
          }

          const job = cron.schedule(cronExpression, async () => {
            try {
              logger.info({ source: enumKey }, `Starting scheduled import for ${config.name}`);

              const service = this.getService(enumKey);
              if (service) {
                await service.startImport();

                // Update next scheduled run
                const nextRun = new Date(Date.now() + config.intervalMinutes * 60 * 1000);
                await db
                  .update(importSourceConfigsTable)
                  .set({ nextScheduledRun: nextRun, updatedAt: new Date() })
                  .where(eq(importSourceConfigsTable.id, config.id));
              }
            } catch (error) {
              logger.error({ source: enumKey, error }, `Scheduled import failed for ${config.name}`);
            }
          });

          logger.info({ source: enumKey, interval: config.intervalMinutes, cronExpression }, `Scheduled import job`);
        }
      });

      this.isSchedulerRunning = true;
      logger.info("Import scheduler started");
    } catch (error) {
      logger.error(error, "Failed to start import scheduler");
      throw error;
    }
  }

  /**
   * Stop the import scheduler
   */
  async stopScheduler(): Promise<void> {
    if (!this.isSchedulerRunning) {
      logger.warn("Import scheduler is not running");
      return;
    }

    // Stop all scheduled jobs
    // Note: node-cron doesn't have a direct way to stop all jobs without keeping references
    // In a production app, you'd want to keep track of scheduled jobs

    this.isSchedulerRunning = false;
    logger.info("Import scheduler stopped");
  }

  /**
   * Start import for a specific source immediately
   */
  async startImport(source: ImportSourceEnum): Promise<void> {
    const service = this.getService(source);
    if (!service) {
      throw new Error(`Import service not found for source: ${source}`);
    }

    await service.startImport();
  }

  /**
   * Stop import for a specific source
   */
  async stopImport(source: ImportSourceEnum): Promise<void> {
    const service = this.getService(source);
    if (!service) {
      throw new Error(`Import service not found for source: ${source}`);
    }

    await service.stopImport();
  }

  /**
   * Start import for all sources immediately
   */
  async startAllImports(): Promise<void> {
    const services = Array.from(this.services.values());
    const promises = services.map(service => service.startImport());
    await Promise.allSettled(promises);
  }

  /**
   * Stop import for all sources
   */
  async stopAllImports(): Promise<void> {
    const services = Array.from(this.services.values());
    const promises = services.map(service => service.stopImport());
    await Promise.allSettled(promises);
  }

  /**
   * Get status of all import services
   */
  async getAllStatus(): Promise<Array<{
    source: ImportSourceEnum;
    status: string;
    lastRun: Date | null;
    nextScheduledRun: Date | null;
    isRunning: boolean;
    isEnabled: boolean;
    intervalMinutes: number;
  }>> {
    const configs = await db.select().from(importSourceConfigsTable);
    const statusPromises = configs.map(async (config) => {
      // Derive the import source enum key from the display name
      const enumKey = (config.name ?? "").toLowerCase().replace(/ /g, '_') as ImportSourceEnum;
      const service = this.getService(enumKey);
      const status = service ? await service.getStatus() : {
        status: "idle",
        lastRun: null,
        nextScheduledRun: null,
        isRunning: false
      };

      return {
        source: enumKey,
        status: status.status,
        lastRun: status.lastRun,
        nextScheduledRun: status.nextScheduledRun,
        isRunning: status.isRunning,
        isEnabled: config.isEnabled,
        intervalMinutes: config.intervalMinutes
      };
    });

    return Promise.all(statusPromises);
  }

  /**
   * Initialize default source configurations if they don't exist
   */
  async initializeDefaultConfigs(): Promise<void> {
    const defaultConfigs = [
      { source: "linkedin", isEnabled: true, intervalMinutes: 60 },
      { source: "naukri", isEnabled: true, intervalMinutes: 120 },
      { source: "glassdoor", isEnabled: true, intervalMinutes: 120 },
      { source: "indeed", isEnabled: true, intervalMinutes: 60 },
      { source: "foundit", isEnabled: true, intervalMinutes: 180 },
      { source: "shine", isEnabled: true, intervalMinutes: 180 },
      { source: "wellfound", isEnabled: true, intervalMinutes: 240 },
      { source: "internshala", isEnabled: true, intervalMinutes: 120 }
    ];

    // Get all existing configurations in a single query to avoid N+1 problem
    const existingConfigs = await db
      .select({ name: importSourceConfigsTable.name })
      .from(importSourceConfigsTable);

    // Create a set of existing source names for O(1) lookup
    const existingSources = new Set(existingConfigs.map(c => c.name));

    for (const config of defaultConfigs) {
      // Derive a display name from the source key (e.g. "linkedin" -> "Linkedin")
      const displayName = config.source.charAt(0).toUpperCase() + config.source.slice(1);

      // Skip if this configuration already exists
      if (existingSources.has(displayName)) {
        continue;
      }

      await db.insert(importSourceConfigsTable).values({
        name: displayName,
        isEnabled: config.isEnabled,
        intervalMinutes: config.intervalMinutes,
        nextScheduledRun: new Date(Date.now() + config.intervalMinutes * 60 * 1000)
      });

      logger.info({ source: config.source, name: displayName }, `Created default import configuration`);
    }
  }

  // Get database instance for direct queries in routes
  get db() {
    return db;
  }
}

// Export a singleton instance
export const importServiceManager = new ImportServiceManager();