import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// ─────────────────────────────────────────────────────────────
// admin_assignments — Temporary admin assignments
// ─────────────────────────────────────────────────────────────

export const adminAssignmentsTable = pgTable("admin_assignments", {
  id: serial("id").primaryKey(),
  clerkId: text("clerk_id").notNull().unique(),
  grantedBy: text("granted_by").notNull(),
  permissions: text("permissions").notNull().default("[]"),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAdminAssignmentSchema = createInsertSchema(
  adminAssignmentsTable
).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAdminAssignment = z.infer<
  typeof insertAdminAssignmentSchema
>;
export type AdminAssignment = typeof adminAssignmentsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────
// user_activity_logs — User activity tracking
// ─────────────────────────────────────────────────────────────

export const userActivityLogsTable = pgTable("user_activity_logs", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  eventType: text("event_type").notNull(),
  feature: text("feature").notNull(),
  resourceId: text("resource_id"),
  sessionId: text("session_id"),
  metadata: text("metadata").default("{}"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserActivityLogSchema = createInsertSchema(
  userActivityLogsTable
).omit({ id: true, createdAt: true });
export type InsertUserActivityLog = z.infer<
  typeof insertUserActivityLogSchema
>;
export type UserActivityLog = typeof userActivityLogsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────
// admin_audit_logs — Administrative audit trail
// ─────────────────────────────────────────────────────────────

export const adminAuditLogsTable = pgTable("admin_audit_logs", {
  id: serial("id").primaryKey(),
  actorId: text("actor_id").notNull(),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  targetResource: text("target_resource"),
  targetId: text("target_id"),
  success: boolean("success").notNull().default(true),
  metadata: text("metadata").default("{}"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAdminAuditLogSchema = createInsertSchema(
  adminAuditLogsTable
).omit({ id: true, createdAt: true });
export type InsertAdminAuditLog = z.infer<typeof insertAdminAuditLogSchema>;
export type AdminAuditLog = typeof adminAuditLogsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────
// feature_usage_events — Feature usage analytics
// ─────────────────────────────────────────────────────────────

export const featureUsageEventsTable = pgTable("feature_usage_events", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  feature: text("feature").notNull(),
  action: text("action").notNull(),
  resourceId: text("resource_id"),
  sessionId: text("session_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFeatureUsageEventSchema = createInsertSchema(
  featureUsageEventsTable
).omit({ id: true, createdAt: true });
export type InsertFeatureUsageEvent = z.infer<
  typeof insertFeatureUsageEventSchema
>;
export type FeatureUsageEvent = typeof featureUsageEventsTable.$inferSelect;

// ─────────────────────────────────────────────────────────────
// admin_notifications — Notifications for the Main Admin
// ─────────────────────────────────────────────────────────────

export const adminNotificationsTable = pgTable("admin_notifications", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  relatedId: text("related_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAdminNotificationSchema = createInsertSchema(
  adminNotificationsTable
).omit({ id: true, createdAt: true });
export type InsertAdminNotification = z.infer<
  typeof insertAdminNotificationSchema
>;
export type AdminNotification = typeof adminNotificationsTable.$inferSelect;
