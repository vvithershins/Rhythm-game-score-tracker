import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  addEntry,
  deleteEntry,
  loadEntries,
  toCharts,
  type Chart,
  type Entry,
  type NewEntry,
} from '@/lib/store';

interface Journal {
  user: string;
  entries: Entry[];
  charts: Chart[];
  add: (input: NewEntry) => Entry;
  remove: (id: string) => void;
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
  onLogOut,
  children,
}: {
  user: string;
  onLogOut: () => void;
  children: ReactNode;
}) {
  const [entries, setEntries] = useState(() => loadEntries(user));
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
    add: (input) => {
      const saved = addEntry(user, input);
      setEntries(loadEntries(user));
      return saved;
    },
    remove: (id) => {
      deleteEntry(user, id);
      setEntries(loadEntries(user));
    },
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
