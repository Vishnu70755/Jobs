import { type Request, type Response, type NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { mailService } from "../lib/mail";
import { getLoginEmailTemplate } from "../lib/email-templates";

export async function requireAuth(req: Request, res: Response, next: Function) {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

export async function getOrCreateUser(clerkId: string, email: string, name?: string): Promise<{ user: typeof usersTable.$inferSelect; isNew: boolean }> {
  const existing = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
  if (existing.length > 0) {
    return { user: existing[0], isNew: false };
  }

  const [created] = await db.insert(usersTable).values({
    clerkId,
    email,
    name: name ?? null,
  }).returning();
  return { user: created, isNew: true };
}

export async function resolveUser(req: Request, res: Response, next: NextFunction) {
  const { userId, sessionClaims } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  // Get email and name from session claims
  let email = (sessionClaims?.email as string) ?? "";
  let name = (sessionClaims?.fullName as string) ?? "";

  // If we don't have email in session claims, fetch from Clerk API
  if (!email) {
    try {
      const clerkUser = await clerkClient.users.getUser(userId);
      email = clerkUser.emailAddresses.find(emailObj => emailObj.id === clerkUser.primaryEmailAddressId)?.emailAddress ?? "";
      const firstName = clerkUser.firstName ?? "";
      const lastName = clerkUser.lastName ?? "";
      name = `${firstName} ${lastName}`.trim() || "";

      // Update the user in our database with the real email and name
      await db
        .update(usersTable)
        .set({ email, name })
        .where(eq(usersTable.clerkId, userId));
    } catch (err) {
      // If we can't fetch from Clerk API, fall back to placeholder but log the error
      req.log.warn({ userId, err: err instanceof Error ? err.message : String(err) }, "Failed to fetch user from Clerk API");
      // Keep the fallback below
    }
  }

  // Fallback to a unique placeholder if we still don't have email
  const finalEmail = email || `${userId}@noemail.jobquest`;
  const { user, isNew } = await getOrCreateUser(userId, finalEmail, name);

  let dbUser = user;
  if (!isNew && (user.email !== finalEmail || user.name !== name)) {
    await db
      .update(usersTable)
      .set({ email: finalEmail, name: name ?? null, updatedAt: new Date() })
      .where(eq(usersTable.id, user.id));
    dbUser = { ...user, email: finalEmail, name: name ?? null };
  }
  (req as any).dbUser = dbUser;

  // Check if session has changed and send login email if needed
  const currentSessionId = sessionClaims?.sid ?? null;
  if (currentSessionId && user.lastSessionId !== currentSessionId) {
    try {
      const loginTime = new Date().toLocaleString();
      const ipAddress = (typeof req.ip === 'string' ? req.ip :
    (Array.isArray(req.ip) ? req.ip[0] : '')) ||
  (typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'] :
    (Array.isArray(req.headers['x-forwarded-for']) ? req.headers['x-forwarded-for'][0] : '')) ||
  (typeof req.connection.remoteAddress === 'string' ? req.connection.remoteAddress : '') ||
  "Unknown";
      const location = "Unknown"; // We don't have a geo IP service
      const emailTemplate = getLoginEmailTemplate(
        user.name || "there",
        loginTime,
        ipAddress,
        location
      );
      await mailService.sendTemplateEmail(user.email, emailTemplate);

      // Update the user's lastSessionId and lastLoginAt in the database
      await db
        .update(usersTable)
        .set({
          lastSessionId: currentSessionId,
          lastLoginAt: new Date()
        })
        .where(eq(usersTable.id, user.id));
    } catch (emailError) {
      const errorMessage = emailError instanceof Error ? emailError.message : String(emailError);
      req.log.error({ error: errorMessage, userId: user.id }, "Failed to send login notification email");
    }
  }

  next();
}
