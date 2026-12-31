import { pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// A desktop app waiting for its player to approve it in the browser.
export const deviceLoginsTable = pgTable(
  "device_logins",
  {
    deviceHash: text("device_hash").primaryKey(),
    userCode: text("user_code").notNull(),
    userId: text("user_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex("device_logins_user_code").on(t.userCode)],
);

// Signed-in desktop apps. Only a hash of each token is kept.
export const deviceTokensTable = pgTable("device_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
