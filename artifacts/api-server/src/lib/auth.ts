import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Request, RequestHandler } from "express";
import { getAuth } from "@clerk/express";
import { and, eq, gt } from "drizzle-orm";
import { db, deviceTokensTable } from "@workspace/db";

export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const secret = () => randomBytes(32).toString("base64url");
// No look-alike characters, so the code is easy to compare by eye.
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const shortCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");

export const bearer = (req: Request) => /^Bearer (\S+)$/.exec(req.headers.authorization ?? "")?.[1];

/** The player signed in through the browser (Clerk session). */
export function browserUser(req: Request) {
  const auth = getAuth(req);
  return (auth?.sessionClaims?.userId as string | undefined) || auth?.userId || undefined;
}

/** Accepts a browser session or a desktop app token. */
export const requireAuth: RequestHandler = async (req, res, next) => {
  let userId = browserUser(req);
  const token = bearer(req);
  if (!userId && token) {
    const [row] = await db
      .select()
      .from(deviceTokensTable)
      .where(and(eq(deviceTokensTable.tokenHash, hash(token)), gt(deviceTokensTable.expiresAt, new Date())));
    userId = row?.userId;
  }
  if (!userId) {
    res.status(401).json({ error: "Please sign in." });
    return;
  }
  res.locals.userId = userId;
  next();
};
