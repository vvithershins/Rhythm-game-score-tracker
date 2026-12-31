import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link, Route, useLocation } from 'wouter';
import { Settings } from 'lucide-react';
import { createScore, deleteScore, getProfile, listScores } from '@workspace/api-client-react';
import { Pages } from '@/components/pages';
import { Shell } from '@/components/shell';
import { message } from '@/lib/format';
import { JournalProvider, type Backend } from '@/lib/journal';
import { tidy, type Entry } from '@/lib/store';
import AccountPage from './account';
import { UsernameForm } from './username-form';

const backend: Backend = {
  add: (input, all) => createScore(tidy(all, input)),
  remove: (id) => deleteScore(id),
};

export const Centered = ({ children }: { children: ReactNode }) => (
  <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-5 py-9">{children}</main>
);

export function OnlineJournal({ logOut, children }: { logOut: () => void; children?: ReactNode }) {
  const [location] = useLocation();
  const [data, setData] = useState<{ username: string | null; entries: Entry[] }>();
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [profile, entries] = await Promise.all([getProfile(), listScores()]);
      setData({ username: profile.username, entries });
    } catch (e) {
      setError(message(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return (
      <Centered>
        {error ? (
          <>
            <p role="alert">Your scores could not be loaded. {error}</p>
            <button type="button" className="pad pad-hot" onClick={() => void load()}>Try again</button>
            <button type="button" className="pad pad-plain" onClick={logOut}>Log out</button>
          </>
        ) : (
          <p role="status">Loading your scores</p>
        )}
      </Centered>
    );
  }

  const rename = (username: string) => setData((d) => d && { ...d, username });

  if (!data.username) {
    return (
      <Centered>
        <div className="w-full max-w-sm">
          <h1 className="mb-6 font-display text-3xl">Choose your username</h1>
          <UsernameForm label="Continue" onSaved={rename} />
        </div>
      </Centered>
    );
  }

  return (
    <JournalProvider
      user={data.username}
      initial={data.entries}
      backend={backend}
      onLogOut={logOut}
      menu={
        <Link
          href="/account"
          aria-current={location === '/account' ? 'page' : undefined}
          className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-sidebar-accent"
          data-testid="link-account"
        >
          <Settings className="size-4" aria-hidden /> Account
        </Link>
      }
    >
      <Shell>
        <Pages>
          <Route path="/account">
            <AccountPage onRename={rename} />
          </Route>
          {children}
        </Pages>
      </Shell>
    </JournalProvider>
  );
}

