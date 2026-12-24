import { Router } from "express";
import { db, userJobPreferencesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-job-preferences
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const [prefs] = await db.select().from(userJobPreferencesTable).where(eq(userJobPreferencesTable.userId, user.id));
    if (!prefs) { res.status(404).json({ error: "Not found" }); return; }
    res.json(prefs);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-job-preferences
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { preferredRoles, preferredLocations, workModePreference, employmentTypePreference, expectedSalaryMin, expectedSalaryMax, expectedSalaryCurrency, experienceLevel, preferredIndustries, preferredTechnologies } = req.body;

    const [existing] = await db.select().from(userJobPreferencesTable).where(eq(userJobPreferencesTable.userId, user.id));
    if (existing) { res.status(400).json({ error: "Job preferences already exist. Use PATCH to update." }); return; }

    const [record] = await db.insert(userJobPreferencesTable).values({
      userId: user.id,
      preferredRoles: preferredRoles ?? [],
      preferredLocations: preferredLocations ?? [],
      workModePreference: workModePreference ?? null,
      employmentTypePreference: employmentTypePreference ?? null,
      expectedSalaryMin: expectedSalaryMin ?? null,
      expectedSalaryMax: expectedSalaryMax ?? null,
      expectedSalaryCurrency: expectedSalaryCurrency ?? "INR",
      experienceLevel: experienceLevel ?? null,
      preferredIndustries: preferredIndustries ?? [],
      preferredTechnologies: preferredTechnologies ?? [],
    }).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-job-preferences
router.patch("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { preferredRoles, preferredLocations, workModePreference, employmentTypePreference, expectedSalaryMin, expectedSalaryMax, expectedSalaryCurrency, experienceLevel, preferredIndustries, preferredTechnologies } = req.body;

    const [record] = await db.update(userJobPreferencesTable)
      .set({
        ...(preferredRoles !== undefined && { preferredRoles }),
        ...(preferredLocations !== undefined && { preferredLocations }),
        ...(workModePreference !== undefined && { workModePreference }),
        ...(employmentTypePreference !== undefined && { employmentTypePreference }),
        ...(expectedSalaryMin !== undefined && { expectedSalaryMin }),
        ...(expectedSalaryMax !== undefined && { expectedSalaryMax }),
        ...(expectedSalaryCurrency !== undefined && { expectedSalaryCurrency }),
        ...(experienceLevel !== undefined && { experienceLevel }),
        ...(preferredIndustries !== undefined && { preferredIndustries }),
        ...(preferredTechnologies !== undefined && { preferredTechnologies }),
        updatedAt: new Date(),
      })
      .where(eq(userJobPreferencesTable.userId, user.id))
      .returning();
    if (!record) { res.status(404).json({ error: "Not found" }); return; }

    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-job-preferences
router.delete("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    await db.delete(userJobPreferencesTable).where(eq(userJobPreferencesTable.userId, user.id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
