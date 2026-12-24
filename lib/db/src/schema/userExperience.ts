import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userExperienceTable = pgTable("user_experience", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  jobTitle: text("job_title").notNull(),
  companyName: text("company_name").notNull(),
  employmentType: text("employment_type").notNull().default("full_time"),
  location: text("location"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  currentlyWorking: boolean("currently_working").notNull().default(false),
  responsibilities: text("responsibilities"),
  achievements: text("achievements"),
  technologiesUsed: text("technologies_used").array().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserExperienceSchema = createInsertSchema(userExperienceTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserExperience = z.infer<typeof insertUserExperienceSchema>;
export type UserExperience = typeof userExperienceTable.$inferSelect;
