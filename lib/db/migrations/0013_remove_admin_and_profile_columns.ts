import { sql } from "drizzle-orm";

/**
 * Remove Admin and Profile functionality from the users table.
 *
 * Drops columns that were only used by the removed Admin and Profile features:
 *   - profile columns: title, location, skills, experience, target_role,
 *     linkedin_url, github_url, phone, bio, date_of_birth, gender, portfolio
 *   - admin columns: role, is_suspended, admin_notification_sent
 *
 * Preserved (still used by normal auth / login flows):
 *   email_verification_token/expires, password_reset_token/expires,
 *   last_session_id, last_login_at.
 *
 * NOTE: This migration file is created but NOT executed, per the requirement
 * not to run destructive production database migrations automatically.
 */
export async function up(db: any) {
  await sql`
    ALTER TABLE users
    DROP COLUMN IF EXISTS title,
    DROP COLUMN IF EXISTS location,
    DROP COLUMN IF EXISTS skills,
    DROP COLUMN IF EXISTS experience,
    DROP COLUMN IF EXISTS target_role,
    DROP COLUMN IF EXISTS linkedin_url,
    DROP COLUMN IF EXISTS github_url,
    DROP COLUMN IF EXISTS phone,
    DROP COLUMN IF EXISTS bio,
    DROP COLUMN IF EXISTS date_of_birth,
    DROP COLUMN IF EXISTS gender,
    DROP COLUMN IF EXISTS portfolio,
    DROP COLUMN IF EXISTS role,
    DROP COLUMN IF EXISTS is_suspended,
    DROP COLUMN IF EXISTS admin_notification_sent
  `;
}

export async function down(db: any) {
  await sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS title TEXT,
    ADD COLUMN IF NOT EXISTS location TEXT,
    ADD COLUMN IF NOT EXISTS skills TEXT[] DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS experience TEXT,
    ADD COLUMN IF NOT EXISTS target_role TEXT,
    ADD COLUMN IF NOT EXISTS linkedin_url TEXT,
    ADD COLUMN IF NOT EXISTS github_url TEXT,
    ADD COLUMN IF NOT EXISTS phone TEXT,
    ADD COLUMN IF NOT EXISTS bio TEXT,
    ADD COLUMN IF NOT EXISTS date_of_birth TEXT,
    ADD COLUMN IF NOT EXISTS gender TEXT,
    ADD COLUMN IF NOT EXISTS portfolio TEXT,
    ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user',
    ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS admin_notification_sent BOOLEAN NOT NULL DEFAULT FALSE
  `;
}
