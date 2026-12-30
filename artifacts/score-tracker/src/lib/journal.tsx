import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { toCharts, type Chart, type Entry, type NewEntry } from '@/lib/store';

/** Where scores are kept: this computer, or the player's online account. */
export interface Backend {
  add: (input: NewEntry, all: Entry[]) => Promise<Entry>;
  remove: (id: string) => Promise<void>;
}

interface Journal {
  user: string;
  entries: Entry[];
  charts: Chart[];
  add: (input: NewEntry) => Promise<Entry>;
  remove: (id: string) => Promise<void>;
  /** Swaps in a freshly loaded list, after an upload. */
  replace: (entries: Entry[]) => void;
  /** Extra sidebar control. */
  menu: ReactNode;
  /** Lane (0-4) used to color an instrument, in the order they were first logged. */
  lane: (instrument: string) => number;
  logOut: () => void;
  /** Bumped when the player asks for a fresh log form from the navigation. */
  logRequest: number;
  requestLog: () => void;
}

const Ctx = createContext<Journal | null>(null);

export function JournalProvider({
  user,
  initial,
  backend,
  menu,
  onLogOut,
  children,
}: {
  user: string;
  initial: Entry[];
  backend: Backend;
  menu: ReactNode;
  onLogOut: () => void;
  children: ReactNode;
}) {
  const [entries, setEntries] = useState(initial);
  const [logRequest, setLogRequest] = useState(0);
  const charts = useMemo(() => toCharts(entries), [entries]);
  const instruments = useMemo(
    () => [...new Set(entries.map((e) => e.instrument.toLowerCase()))],
    [entries],
  );

  const value: Journal = {
    user,
    entries,
    charts,
    add: async (input) => {
      const saved = await backend.add(input, entries);
      setEntries((list) => [...list, saved]);
      return saved;
    },
    remove: async (id) => {
      await backend.remove(id);
      setEntries((list) => list.filter((e) => e.id !== id));
    },
    replace: setEntries,
    menu,
    lane: (instrument) => Math.max(0, instruments.indexOf(instrument.toLowerCase())) % 5,
    logOut: onLogOut,
    logRequest,
    requestLog: () => setLogRequest((n) => n + 1),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useJournal() {
  const value = useContext(Ctx);
  if (!value) throw new Error('useJournal must be used inside JournalProvider');
  return value;
}
