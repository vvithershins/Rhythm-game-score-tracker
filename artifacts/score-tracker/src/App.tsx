import { useEffect, useState } from 'react';
import { Route, Router as WouterRouter, Switch, useLocation, useSearch } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Shell } from '@/components/shell';
import { Toaster } from '@/components/ui/toaster';
import { toast } from '@/hooks/use-toast';
import { message } from '@/lib/format';
import { JournalProvider } from '@/lib/journal';
import { currentUser, logOut } from '@/lib/store';
import AuthPage from '@/pages/auth';
import HomePage from '@/pages/home';
import LogPage from '@/pages/log';
import NotFound from '@/pages/not-found';
import SongPage from '@/pages/song';
import SongsPage from '@/pages/songs';

function Pages() {
  const [location] = useLocation();
  const search = useSearch();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  return (
    <ErrorBoundary resetKey={location}>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/log">
          <LogPage key={search} />
        </Route>
        <Route path="/songs" component={SongsPage} />
        <Route path="/songs/:key" component={SongPage} />
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}

function Session() {
  const [user, setUser] = useState(currentUser);
  const [, navigate] = useLocation();

  if (!user) return <AuthPage onEnter={setUser} />;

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
    <JournalProvider key={user} user={user} onLogOut={leave}>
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
