import { db, userActivityLogsTable, featureUsageEventsTable } from "@workspace/db";

/**
 * Record a user activity event (login, job search, resume creation, etc.).
 * Never throws — failures are logged but don't break the request.
 */
export async function recordUserActivity({
  userId,
  eventType,
  feature,
  resourceId,
  sessionId,
  metadata,
}: {
  userId: string;
  eventType: string;
  feature: string;
  resourceId?: string;
  sessionId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(userActivityLogsTable).values({
      userId,
      eventType,
      feature,
      resourceId,
      sessionId,
      metadata: metadata ? JSON.stringify(metadata) : "{}",
    });
  } catch (err) {
    console.error("Failed to record user activity:", err);
  }
}

/**
 * Record a feature usage event (for analytics).
 * Never throws — failures are logged but don't break the request.
 */
export async function recordFeatureUsage({
  userId,
  feature,
  action,
  resourceId,
  sessionId,
}: {
  userId: string;
  feature: string;
  action: string;
  resourceId?: string;
  sessionId?: string;
}) {
  try {
    await db.insert(featureUsageEventsTable).values({
      userId,
      feature,
      action,
      resourceId,
      sessionId,
    });
  } catch (err) {
    console.error("Failed to record feature usage:", err);
  }
}
