import { Router } from "express";
import { db, userSocialLinksTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { resolveUser } from "../middlewares/auth";

const router = Router();

// GET /user-social-links
router.get("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const links = await db.select().from(userSocialLinksTable)
      .where(eq(userSocialLinksTable.userId, user.id))
      .orderBy(desc(userSocialLinksTable.createdAt));
    res.json(links);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /user-social-links
router.post("/", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const { platform, url } = req.body;

    const [record] = await db.insert(userSocialLinksTable).values({
      userId: user.id,
      platform,
      url,
    }).returning();

    res.status(201).json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /user-social-links/:id
router.get("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const [record] = await db.select().from(userSocialLinksTable).where(and(eq(userSocialLinksTable.id, id), eq(userSocialLinksTable.userId, user.id)));
    if (!record) { res.status(404).json({ error: "Not found" }); return; }
    res.json(record);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /user-social-links/:id
router.patch("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    const { platform, url } = req.body;

    const [updated] = await db.update(userSocialLinksTable)
      .set({
        ...(platform !== undefined && { platform }),
        ...(url !== undefined && { url }),
        updatedAt: new Date(),
      })
      .where(and(eq(userSocialLinksTable.id, id), eq(userSocialLinksTable.userId, user.id)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }

    res.json(updated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /user-social-links/:id
router.delete("/:id", resolveUser, async (req, res) => {
  try {
    const user = (req as any).dbUser;
    const id = parseInt(req.params["id"] as string);
    await db.delete(userSocialLinksTable).where(and(eq(userSocialLinksTable.id, id), eq(userSocialLinksTable.userId, user.id)));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
