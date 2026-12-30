import { Router, type IRouter, type RequestHandler } from "express";
import { getAuth } from "@clerk/express";
import { and, asc, eq } from "drizzle-orm";
import { db, profilesTable, scoresTable } from "@workspace/db";
import { CreateScoreBody, DeleteScoreParams, ImportScoresBody, SaveProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

// Every query below is limited to the signed-in player's own rows.
const requireAuth: RequestHandler = (req, res, next) => {
  const auth = getAuth(req);
  const userId = (auth?.sessionClaims?.userId as string | undefined) || auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  res.locals.userId = userId;
  next();
};

const publicScore = ({ userId: _, ...score }: typeof scoresTable.$inferSelect) => score;

router.get("/me", requireAuth, async (_req, res) => {
  const [profile] = await db.select().from(profilesTable).where(eq(profilesTable.userId, res.locals.userId));
  res.json({ username: profile?.username ?? null });
});

router.put("/me", requireAuth, async (req, res) => {
  const body = SaveProfileBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Use 3 to 20 letters, numbers or underscores." });
    return;
  }
  const { username } = body.data;
  const values = { username, usernameLower: username.toLowerCase() };
  try {
    await db
      .insert(profilesTable)
      .values({ userId: res.locals.userId, ...values })
      .onConflictDoUpdate({ target: profilesTable.userId, set: values });
  } catch (error) {
    const code = (error as { cause?: { code?: string } }).cause?.code;
    if (code !== "23505") throw error;
    res.status(409).json({ error: "That username is taken." });
    return;
  }
  res.json({ username });
});

router.get("/scores", requireAuth, async (_req, res) => {
  const rows = await db
    .select()
    .from(scoresTable)
    .where(eq(scoresTable.userId, res.locals.userId))
    .orderBy(asc(scoresTable.playedAt));
  res.json(rows.map(publicScore));
});

router.post("/scores", requireAuth, async (req, res) => {
  const body = CreateScoreBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Some values are missing or out of range." });
    return;
  }
  const [row] = await db
    .insert(scoresTable)
    .values({ ...body.data, userId: res.locals.userId, id: crypto.randomUUID() })
    .returning();
  res.status(201).json(publicScore(row!));
});

router.post("/scores/import", requireAuth, async (req, res) => {
  const body = ImportScoresBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "That file has values that could not be read." });
    return;
  }
  const rows = body.data.scores.map((s) => ({ ...s, userId: res.locals.userId as string }));
  const added = rows.length
    ? await db.insert(scoresTable).values(rows).onConflictDoNothing().returning({ id: scoresTable.id })
    : [];
  res.json({ added: added.length });
});

router.delete("/scores/:id", requireAuth, async (req, res) => {
  const { id } = DeleteScoreParams.parse(req.params);
  await db.delete(scoresTable).where(and(eq(scoresTable.userId, res.locals.userId), eq(scoresTable.id, id)));
  res.status(204).end();
});

export default router;
