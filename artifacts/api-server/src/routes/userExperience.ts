import { Router } from "express";
import { db, userExperienceTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-experience
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const experience = await db.select().from(userExperienceTable)
      .where(eq(userExperienceTable.userId, user.id))
      .orderBy(desc(userExperienceTable.startDate));
    res.json(experience);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-experience
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { jobTitle, companyName, employmentType, location, startDate, endDate, currentlyWorking, responsibilities, achievements, technologiesUsed } = req.body;

    const insertValues: any = {
      userId: user.id,
      jobTitle,
      companyName: companyName ?? null,
      employmentType: employmentType ?? "full_time",
      location: location ?? null,
      ...(startDate ? { startDate: new Date(startDate) } : {}),
      ...(endDate ? { endDate: new Date(endDate) } : {}),
      currentlyWorking: currentlyWorking ?? false,
      responsibilities: responsibilities ?? null,
      achievements: achievements ?? null,
      technologiesUsed: technologiesUsed ?? [],
    };

    const [record] = await db.insert(userExperienceTable).values(insertValues).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /user-experience/:id
router.get("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const [record] = await db.select().from(userExperienceTable).where(and(eq(userExperienceTable.id, id), eq(userExperienceTable.userId, user.id)));
    if (!record) { res.status(404).json({ error: "Not found" }); return; }
    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-experience/:id
router.patch("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const { jobTitle, companyName, employmentType, location, startDate, endDate, currentlyWorking, responsibilities, achievements, technologiesUsed } = req.body;

    const [updated] = await db.update(userExperienceTable)
      .set({
        ...(jobTitle !== undefined && { jobTitle }),
        ...(companyName !== undefined && { companyName }),
        ...(employmentType !== undefined && { employmentType }),
        ...(location !== undefined && { location }),
        ...(startDate !== undefined && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
        ...(currentlyWorking !== undefined && { currentlyWorking }),
        ...(responsibilities !== undefined && { responsibilities }),
        ...(achievements !== undefined && { achievements }),
        ...(technologiesUsed !== undefined && { technologiesUsed }),
        updatedAt: new Date(),
      })
      .where(and(eq(userExperienceTable.id, id), eq(userExperienceTable.userId, user.id)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-experience/:id
router.delete("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    await db.delete(userExperienceTable).where(and(eq(userExperienceTable.id, id), eq(userExperienceTable.userId, user.id)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
