import { sql } from "drizzle-orm";
import { db } from "../src/index.ts";

/**
 * Migration 0016 — Restore missing Neon production schema (additive, idempotent).
 *
 * Production Neon is behind the application schema. Confirmed missing:
 *   - users.last_login_at (ERROR 1: column "last_login_at" does not exist on GET /api/users/me)
 *   - admin_assignments table (ERROR 2: relation "admin_assignments" does not exist on GET /api/admin/permissions)
 *
 * Likely also missing (all from migration 0014, which has not run on production):
 *   - user_activity_logs, admin_audit_logs, feature_usage_events, admin_notifications tables
 *   - users.is_suspended, users.suspension_reason (from 0014)
 *   - users profile columns (from 0015, if 0013 ran but 0015 didn't)
 *
 * Every statement uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS so the migration
 * is safe to re-run on any database state. Nothing is dropped, truncated, or
 * recreated — all existing user, admin, job, application and profile data is
 * preserved.
 */
export async function up() {
  // ── users table: ensure last_login_at exists (ERROR 1) ──
  await db.execute(sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP
  `);

  // ── users table: ensure suspension columns exist (from 0014) ──
  await db.execute(sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS suspension_reason TEXT
  `);

  // ── users table: ensure profile columns exist (from 0015, in case 0013 ran) ──
  await db.execute(sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS title TEXT,
    ADD COLUMN IF NOT EXISTS location TEXT,
    ADD COLUMN IF NOT EXISTS phone TEXT,
    ADD COLUMN IF NOT EXISTS bio TEXT,
    ADD COLUMN IF NOT EXISTS date_of_birth TEXT,
    ADD COLUMN IF NOT EXISTS gender TEXT,
    ADD COLUMN IF NOT EXISTS portfolio TEXT,
    ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
    ADD COLUMN IF NOT EXISTS github_url TEXT,
    ADD COLUMN IF NOT EXISTS skills TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS experience TEXT,
    ADD COLUMN IF NOT EXISTS target_role TEXT
  `);

  // ── admin_assignments table (ERROR 2) ──
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS admin_assignments (
      id SERIAL PRIMARY KEY,
      clerk_id TEXT NOT NULL UNIQUE,
      granted_by TEXT NOT NULL,
      permissions TEXT NOT NULL DEFAULT '[]',
      expires_at TIMESTAMP,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  // ── user_activity_logs table ──
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS user_activity_logs (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      feature TEXT NOT NULL,
      resource_id TEXT,
      session_id TEXT,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  // ── admin_audit_logs table ──
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id SERIAL PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_resource TEXT,
      target_id TEXT,
      success BOOLEAN NOT NULL DEFAULT TRUE,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  // ── feature_usage_events table ──
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS feature_usage_events (
      id SERIAL PRIMARY KEY,
      user_id TEXT NOT NULL,
      feature TEXT NOT NULL,
      action TEXT NOT NULL,
      resource_id TEXT,
      session_id TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  // ── admin_notifications table ──
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS admin_notifications (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      related_id TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);

  // ── indexes ──
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS idx_admin_assignments_clerk_id ON admin_assignments(clerk_id);
    CREATE INDEX IF NOT EXISTS idx_admin_assignments_is_active ON admin_assignments(is_active);
    CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id ON user_activity_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_activity_logs_created_at ON user_activity_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_actor_id ON admin_audit_logs(actor_id);
    CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_feature_usage_events_user_id ON feature_usage_events(user_id);
    CREATE INDEX IF NOT EXISTS idx_feature_usage_events_feature ON feature_usage_events(feature);
    CREATE INDEX IF NOT EXISTS idx_feature_usage_events_created_at ON feature_usage_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_admin_notifications_is_read ON admin_notifications(is_read);
    CREATE INDEX IF NOT EXISTS idx_users_is_suspended ON users(is_suspended);
    CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id);
  `);
}

export async function down() {
  // Intentionally no-op: this migration is additive-only and must never drop
  // production data or schema objects. Rollback, if ever needed, must be done
  // manually with explicit approval after a backup.
}
