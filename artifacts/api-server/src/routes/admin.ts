import { Router } from "express";
import { db, usersTable, adminAssignmentsTable, adminAuditLogsTable, userActivityLogsTable, adminNotificationsTable, featureUsageEventsTable, applicationsTable } from "@workspace/db";
import { eq, and, or, ilike, desc, asc, count, sql, gte } from "drizzle-orm";
import { resolveAdminContext, requireMainAdmin, requireAdmin, requirePermission, ALL_PERMISSIONS, type Permission, type AdminContext } from "../middlewares/admin";
import { recordAdminAudit } from "../lib/admin-audit";
import { recordUserActivity } from "../lib/activity";

const router = Router();

// ─── Helper: get admin context from req ───
function getAdminCtx(req: any): AdminContext {
  return req.adminContext as AdminContext;
}

// ─── Helper: coerce query string (Express 5 types query values as
//    string | ParsedQs | (string | ParsedQs)[] | undefined) ───
function qs(val: unknown): string | undefined {
  if (val === undefined || val === null) return undefined;
  if (typeof val === "string") return val;
  if (Array.isArray(val)) return qs(val[0]);
  return undefined;
}

// ─── Helper: audit log wrapper ───
async function audit(req: any, actorRole: "main" | "temporary", action: string, targetResource?: string, targetId?: string, success = true, metadata?: Record<string, unknown>) {
  const ctx = getAdminCtx(req);
  await recordAdminAudit({
    actorId: ctx.clerkId!,
    actorRole,
    action,
    targetResource,
    targetId,
    success,
    metadata,
  });
}

// ============================================================================
// DASHBOARD STATS
// ============================================================================

