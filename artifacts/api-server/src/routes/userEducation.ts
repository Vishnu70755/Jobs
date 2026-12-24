import { Router } from "express";
import { db, userEducationTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-education
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const education = await db.select().from(userEducationTable)
      .where(eq(userEducationTable.userId, user.id))
      .orderBy(desc(userEducationTable.createdAt));
    res.json(education);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-education
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { qualification, degree, specialization, collegeUniversity, universityLocation, startYear, graduationYear, cgpaPercentage, educationStatus, description } = req.body;

    const [record] = await db.insert(userEducationTable).values({
      userId: user.id,
      qualification,
      degree: degree ?? null,
      specialization: specialization ?? null,
      collegeUniversity,
      universityLocation: universityLocation ?? null,
      startYear: startYear ?? null,
      graduationYear: graduationYear ?? null,
      cgpaPercentage: cgpaPercentage ?? null,
      educationStatus: educationStatus ?? "completed",
      description: description ?? null,
    }).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /user-education/:id
router.get("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const [record] = await db.select().from(userEducationTable).where(and(eq(userEducationTable.id, id), eq(userEducationTable.userId, user.id)));
    if (!record) { res.status(404).json({ error: "Not found" }); return; }
    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-education/:id
router.patch("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const { qualification, degree, specialization, collegeUniversity, universityLocation, startYear, graduationYear, cgpaPercentage, educationStatus, description } = req.body;

    const [updated] = await db.update(userEducationTable)
      .set({
        ...(qualification !== undefined && { qualification }),
        ...(degree !== undefined && { degree }),
        ...(specialization !== undefined && { specialization }),
        ...(collegeUniversity !== undefined && { collegeUniversity }),
        ...(universityLocation !== undefined && { universityLocation }),
        ...(startYear !== undefined && { startYear }),
        ...(graduationYear !== undefined && { graduationYear }),
        ...(cgpaPercentage !== undefined && { cgpaPercentage }),
        ...(educationStatus !== undefined && { educationStatus }),
        ...(description !== undefined && { description }),
        updatedAt: new Date(),
      })
      .where(and(eq(userEducationTable.id, id), eq(userEducationTable.userId, user.id)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-education/:id
router.delete("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    await db.delete(userEducationTable).where(and(eq(userEducationTable.id, id), eq(userEducationTable.userId, user.id)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
