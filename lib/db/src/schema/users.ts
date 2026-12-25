import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  clerkId: text("clerk_id").notNull().unique(),
  email: text("email").notNull().unique(),
  name: text("name"),
  // Basic personal information (profile section A)
  title: text("title"),                    // professional headline
  location: text("location"),              // free-form location
  phone: text("phone"),
  bio: text("bio"),
  dateOfBirth: text("date_of_birth"),
  gender: text("gender"),
  portfolio: text("portfolio"),            // portfolio / personal website URL
  linkedinUrl: text("linkedin_url"),
  githubUrl: text("github_url"),
  skills: text("skills").array().default([]),
  experience: text("experience"),          // total experience summary
  targetRole: text("target_role"),         // preferred job role
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerificationToken: text("email_verification_token"),
  emailVerificationExpires: timestamp("email_verification_expires"),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  // Track last session ID for login notifications
  lastSessionId: text("last_session_id"),
  // Track last login timestamp
  lastLoginAt: timestamp("last_login_at"),
  // Account suspension flag (admin-controlled)
  isSuspended: boolean("is_suspended").notNull().default(false),
  // Suspension reason (admin-controlled)
  suspensionReason: text("suspension_reason"),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;