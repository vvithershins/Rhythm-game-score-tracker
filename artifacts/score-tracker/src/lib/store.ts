// Offline data layer: local accounts and score history kept in this computer's storage.

export interface Entry {
  id: string;
  game: string;
  instrument: string;
  difficulty: string;
  song: string;
  artist: string;
  percent: number; // 0-100 notes hit
  score: number;
  streak: number;
  misses: number | null;
  notesHit: number | null; // total notes hit; null when not entered
  fullCombo: boolean;
  fun: number; // 1-5
  notes: string;
  playedAt: string; // ISO, set automatically
}
export type NewEntry = Omit<Entry, 'id' | 'playedAt'>;

export interface Chart {
  key: string;
  game: string;
  instrument: string;
  difficulty: string;
  song: string;
  artist: string;
  history: Entry[]; // oldest first
  plays: number;
  bestPercent: number;
  bestScore: number;
  bestStreak: number;
  bestNotesHit: number | null;
  latest: Entry;
  fun: number; // most recent fun rating
  fullCombo: boolean;
}

export interface Recommendation {
  chart: Chart;
  reason: string;
}

interface Account {
  username: string;
  salt: string;
  hash: string;
}

const ACCOUNTS = 'rst.accounts';
const SESSION = 'rst.session';
const entriesKey = (user: string) => `rst.entries.${user.toLowerCase()}`;

function read<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  // A corrupt value throws rather than being silently replaced by an empty one.
  return raw ? (JSON.parse(raw) as T) : fallback;
}
const write = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

async function hashPassword(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 },
    key,
    256,
  );
  return hex(new Uint8Array(bits));
}

export function listAccounts(): string[] {
  return read<Account[]>(ACCOUNTS, []).map((a) => a.username);
}

/** Throws an Error with a user-facing message. */
export async function createAccount(username: string, password: string): Promise<string> {
  const name = username.trim();
  if (!name) throw new Error('Enter a username.');
  if (password.length < 4) throw new Error('Password must be at least 4 characters.');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await hashPassword(password, salt);
  const accounts = read<Account[]>(ACCOUNTS, []);
  if (accounts.some((a) => a.username.toLowerCase() === name.toLowerCase()))
    throw new Error('That username already exists on this computer.');
  write(ACCOUNTS, [...accounts, { username: name, salt, hash }]);
  write(SESSION, name);
  return name;
}

/** Throws an Error with a user-facing message. */
export async function logIn(username: string, password: string): Promise<string> {
  const account = read<Account[]>(ACCOUNTS, []).find(
    (a) => a.username.toLowerCase() === username.trim().toLowerCase(),
  );
  if (!account || (await hashPassword(password, account.salt)) !== account.hash)
    throw new Error('Wrong username or password.');
  write(SESSION, account.username);
  return account.username;
}

export const currentUser = (): string | null => read<string | null>(SESSION, null);
export const logOut = () => localStorage.removeItem(SESSION);

// Scores saved before total notes hit existed have no value for it.
export const loadEntries = (user: string): Entry[] =>
  read<Entry[]>(entriesKey(user), []).map((e) => ({ ...e, notesHit: e.notesHit ?? null }));

const norm = (s: string) => s.trim().toLowerCase();

/** Reuse the first spelling seen so "guitar" and "Guitar" don't become two options. */
function canonical(value: string, existing: string[]) {
  const v = value.trim().replace(/\s+/g, ' ');
  return existing.find((e) => norm(e) === norm(v)) ?? v;
}

/** Tidies a new score and reuses earlier spellings of its names. */
export function tidy(all: Entry[], input: NewEntry): NewEntry {
  return {
    ...input,
    game: canonical(input.game, all.map((e) => e.game)),
    instrument: canonical(input.instrument, all.map((e) => e.instrument)),
    difficulty: canonical(input.difficulty, all.map((e) => e.difficulty)),
    artist: canonical(input.artist, all.map((e) => e.artist)),
    song: canonical(input.song, all.map((e) => e.song)),
    notes: input.notes.trim(),
  };
}

