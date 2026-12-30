import { bigint, boolean, doublePrecision, integer, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const profilesTable = pgTable(
  "profiles",
  {
    userId: text("user_id").primaryKey(),
    username: text("username").notNull(),
    usernameLower: text("username_lower").notNull(),
  },
  (t) => [uniqueIndex("profiles_username_lower").on(t.usernameLower)],
);

const count = (name: string) => bigint(name, { mode: "number" });

export const scoresTable = pgTable(
  "scores",
  {
    userId: text("user_id").notNull(),
    id: text("id").notNull(),
    game: text("game").notNull(),
    instrument: text("instrument").notNull(),
    difficulty: text("difficulty").notNull(),
    song: text("song").notNull(),
    artist: text("artist").notNull(),
    percent: doublePrecision("percent").notNull(),
    score: count("score").notNull(),
    streak: count("streak").notNull(),
    misses: count("misses"),
    notesHit: count("notes_hit"),
    fullCombo: boolean("full_combo").notNull(),
    fun: integer("fun").notNull(),
    notes: text("notes").notNull(),
    playedAt: timestamp("played_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Ids are unique per player, so uploading the same file twice adds nothing.
  (t) => [primaryKey({ columns: [t.userId, t.id] })],
);
