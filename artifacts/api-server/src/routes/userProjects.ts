import { Router } from "express";
import { db, userProjectsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-projects
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const projects = await db.select().from(userProjectsTable)
      .where(eq(userProjectsTable.userId, user.id))
      .orderBy(desc(userProjectsTable.createdAt));
    res.json(projects);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-projects
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { projectName, projectDescription, technologiesUsed, projectStartDate, projectEndDate, githubUrl, liveUrl, projectImage, keyContributions, projectStatus } = req.body;

    const [record] = await db.insert(userProjectsTable).values({
      userId: user.id,
      projectName,
      projectDescription: projectDescription ?? null,
      technologiesUsed: technologiesUsed ?? [],
      projectStartDate: projectStartDate ? new Date(projectStartDate) : null,
      projectEndDate: projectEndDate ? new Date(projectEndDate) : null,
      githubUrl: githubUrl ?? null,
      liveUrl: liveUrl ?? null,
      projectImage: projectImage ?? null,
      keyContributions: keyContributions ?? null,
      projectStatus: projectStatus ?? "completed",
    }).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /user-projects/:id
router.get("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const [record] = await db.select().from(userProjectsTable).where(and(eq(userProjectsTable.id, id), eq(userProjectsTable.userId, user.id)));
    if (!record) { res.status(404).json({ error: "Not found" }); return; }
    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-projects/:id
router.patch("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const { projectName, projectDescription, technologiesUsed, projectStartDate, projectEndDate, githubUrl, liveUrl, projectImage, keyContributions, projectStatus } = req.body;

    const [updated] = await db.update(userProjectsTable)
      .set({
        ...(projectName !== undefined && { projectName }),
        ...(projectDescription !== undefined && { projectDescription }),
        ...(technologiesUsed !== undefined && { technologiesUsed }),
        ...(projectStartDate !== undefined && { projectStartDate: projectStartDate ? new Date(projectStartDate) : null }),
        ...(projectEndDate !== undefined && { projectEndDate: projectEndDate ? new Date(projectEndDate) : null }),
        ...(githubUrl !== undefined && { githubUrl }),
        ...(liveUrl !== undefined && { liveUrl }),
        ...(projectImage !== undefined && { projectImage }),
        ...(keyContributions !== undefined && { keyContributions }),
        ...(projectStatus !== undefined && { projectStatus }),
        updatedAt: new Date(),
      })
      .where(and(eq(userProjectsTable.id, id), eq(userProjectsTable.userId, user.id)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-projects/:id
router.delete("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    await db.delete(userProjectsTable).where(and(eq(userProjectsTable.id, id), eq(userProjectsTable.userId, user.id)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
