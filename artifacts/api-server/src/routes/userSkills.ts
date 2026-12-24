import { Router } from "express";
import { db, userSkillsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-skills
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const skills = await db.select().from(userSkillsTable)
      .where(eq(userSkillsTable.userId, user.id))
      .orderBy(desc(userSkillsTable.createdAt));
    res.json(skills);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-skills
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { skillName, category, proficiencyLevel, yearsOfExperience } = req.body;

    const [record] = await db.insert(userSkillsTable).values({
      userId: user.id,
      skillName,
      category: category ?? "technical",
      proficiencyLevel: proficiencyLevel ?? "intermediate",
      yearsOfExperience: yearsOfExperience ?? null,
    }).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /user-skills/:id
router.get("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const [record] = await db.select().from(userSkillsTable).where(and(eq(userSkillsTable.id, id), eq(userSkillsTable.userId, user.id)));
    if (!record) { res.status(404).json({ error: "Not found" }); return; }
    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-skills/:id
router.patch("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const { skillName, category, proficiencyLevel, yearsOfExperience } = req.body;

    const [updated] = await db.update(userSkillsTable)
      .set({
        ...(skillName !== undefined && { skillName }),
        ...(category !== undefined && { category }),
        ...(proficiencyLevel !== undefined && { proficiencyLevel }),
        ...(yearsOfExperience !== undefined && { yearsOfExperience }),
        updatedAt: new Date(),
      })
      .where(and(eq(userSkillsTable.id, id), eq(userSkillsTable.userId, user.id)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-skills/:id
router.delete("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    await db.delete(userSkillsTable).where(and(eq(userSkillsTable.id, id), eq(userSkillsTable.userId, user.id)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