router.get("/dashboard/stats", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.isMainAdmin && !ALL_PERMISSIONS.includes("dashboard.view") && !ctx.permissions.includes("dashboard.view")) {
      res.status(403).json({ error: "Permission required: dashboard.view" });
      return;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const totalUsers = await db.select({ count: count() }).from(usersTable);
    const activeUsers = await db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.isSuspended, false));
    const suspendedUsers = await db
      .select({ count: count() })
      .from(usersTable)
      .where(eq(usersTable.isSuspended, true));
    const newUsersToday = await db
      .select({ count: count() })
      .from(usersTable)
      .where(gte(usersTable.createdAt, todayStart));
    const newUsersThisWeek = await db
      .select({ count: count() })
      .from(usersTable)
      .where(gte(usersTable.createdAt, weekStart));
    const newUsersThisMonth = await db
      .select({ count: count() })
      .from(usersTable)
      .where(gte(usersTable.createdAt, monthStart));

    const uniqueLogins = await db
      .select({ count: count(sql`distinct ${userActivityLogsTable.userId}`) })
      .from(userActivityLogsTable)
      .where(eq(userActivityLogsTable.eventType, "login"));
    const totalLoginSessions = await db
      .select({ count: count() })
      .from(userActivityLogsTable)
      .where(eq(userActivityLogsTable.eventType, "login"));

    const totalApps = await db
      .select({ count: count() })
      .from(applicationsTable);

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "admin_operation", "dashboard:stats", undefined, true, { action: "view_stats" });

    res.json({
      users: {
        total: Number(totalUsers[0]?.count) || 0,
        active: Number(activeUsers[0]?.count) || 0,
        suspended: Number(suspendedUsers[0]?.count) || 0,
        newToday: Number(newUsersToday[0]?.count) || 0,
        newThisWeek: Number(newUsersThisWeek[0]?.count) || 0,
        newThisMonth: Number(newUsersThisMonth[0]?.count) || 0,
        uniqueLogins: Number(uniqueLogins[0]?.count) || 0,
        totalLoginSessions: Number(totalLoginSessions[0]?.count) || 0,
      },
      applications: {
        total: Number(totalApps[0]?.count) || 0,
      },
      timestamp: now.toISOString(),
    });
  } catch (err) {
    console.error("Dashboard stats error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// USER MANAGEMENT
// ============================================================================

router.get("/users", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("users.view")) {
      res.status(403).json({ error: "Permission required: users.view" });
      return;
    }

    const search = qs(req.query.search);
    const status = qs(req.query.status);
    const sortBy = qs(req.query.sortBy) || "createdAt";
    const sortDir = qs(req.query.sortDir) || "desc";
    const page = qs(req.query.page) || "1";
    const limit = qs(req.query.limit) || "20";

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    if (search) {
      conditions.push(
        or(
          ilike(usersTable.name, `%${search}%`),
          ilike(usersTable.email, `%${search}%`),
          ilike(usersTable.clerkId, `%${search}%`)
        )
      );
    }
    if (status === "suspended") {
      conditions.push(eq(usersTable.isSuspended, true));
    } else if (status === "active") {
      conditions.push(eq(usersTable.isSuspended, false));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const orderDir = sortDir === "asc" ? asc : desc;
    const orderColumn = (usersTable as any)[sortBy] || usersTable.createdAt;

    const users = await db
      .select({
        id: usersTable.id,
        clerkId: usersTable.clerkId,
        email: usersTable.email,
        name: usersTable.name,
        isSuspended: usersTable.isSuspended,
        suspensionReason: usersTable.suspensionReason,
        createdAt: usersTable.createdAt,
        lastLoginAt: usersTable.lastLoginAt,
      })
      .from(usersTable)
      .where(whereClause)
      .orderBy(orderDir(orderColumn))
      .limit(limitNum)
      .offset(offset);

    const [totalResult] = await db
      .select({ count: count() })
      .from(usersTable)
      .where(whereClause);

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "admin_operation", "users:list", undefined, true, { search, status, page: pageNum });

    res.json({
      users,
      total: Number(totalResult?.count) || 0,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil((Number(totalResult?.count) || 0) / limitNum),
    });
  } catch (err) {
    console.error("User list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/users/:clerkId", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("users.view")) {
      res.status(403).json({ error: "Permission required: users.view" });
      return;
    }

    const clerkId = qs(req.params.clerkId);
    if (!clerkId) {
      res.status(400).json({ error: "Invalid clerk ID" });
      return;
    }

    const user = await db
      .select({
        id: usersTable.id,
        clerkId: usersTable.clerkId,
        email: usersTable.email,
        name: usersTable.name,
        isSuspended: usersTable.isSuspended,
        suspensionReason: usersTable.suspensionReason,
        emailVerified: usersTable.emailVerified,
        createdAt: usersTable.createdAt,
        lastLoginAt: usersTable.lastLoginAt,
      })
      .from(usersTable)
      .where(eq(usersTable.clerkId, clerkId))
      .limit(1);

    if (user.length === 0) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "admin_operation", `users:${clerkId}`, clerkId, true, { action: "view_profile" });

    res.json({ user: user[0] });
  } catch (err) {
    console.error("User profile error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/users/:clerkId/suspend", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("users.suspend")) {
      res.status(403).json({ error: "Permission required: users.suspend" });
      return;
    }

    const clerkId = qs(req.params.clerkId);
    if (!clerkId) {
      res.status(400).json({ error: "Invalid clerk ID" });
      return;
    }

    const { reason } = req.body as { reason?: string };

    // Protect Main Admin from suspension
    const mainAdminId = process.env.MAIN_ADMIN_CLERK_ID;
    if (mainAdminId && clerkId === mainAdminId) {
      res.status(403).json({ error: "Main Admin cannot be suspended" });
      return;
    }

    const [updated] = await db
      .update(usersTable)
      .set({ isSuspended: true, suspensionReason: reason ?? null, updatedAt: new Date() })
      .where(eq(usersTable.clerkId, clerkId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "user_suspend", `users:${clerkId}`, clerkId, true, { reason });

    res.json({ message: "User suspended", user: updated });
  } catch (err) {
    console.error("Suspend user error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/users/:clerkId/activate", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("users.activate")) {
      res.status(403).json({ error: "Permission required: users.activate" });
      return;
    }

    const clerkId = qs(req.params.clerkId);
    if (!clerkId) {
      res.status(400).json({ error: "Invalid clerk ID" });
      return;
    }

    const [updated] = await db
      .update(usersTable)
      .set({ isSuspended: false, suspensionReason: null, updatedAt: new Date() })
      .where(eq(usersTable.clerkId, clerkId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "user_reactivate", `users:${clerkId}`, clerkId, true, {});

    res.json({ message: "User activated", user: updated });
  } catch (err) {
    console.error("Activate user error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/users/:clerkId", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("users.delete")) {
      res.status(403).json({ error: "Permission required: users.delete" });
      return;
    }

    const clerkId = qs(req.params.clerkId);
    if (!clerkId) {
      res.status(400).json({ error: "Invalid clerk ID" });
      return;
    }

    const { confirm } = req.body as { confirm?: boolean };

    // Protect Main Admin from deletion
    const mainAdminId = process.env.MAIN_ADMIN_CLERK_ID;
    if (mainAdminId && clerkId === mainAdminId) {
      res.status(403).json({ error: "Main Admin cannot be deleted" });
      return;
    }

    if (confirm !== true) {
      res.status(400).json({ error: "Confirmation required" });
      return;
    }

    const [deleted] = await db
      .delete(usersTable)
      .where(eq(usersTable.clerkId, clerkId))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "user_delete", `users:${clerkId}`, clerkId, true, {});

    res.json({ message: "User deleted", user: deleted });
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// USER ACTIVITY
// ============================================================================

router.get("/activity", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("activity.view")) {
      res.status(403).json({ error: "Permission required: activity.view" });
      return;
    }

    const userId = qs(req.query.userId);
    const eventType = qs(req.query.eventType);
    const feature = qs(req.query.feature);
    const page = qs(req.query.page) || "1";
    const limit = qs(req.query.limit) || "50";

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    if (userId) conditions.push(eq(userActivityLogsTable.userId, userId));
    if (eventType) conditions.push(eq(userActivityLogsTable.eventType, eventType));
    if (feature) conditions.push(eq(userActivityLogsTable.feature, feature));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const activities = await db
      .select()
      .from(userActivityLogsTable)
      .where(whereClause)
      .orderBy(desc(userActivityLogsTable.createdAt))
      .limit(limitNum)
      .offset(offset);

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "admin_operation", "activity:list", undefined, true, {});

    res.json({
      activities,
      page: pageNum,
      limit: limitNum,
    });
  } catch (err) {
    console.error("Activity list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/activity/export", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("activity.export")) {
      res.status(403).json({ error: "Permission required: activity.export" });
      return;
    }

    const activities = await db
      .select()
      .from(userActivityLogsTable)
      .orderBy(desc(userActivityLogsTable.createdAt))
      .limit(10000);

    const headers = ["id", "user_id", "event_type", "feature", "resource_id", "session_id", "metadata", "created_at"];
    const csvRows = [headers.join(","), ...activities.map(a =>
      [a.id, a.userId, a.eventType, a.feature, a.resourceId ?? "", a.sessionId ?? "", a.metadata, a.createdAt].join(",")
    )];

    await audit(req, ctx.isMainAdmin ? "main" : "temporary", "data_export", "activity:export", undefined, true, { count: activities.length });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=activity-export.csv");
    res.send(csvRows.join("\n"));
  } catch (err) {
    console.error("Activity export error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// TEMPORARY ADMIN MANAGEMENT
// ============================================================================

router.get("/admins", requireMainAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);

    const admins = await db
      .select()
      .from(adminAssignmentsTable)
      .orderBy(desc(adminAssignmentsTable.createdAt));

    await audit(req, "main", "admin_operation", "admins:list", undefined, true, {});

    res.json({ admins });
  } catch (err) {
    console.error("Admin list error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/admins", requireMainAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    const { clerkId, permissions, expiresAt } = req.body as {
      clerkId?: string;
      permissions?: string[];
      expiresAt?: string;
    };

    if (!clerkId) {
      res.status(400).json({ error: "clerkId is required" });
      return;
    }

    // Protect Main Admin from being assigned as temp admin
    const mainAdminId = process.env.MAIN_ADMIN_CLERK_ID;
    if (mainAdminId && clerkId === mainAdminId) {
      res.status(403).json({ error: "Main Admin cannot be assigned as temporary admin" });
      return;
    }

    // Verify the account exists
    const existingUser = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkId, clerkId))
      .limit(1);
    if (existingUser.length === 0) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Check if already an admin assignment
    const existingAssignment = await db
      .select()
      .from(adminAssignmentsTable)
      .where(eq(adminAssignmentsTable.clerkId, clerkId))
      .limit(1);
    if (existingAssignment.length > 0) {
      res.status(409).json({ error: "User already has an admin assignment" });
      return;
    }

    const [assignment] = await db
      .insert(adminAssignmentsTable)
      .values({
        clerkId,
        grantedBy: ctx.clerkId!,
        permissions: JSON.stringify(permissions || []),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: true,
      })
      .returning();

    await audit(req, "main", "admin_create", `admin_assignments:${assignment.id}`, clerkId, true, { permissions, expiresAt });

    res.json({ assignment });
  } catch (err) {
    console.error("Create admin error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/admins/:clerkId", requireMainAdmin, async (req, res) => {
  try {
    const clerkId = qs(req.params.clerkId);
    if (!clerkId) {
      res.status(400).json({ error: "Invalid clerk ID" });
      return;
    }

    const { permissions, isActive, expiresAt } = req.body as {
      permissions?: string[];
      isActive?: boolean;
      expiresAt?: string;
    };

    const [updated] = await db
      .update(adminAssignmentsTable)
      .set({
        ...(permissions !== undefined && { permissions: JSON.stringify(permissions) }),
        ...(isActive !== undefined && { isActive }),
        ...(expiresAt !== undefined && { expiresAt: expiresAt ? new Date(expiresAt) : null }),
        updatedAt: new Date(),
      })
      .where(eq(adminAssignmentsTable.clerkId, clerkId))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Admin assignment not found" });
      return;
    }

    await audit(req, "main", "admin_permission_modify", `admin_assignments:${updated.id}`, clerkId, true, { permissions, isActive, expiresAt });

    res.json({ assignment: updated });
  } catch (err) {
    console.error("Update admin error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/admins/:clerkId", requireMainAdmin, async (req, res) => {
  try {
    const clerkId = qs(req.params.clerkId);
    if (!clerkId) {
      res.status(400).json({ error: "Invalid clerk ID" });
      return;
    }

    const mainAdminId = process.env.MAIN_ADMIN_CLERK_ID;
    if (mainAdminId && clerkId === mainAdminId) {
      res.status(403).json({ error: "Main Admin cannot be revoked" });
      return;
    }

    const [deleted] = await db
      .delete(adminAssignmentsTable)
      .where(eq(adminAssignmentsTable.clerkId, clerkId))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Admin assignment not found" });
      return;
    }

    await audit(req, "main", "admin_permission_revoke", `admin_assignments:${deleted.id}`, clerkId, true, {});

    res.json({ message: "Admin access revoked", assignment: deleted });
  } catch (err) {
    console.error("Revoke admin error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// AUDIT LOGS
// ============================================================================

router.get("/audit-logs", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);
    if (!ctx.permissions.includes("audit_logs.view")) {
      res.status(403).json({ error: "Permission required: audit_logs.view" });
      return;
    }

    const page = qs(req.query.page) || "1";
    const limit = qs(req.query.limit) || "50";

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);
    const offset = (pageNum - 1) * limitNum;

    const logs = await db
      .select()
      .from(adminAuditLogsTable)
      .orderBy(desc(adminAuditLogsTable.createdAt))
      .limit(limitNum)
      .offset(offset);

    const [totalResult] = await db
      .select({ count: count() })
      .from(adminAuditLogsTable);

    res.json({
      logs,
      total: Number(totalResult?.count) || 0,
      page: pageNum,
      limit: limitNum,
    });
  } catch (err) {
    console.error("Audit logs error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// ADMIN NOTIFICATIONS
// ============================================================================

router.get("/notifications", requireAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);

    const notifications = await db
      .select()
      .from(adminNotificationsTable)
      .orderBy(desc(adminNotificationsTable.createdAt))
      .limit(100);

    res.json({ notifications });
  } catch (err) {
    console.error("Admin notifications error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notifications", requireMainAdmin, async (req, res) => {
  try {
    const { type, title, message, relatedId } = req.body as {
      type?: string;
      title?: string;
      message?: string;
      relatedId?: string;
    };

    if (!type || !title || !message) {
      res.status(400).json({ error: "type, title, and message are required" });
      return;
    }

    const [notification] = await db
      .insert(adminNotificationsTable)
      .values({
        type,
        title,
        message,
        ...(relatedId ? { relatedId } : {}),
        isRead: false,
      })
      .returning();

    res.json({ notification });
  } catch (err) {
    console.error("Create notification error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/notifications/:id/read", requireAdmin, async (req, res) => {
  try {
    const id = qs(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid notification ID" });
      return;
    }

    const [updated] = await db
      .update(adminNotificationsTable)
      .set({ isRead: true })
      .where(eq(adminNotificationsTable.id, parseInt(id, 10)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Notification not found" });
      return;
    }

    res.json({ notification: updated });
  } catch (err) {
    console.error("Mark notification read error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// SYSTEM HEALTH
// ============================================================================

router.get("/system/health", requireMainAdmin, async (req, res) => {
  try {
    const ctx = getAdminCtx(req);

    let dbHealthy = false;
    try {
      await db.execute(sql`SELECT 1`);
      dbHealthy = true;
    } catch {
      dbHealthy = false;
    }

    await audit(req, "main", "admin_operation", "system:health", undefined, true, { dbHealthy });

    res.json({
      database: dbHealthy ? "healthy" : "unhealthy",
      server: "healthy",
      timestamp: new Date().toISOString(),
      mainAdminConfigured: !!process.env.MAIN_ADMIN_CLERK_ID,
    });
  } catch (err) {
    console.error("System health error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ============================================================================
// PERMISSIONS LIST (for Main Admin UI)
// ============================================================================

router.get("/permissions", requireMainAdmin, async (req, res) => {
  res.json({ permissions: ALL_PERMISSIONS });
});

export default router;
