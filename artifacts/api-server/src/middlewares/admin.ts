import { type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { db, usersTable, adminAssignmentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

/**
 * All system permissions. The Main Admin implicitly has all of these.
 */
export const ALL_PERMISSIONS: string[] = [
  "dashboard.view",
  "users.view",
  "users.edit",
  "users.suspend",
  "users.activate",
  "users.delete",
  "activity.view",
  "activity.export",
  "applications.view",
  "applications.manage",
  "analytics.view",
  "analytics.export",
  "resumes.view",
  "resumes.analytics",
  "reports.view",
  "reports.export",
  "admins.view",
  "admins.create",
  "admins.permissions",
  "admins.revoke",
  "audit_logs.view",
  "settings.view",
  "settings.manage",
  "security.view",
  "security.manage",
  "system.health",
];

export type Permission = string;

/**
 * Returns the MAIN_ADMIN_CLERK_ID from server-side environment only.
 * This value is never exposed to the frontend.
 */
function getMainAdminClerkId(): string {
  const id = process.env.MAIN_ADMIN_CLERK_ID;
  if (!id) {
    throw new Error(
      "MAIN_ADMIN_CLERK_ID environment variable is not set. Configure it before starting the server."
    );
  }
  return id;
}

/**
 * Result of resolveAdminContext.
 */
export interface AdminContext {
  isMainAdmin: boolean;
  isAdmin: boolean;
  permissions: Permission[];
  clerkId: string | null;
}

/**
 * Resolve the admin context for the current request.
 * - Checks MAIN_ADMIN_CLERK_ID env var (server-side secret).
 * - Falls back to database-backed temporary admin assignment.
 * - Never trusts client-supplied roles.
 */
export async function resolveAdminContext(
  req: Request
): Promise<AdminContext> {
  const { userId } = getAuth(req);
  const clerkId = userId ?? null;

  if (!clerkId) {
    return { isMainAdmin: false, isAdmin: false, permissions: [], clerkId: null };
  }

  // ─── Main Admin check (server-side secret) ───
  try {
    const mainAdminId = getMainAdminClerkId();
    if (clerkId === mainAdminId) {
      // Verify the Main Admin exists in our users table (fail securely if not)
      const user = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.clerkId, clerkId))
        .limit(1);
      if (user.length === 0) {
        // Main Admin identity configured but user record missing — fail securely
        return {
          isMainAdmin: false,
          isAdmin: false,
          permissions: [],
          clerkId,
        };
      }
      return {
        isMainAdmin: true,
        isAdmin: true,
        permissions: ALL_PERMISSIONS,
        clerkId,
      };
    }
  } catch {
    // MAIN_ADMIN_CLERK_ID not configured — fall through to temp admin check
  }

  // ─── Temporary admin check (database-backed) ───
  const assignment = await db
    .select()
    .from(adminAssignmentsTable)
    .where(
      and(
        eq(adminAssignmentsTable.clerkId, clerkId),
        eq(adminAssignmentsTable.isActive, true)
      )
    )
    .limit(1);

  if (assignment.length > 0) {
    const a = assignment[0];
    // Check expiration
    if (a.expiresAt && new Date(a.expiresAt) < new Date()) {
      // Expired — deactivate
      await db
        .update(adminAssignmentsTable)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(adminAssignmentsTable.id, a.id));
      return { isMainAdmin: false, isAdmin: false, permissions: [], clerkId };
    }

    let permissions: Permission[] = [];
    try {
      permissions = JSON.parse(a.permissions) as Permission[];
    } catch {
      permissions = [];
    }

    return {
      isMainAdmin: false,
      isAdmin: true,
      permissions,
      clerkId,
    };
  }

  return { isMainAdmin: false, isAdmin: false, permissions: [], clerkId };
}

/**
 * Middleware: require the caller to be the Main Admin.
 */
export async function requireMainAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const ctx = await resolveAdminContext(req);
  if (!ctx.isMainAdmin) {
    res.status(403).json({ error: "Main Admin access required" });
    return;
  }
  (req as any).adminContext = ctx;
  next();
}

/**
 * Middleware: require the caller to be any admin (Main or Temporary).
 */
export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const ctx = await resolveAdminContext(req);
  if (!ctx.isAdmin) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  (req as any).adminContext = ctx;
  next();
}

/**
 * Middleware: require a specific permission.
 */
export function requirePermission(permission: Permission) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const ctx = (req as any).adminContext as AdminContext | undefined;
    if (!ctx || !ctx.isAdmin) {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    if (!ctx.permissions.includes(permission)) {
      res.status(403).json({ error: `Permission required: ${permission}` });
      return;
    }
    next();
  };
}

/**
 * Helper: check if a context has a permission (for use inside route handlers).
 */
export function hasPermission(ctx: AdminContext, permission: Permission): boolean {
  return ctx.isAdmin && ctx.permissions.includes(permission);
}
