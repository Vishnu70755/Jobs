import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userJobPreferencesTable = pgTable("user_job_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }).unique(),
  preferredRoles: text("preferred_roles").array().default([]),
  preferredLocations: text("preferred_locations").array().default([]),
  workModePreference: text("work_mode_preference"),
  employmentTypePreference: text("employment_type_preference"),
  expectedSalaryMin: integer("expected_salary_min"),
  expectedSalaryMax: integer("expected_salary_max"),
  expectedSalaryCurrency: text("expected_salary_currency").default("INR"),
  experienceLevel: text("experience_level"),
  preferredIndustries: text("preferred_industries").array().default([]),
  preferredTechnologies: text("preferred_technologies").array().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserJobPreferencesSchema = createInsertSchema(userJobPreferencesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserJobPreferences = z.infer<typeof insertUserJobPreferencesSchema>;
export type UserJobPreferences = typeof userJobPreferencesTable.$inferSelect;
