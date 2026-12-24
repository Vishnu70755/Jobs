import { pgTable, serial, text, timestamp, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const userSocialLinksTable = pgTable("user_social_links", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  userPlatformUnique: unique().on(table.userId, table.platform),
}));

export const insertUserSocialLinkSchema = createInsertSchema(userSocialLinksTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserSocialLink = z.infer<typeof insertUserSocialLinkSchema>;
export type UserSocialLink = typeof userSocialLinksTable.$inferSelect;
