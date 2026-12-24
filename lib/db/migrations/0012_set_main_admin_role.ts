import { sql } from "drizzle-orm";
import { usersTable } from "../src/schema/users.ts";

export async function up(db: any) {
  // Assign the Main Admin (Super Admin) role to the configured main admin email.
  // Only the existing user with this email is affected — no new accounts are created.
  // This is safe to run multiple times (idempotent).
  await db.execute(sql`
    UPDATE users
    SET role = 'admin', updated_at = NOW()
    WHERE email = 'vishnu252223@gmail.com'
      AND role IS DISTINCT FROM 'admin'
  `);
}

export async function down(db: any) {
  // Revert: demote the main admin back to regular user.
  // Safe to run multiple times.
  await db.execute(sql`
    UPDATE users
    SET role = 'user', updated_at = NOW()
    WHERE email = 'vishnu252223@gmail.com'
      AND role = 'admin'
  `);
}