export function addEntry(user: string, input: NewEntry): Entry {
  const all = loadEntries(user);
  const entry: Entry = { ...tidy(all, input), id: crypto.randomUUID(), playedAt: new Date().toISOString() };
  write(entriesKey(user), [...all, entry]);
  return entry;
}

export function deleteEntry(user: string, id: string) {
  write(entriesKey(user), loadEntries(user).filter((e) => e.id !== id));
}

/** Previously used values, most recently used first. */
export function options(
  entries: Entry[],
  field: 'game' | 'instrument' | 'difficulty' | 'song' | 'artist',
  filter: Partial<Pick<Entry, 'game' | 'instrument'>> = {},
): string[] {
  const matches = entries.filter(
    (e) =>
      (!filter.game || norm(e.game) === norm(filter.game)) &&
      (!filter.instrument || norm(e.instrument) === norm(filter.instrument)),
  );
  return [...new Set([...matches].reverse().map((e) => e[field]))];
}

export const chartKey = (e: Pick<Entry, 'game' | 'instrument' | 'difficulty' | 'song' | 'artist'>) =>
  JSON.stringify([e.game, e.instrument, e.difficulty, e.song, e.artist].map(norm));

/** One chart = a song on a specific game, instrument and difficulty. Most recently played first. */
export function toCharts(entries: Entry[]): Chart[] {
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    const k = chartKey(e);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return [...groups.entries()]
    .map(([key, list]) => {
      const history = [...list].sort((a, b) => a.playedAt.localeCompare(b.playedAt));
      const latest = history[history.length - 1];
      return {
        key,
        game: latest.game,
        instrument: latest.instrument,
        difficulty: latest.difficulty,
        song: latest.song,
        artist: latest.artist,
        history,
        plays: history.length,
        bestPercent: Math.max(...history.map((e) => e.percent)),
        bestScore: Math.max(...history.map((e) => e.score)),
        bestStreak: Math.max(...history.map((e) => e.streak)),
        latest,
        bestNotesHit: history.reduce<number | null>(
          (best, e) => (e.notesHit === null ? best : Math.max(best ?? 0, e.notesHit)),
          null,
        ),
        fun: latest.fun,
        fullCombo: history.some((e) => e.fullCombo),
      };
    })
    .sort((a, b) => b.latest.playedAt.localeCompare(a.latest.playedAt));
}

const daysSince = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
const recentAverage = (c: Chart) => {
  const last = c.history.slice(-3);
  return last.reduce((s, e) => s + e.percent, 0) / last.length;
};

/** Songs being struggled with (recent average under 90%), weighted toward fun ones. */
export function practiceRecommendations(charts: Chart[], limit = 5): Recommendation[] {
  return charts
    .filter((c) => !c.fullCombo && recentAverage(c) < 90)
    .sort((a, b) => (100 - recentAverage(b)) * (1 + b.fun / 5) - (100 - recentAverage(a)) * (1 + a.fun / 5))
    .slice(0, limit)
    .map((chart) => ({
      chart,
      reason: `Averaging ${recentAverage(chart).toFixed(1)}% recently, fun ${chart.fun}/5`,
    }));
}

/** Favourites to replay: played a lot and/or rated fun; longer since last play ranks higher. */
export function replayRecommendations(charts: Chart[], limit = 5): Recommendation[] {
  const weight = (c: Chart) => c.fun * 2 + Math.min(c.plays, 10) + Math.min(daysSince(c.latest.playedAt), 30) / 10;
  return charts
    .filter((c) => c.fun >= 4 || (c.plays >= 3 && c.fun >= 3))
    .sort((a, b) => weight(b) - weight(a))
    .slice(0, limit)
    .map((chart) => {
      const days = daysSince(chart.latest.playedAt);
      const last = days === 0 ? 'played today' : `last played ${days} day${days === 1 ? '' : 's'} ago`;
      return { chart, reason: `Fun ${chart.fun}/5, ${chart.plays} play${chart.plays === 1 ? '' : 's'}, ${last}` };
    });
}
