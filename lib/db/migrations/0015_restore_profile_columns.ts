import { sql } from "drizzle-orm";

/**
 * Restore profile columns to the users table that were dropped by migration 0013.
 *
 * Migration 0013 removed all profile columns (title, location, phone, bio,
 * date_of_birth, gender, portfolio, linkedin_url, github_url, skills,
 * experience, target_role) plus role, is_suspended, admin_notification_sent.
 * Migration 0014 only restored is_suspended and suspension_reason — the profile
 * columns were never restored, causing GET /api/users/me to fail with HTTP 500.
 *
 * Uses IF NOT EXISTS so it is safe to re-run on any database state.
 * Preserves all existing user data — no columns are dropped.
 */
export async function up() {
  await sql`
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
  `;
}

export async function down() {
  await sql`
    ALTER TABLE users
    DROP COLUMN IF EXISTS title,
    DROP COLUMN IF EXISTS location,
    DROP COLUMN IF EXISTS phone,
    DROP COLUMN IF EXISTS bio,
    DROP COLUMN IF EXISTS date_of_birth,
    DROP COLUMN IF EXISTS gender,
    DROP COLUMN IF EXISTS portfolio,
    DROP COLUMN IF EXISTS linkedin_url,
    DROP COLUMN IF EXISTS github_url,
    DROP COLUMN IF EXISTS skills,
    DROP COLUMN IF EXISTS experience,
    DROP COLUMN IF EXISTS target_role
  `;
}
