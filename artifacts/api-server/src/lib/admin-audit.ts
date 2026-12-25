import { type Request } from "express";
import { db, adminAuditLogsTable } from "@workspace/db";

/**
 * Record an administrative audit log entry.
 * Never throws — failures are logged but don't break the request.
 */
export async function recordAdminAudit({
  actorId,
  actorRole,
  action,
  targetResource,
  targetId,
  success = true,
  metadata,
}: {
  actorId: string;
  actorRole: "main" | "temporary";
  action: string;
  targetResource?: string;
  targetId?: string;
  success?: boolean;
  metadata?: Record<string, unknown>;
}) {
  try {
    await db.insert(adminAuditLogsTable).values({
      actorId,
      actorRole,
      action,
      targetResource,
      targetId,
      success,
      metadata: metadata ? JSON.stringify(metadata) : "{}",
    });
  } catch (err) {
    // Audit logging must never break the request flow
    console.error("Failed to record audit log:", err);
  }
}
