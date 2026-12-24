import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userProjectsTable = pgTable("user_projects", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  projectName: text("project_name").notNull(),
  projectDescription: text("project_description").notNull(),
  technologiesUsed: text("technologies_used").array().default([]),
  projectStartDate: timestamp("project_start_date"),
  projectEndDate: timestamp("project_end_date"),
  githubUrl: text("github_url"),
  liveUrl: text("live_url"),
  projectImage: text("project_image"),
  keyContributions: text("key_contributions"),
  projectStatus: text("project_status").notNull().default("completed"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserProjectSchema = createInsertSchema(userProjectsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserProject = z.infer<typeof insertUserProjectSchema>;
export type UserProject = typeof userProjectsTable.$inferSelect;
