import { Router, Request, Response, NextFunction } from "express";
import { mailService } from "../lib/mail";
import { logger } from "../lib/logger";
import { getWelcomeEmailTemplate } from "../lib/email-templates";

const router = Router();

/**
 * Clerk webhook endpoint.
 * Expects Clerk to send JSON payload with event type.
 * We handle 'session.created' to send the user welcome email.
 */
router.post("/clerk", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type, data } = req.body;

    // We only care about session creation events
    if (type !== "session.created") {
      // Acknowledge other events
      return res.status(200).json({ received: true });
    }

    const session = data; // Clerk session object
    // Extract user info from session
    const userId = session?.user_id;
    const email = session?.email_addresses?.[0]?.email_address ?? "";
    const firstName = session?.first_name ?? "";
    const lastName = session?.last_name ?? "";
    const fullName = `${firstName} ${lastName}`.trim() || "Unknown User";

    // Additional request info
    const ip = req.ip || req.headers["x-forwarded-for"]?.toString() || "";
    const userAgent = req.get("user-agent") ?? "";

    // Determine if new or returning user based on session creation time vs user creation time?
    // For simplicity, treat as new if user created within last 5 minutes (using session.created_at)
    const now = Date.now();
    const sessionCreatedAt = session?.created_at ? new Date(session.created_at).getTime() : now;
    const isNewUser = (now - sessionCreatedAt) < 5 * 60 * 1000; // 5 minutes
    const loginType = isNewUser ? "New User" : "Returning User";

    // Send welcome email to the user (if we have an email)
    if (email) {
      const userTemplate = getWelcomeEmailTemplate(
        firstName || "there",
        `${process.env.BASE_URL || "http://localhost:3000"}`
      );
      await mailService.sendTemplateEmail(email, userTemplate);
      logger.info({
        email,
        userId,
        timestamp: new Date().toISOString(),
        event: 'welcome_email_sent',
        success: true
      }, "Welcome email sent to user");
    }

    return res.status(200).json({ sent: true });
  } catch (err) {
    logger.error({
      err: err instanceof Error ? err.message : String(err),
      timestamp: new Date().toISOString(),
      event: 'webhook_processing_error'
    }, "Error processing clerk webhook");
    // Still respond 200 to avoid retries
    return res.status(200).json({ error: "Internal error" });
  }
});

function escapeHtml(text: string): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default router;