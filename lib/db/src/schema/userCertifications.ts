import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userCertificationsTable = pgTable("user_certifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  certificationName: text("certification_name").notNull(),
  issuingOrganization: text("issuing_organization").notNull(),
  issueDate: timestamp("issue_date").notNull(),
  expirationDate: timestamp("expiration_date"),
  credentialId: text("credential_id"),
  credentialUrl: text("credential_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserCertificationSchema = createInsertSchema(userCertificationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserCertification = z.infer<typeof insertUserCertificationSchema>;
export type UserCertification = typeof userCertificationsTable.$inferSelect;
