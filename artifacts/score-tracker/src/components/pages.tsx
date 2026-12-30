import { useEffect, type ReactNode } from 'react';
import { Route, Switch, useLocation, useSearch } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import HomePage from '@/pages/home';
import LogPage from '@/pages/log';
import NotFound from '@/pages/not-found';
import SongPage from '@/pages/song';
import SongsPage from '@/pages/songs';

export function Pages({ children }: { children?: ReactNode }) {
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
        {children}
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}
