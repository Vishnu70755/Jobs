import { Migration } from "drizzle-kit";

export default {
  name: "0014_add_admin_system",
  up: async (db: any) => {
    // ─── Add suspension columns to users table ───
    await db.execute(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS suspension_reason TEXT;
    `);

    // ─── admin_assignments ───
    await db.execute(`
      CREATE TABLE IF NOT EXISTS admin_assignments (
        id SERIAL PRIMARY KEY,
        clerk_id TEXT NOT NULL UNIQUE,
        granted_by TEXT NOT NULL,
        permissions TEXT NOT NULL DEFAULT '[]',
        expires_at TIMESTAMP,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // ─── user_activity_logs ───
    await db.execute(`
      CREATE TABLE IF NOT EXISTS user_activity_logs (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        feature TEXT NOT NULL,
        resource_id TEXT,
        session_id TEXT,
        metadata TEXT NOT NULL DEFAULT '{}',
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // ─── admin_audit_logs ───
    await db.execute(`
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
      );
    `);

    // ─── feature_usage_events ───
    await db.execute(`
      CREATE TABLE IF NOT EXISTS feature_usage_events (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        feature TEXT NOT NULL,
        action TEXT NOT NULL,
        resource_id TEXT,
        session_id TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // ─── admin_notifications ───
    await db.execute(`
      CREATE TABLE IF NOT EXISTS admin_notifications (
        id SERIAL PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        related_id TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // ─── Indexes ───
    await db.execute(`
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
  },
  down: async (db: any) => {
    await db.execute(`
      DROP INDEX IF EXISTS idx_admin_assignments_clerk_id;
      DROP INDEX IF EXISTS idx_admin_assignments_is_active;
      DROP INDEX IF EXISTS idx_user_activity_logs_user_id;
      DROP INDEX IF EXISTS idx_user_activity_logs_created_at;
      DROP INDEX IF EXISTS idx_admin_audit_logs_actor_id;
      DROP INDEX IF EXISTS idx_admin_audit_logs_created_at;
      DROP INDEX IF EXISTS idx_feature_usage_events_user_id;
      DROP INDEX IF EXISTS idx_feature_usage_events_feature;
      DROP INDEX IF EXISTS idx_feature_usage_events_created_at;
      DROP INDEX IF EXISTS idx_admin_notifications_is_read;
      DROP INDEX IF EXISTS idx_users_is_suspended;
      DROP INDEX IF EXISTS idx_users_clerk_id;
    `);
    await db.execute(`
      DROP TABLE IF EXISTS admin_notifications;
      DROP TABLE IF EXISTS feature_usage_events;
      DROP TABLE IF EXISTS admin_audit_logs;
      DROP TABLE IF EXISTS user_activity_logs;
      DROP TABLE IF EXISTS admin_assignments;
    `);
    await db.execute(`
      ALTER TABLE users
      DROP COLUMN IF EXISTS is_suspended,
      DROP COLUMN IF EXISTS suspension_reason;
    `);
  },
} satisfies Migration;
