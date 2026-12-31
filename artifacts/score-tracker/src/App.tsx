import { useCallback, useState } from 'react';
import { Router as WouterRouter, useLocation } from 'wouter';
import { Download } from 'lucide-react';
import { Pages } from '@/components/pages';
import { Shell } from '@/components/shell';
import { Toaster } from '@/components/ui/toaster';
import { toast } from '@/hooks/use-toast';
import { downloadScores } from '@/lib/export';
import { message } from '@/lib/format';
import { JournalProvider } from '@/lib/journal';
import { addEntry, currentUser, deleteEntry, loadEntries, logOut } from '@/lib/store';
import AuthPage from '@/pages/auth';
import { hasOnlineSession, OnlineDesktop, OnlineSignIn } from '@/online/desktop';

// The downloadable app: local accounts, or the player's online account.
function Session() {
  const [user, setUser] = useState(currentUser);
  const [, navigate] = useLocation();
  const [online, setOnline] = useState(hasOnlineSession);
  const signedIn = useCallback(() => setOnline(true), []);

  if (online) return <OnlineDesktop onSignedOut={() => setOnline(false)} />;
  if (!user) return <AuthPage onEnter={setUser} online={<OnlineSignIn onSignedIn={signedIn} />} />;

  const leave = () => {
    try {
      logOut();
      navigate('/', { replace: true });
      setUser(null);
    } catch (e) {
      toast({ variant: 'destructive', title: 'Could not log out', description: message(e) });
    }
  };

  return (
    <JournalProvider
      key={user}
      user={user}
      initial={loadEntries(user)}
      backend={{
        add: async (input) => addEntry(user, input),
        remove: async (id) => deleteEntry(user, id),
      }}
      menu={
        <button
          type="button"
          onClick={() => downloadScores(loadEntries(user))}
          className="flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-2 text-sm font-medium hover:bg-sidebar-accent"
          data-testid="button-export"
        >
          <Download className="size-4" aria-hidden /> Export scores
        </button>
      }
      onLogOut={leave}
    >
      <Shell>
        <Pages />
      </Shell>
    </JournalProvider>
  );
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Session />
      <Toaster />
    </WouterRouter>
  );
}

export default App;
