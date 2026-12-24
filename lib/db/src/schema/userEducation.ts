import { pgTable, serial, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userEducationTable = pgTable("user_education", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  qualification: text("qualification").notNull(),
  degree: text("degree").notNull(),
  specialization: text("specialization"),
  collegeUniversity: text("college_university").notNull(),
  universityLocation: text("university_location"),
  startYear: integer("start_year"),
  graduationYear: integer("graduation_year"),
  cgpaPercentage: text("cgpa_percentage"),
  educationStatus: text("education_status").notNull().default("completed"),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserEducationSchema = createInsertSchema(userEducationTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserEducation = z.infer<typeof insertUserEducationSchema>;
export type UserEducation = typeof userEducationTable.$inferSelect;
