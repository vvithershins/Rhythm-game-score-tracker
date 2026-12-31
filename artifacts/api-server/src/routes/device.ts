import { Router, type IRouter } from "express";
import { and, eq, gt, isNotNull, isNull, lt } from "drizzle-orm";
import { db, deviceLoginsTable, deviceTokensTable } from "@workspace/db";
import { ApproveDeviceLoginBody, PollDeviceLoginBody } from "@workspace/api-zod";
import { bearer, browserUser, hash, secret, shortCode } from "../lib/auth";

const router: IRouter = Router();
const minutes = (n: number) => new Date(Date.now() + n * 60_000);

router.post("/device/start", async (_req, res) => {
  await db.delete(deviceLoginsTable).where(lt(deviceLoginsTable.expiresAt, new Date()));
  const deviceCode = secret();
  const userCode = shortCode();
  await db.insert(deviceLoginsTable).values({ deviceHash: hash(deviceCode), userCode, expiresAt: minutes(10) });
  res.json({ deviceCode, userCode });
});

// Only a signed-in browser may approve: a desktop token cannot create more tokens.
router.post("/device/approve", async (req, res) => {
  const userId = browserUser(req);
  if (!userId) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  const body = ApproveDeviceLoginBody.safeParse(req.body);
  const rows = body.success
    ? await db
        .update(deviceLoginsTable)
        .set({ userId })
        .where(
          and(
            eq(deviceLoginsTable.userCode, body.data.userCode),
            isNull(deviceLoginsTable.userId),
            gt(deviceLoginsTable.expiresAt, new Date()),
          ),
        )
        .returning()
    : [];
  if (!rows.length) {
    res.status(404).json({ error: "That code has expired. Start again from the app." });
    return;
  }
  res.status(204).end();
});

router.post("/device/poll", async (req, res) => {
  const body = PollDeviceLoginBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Missing code." });
    return;
  }
  const where = and(
    eq(deviceLoginsTable.deviceHash, hash(body.data.deviceCode)),
    gt(deviceLoginsTable.expiresAt, new Date()),
  );
  // Deleting the approved request means it yields a token only once.
  const [approved] = await db.delete(deviceLoginsTable).where(and(where, isNotNull(deviceLoginsTable.userId))).returning();
  if (!approved) {
    const [waiting] = await db.select().from(deviceLoginsTable).where(where);
    if (!waiting) {
      res.status(404).json({ error: "The sign-in request expired. Try again." });
      return;
    }
    res.json({ token: null });
    return;
  }
  const token = secret();
  await db
    .insert(deviceTokensTable)
    .values({ tokenHash: hash(token), userId: approved.userId!, expiresAt: minutes(60 * 24 * 90) });
  res.json({ token });
});

router.post("/device/logout", async (req, res) => {
  const token = bearer(req);
  if (token) await db.delete(deviceTokensTable).where(eq(deviceTokensTable.tokenHash, hash(token)));
  res.status(204).end();
});

export default router;
