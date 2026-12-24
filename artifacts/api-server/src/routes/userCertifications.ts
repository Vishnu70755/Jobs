import { Router } from "express";
import { db, userCertificationsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-certifications
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const certifications = await db.select().from(userCertificationsTable)
      .where(eq(userCertificationsTable.userId, user.id))
      .orderBy(desc(userCertificationsTable.createdAt));
    res.json(certifications);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-certifications
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { certificationName, issuingOrganization, issueDate, expirationDate, credentialId, credentialUrl } = req.body;

    const insertValues: any = {
      userId: user.id,
      certificationName,
      issuingOrganization: issuingOrganization ?? null,
      ...(issueDate ? { issueDate: new Date(issueDate) } : {}),
      ...(expirationDate ? { expirationDate: new Date(expirationDate) } : {}),
      credentialId: credentialId ?? null,
      credentialUrl: credentialUrl ?? null,
    };

    const [record] = await db.insert(userCertificationsTable).values(insertValues).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /user-certifications/:id
router.get("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const [record] = await db.select().from(userCertificationsTable).where(and(eq(userCertificationsTable.id, id), eq(userCertificationsTable.userId, user.id)));
    if (!record) { res.status(404).json({ error: "Not found" }); return; }
    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-certifications/:id
router.patch("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const { certificationName, issuingOrganization, issueDate, expirationDate, credentialId, credentialUrl } = req.body;

    const [updated] = await db.update(userCertificationsTable)
      .set({
        ...(certificationName !== undefined && { certificationName }),
        ...(issuingOrganization !== undefined && { issuingOrganization }),
        ...(issueDate !== undefined && { issueDate: new Date(issueDate) }),
        ...(expirationDate !== undefined && { expirationDate: expirationDate ? new Date(expirationDate) : null }),
        ...(credentialId !== undefined && { credentialId }),
        ...(credentialUrl !== undefined && { credentialUrl }),
        updatedAt: new Date(),
      })
      .where(and(eq(userCertificationsTable.id, id), eq(userCertificationsTable.userId, user.id)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-certifications/:id
router.delete("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    await db.delete(userCertificationsTable).where(and(eq(userCertificationsTable.id, id), eq(userCertificationsTable.userId, user.id)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
