import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ClerkProvider, Show, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { Link, Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { Settings } from 'lucide-react';
import { createScore, deleteScore, getProfile, listScores } from '@workspace/api-client-react';
import { Pages } from '@/components/pages';
import { Shell } from '@/components/shell';
import { Toaster } from '@/components/ui/toaster';
import { message } from '@/lib/format';
import { JournalProvider, type Backend } from '@/lib/journal';
import { tidy, type Entry } from '@/lib/store';
import AccountPage from './account';
import { UsernameForm } from './username-form';

const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const stripBase = (path: string) => (basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path);

const appearance = {
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/favicon.svg`,
  },
  variables: {
    colorPrimary: 'hsl(var(--primary))',
    colorForeground: 'hsl(var(--foreground))',
    colorMutedForeground: 'hsl(var(--muted-foreground))',
    colorDanger: 'hsl(var(--destructive))',
    colorBackground: 'hsl(var(--card))',
    colorInput: 'hsl(var(--card))',
    colorInputForeground: 'hsl(var(--foreground))',
    colorNeutral: 'hsl(var(--foreground))',
    fontFamily: 'var(--app-font-sans)',
    borderRadius: '0.5rem',
  },
};

const backend: Backend = {
  add: (input, all) => createScore(tidy(all, input)),
  remove: (id) => deleteScore(id),
};

const Centered = ({ children }: { children: ReactNode }) => (
  <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 px-5 py-9">{children}</main>
);

function Landing() {
  return (
    <div className="min-h-[100dvh] md:grid md:grid-cols-[1.1fr_1fr]">
      <div className="relative h-60 overflow-hidden bg-sidebar md:h-auto">
        <img src={`${import.meta.env.BASE_URL}images/stage.jpg`} alt="" className="absolute inset-0 size-full object-cover" />
      </div>
      <Centered>
        <div className="w-full max-w-md">
          <h1 className="font-display text-4xl lg:text-5xl">Rhythm Score Tracker</h1>
          <p className="mt-4 text-lg">Keep every run, not just your best, and watch your progress on each song.</p>
          <div className="mt-7 flex flex-wrap gap-4">
            <Link href="/sign-up" className="pad pad-hot" data-testid="link-sign-up">Create account</Link>
            <Link href="/sign-in" className="pad pad-plain" data-testid="link-sign-in">Sign in</Link>
          </div>
          <p className="mt-7 border-t-2 pt-5 text-sm text-muted-foreground">Sign in with email or Google. Your scores are private to your account.</p>
        </div>
      </Centered>
    </div>
  );
}

function OnlineJournal() {
  const { signOut } = useClerk();
  const [location] = useLocation();
  const [data, setData] = useState<{ username: string | null; entries: Entry[] }>();
  const [error, setError] = useState('');
  const logOut = () => void signOut({ redirectUrl: basePath || '/' });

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
        </Pages>
      </Shell>
    </JournalProvider>
  );
}

function SignedIn() {
  const { user } = useUser();
  // Keyed so one player's scores never carry over to the next.
  return <OnlineJournal key={user?.id} />;
}

function Routes() {
  const [, navigate] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={appearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: 'Welcome back', subtitle: 'Pick up where your last run ended.' } },
        signUp: { start: { title: 'Set up your journal', subtitle: 'Log every run, then watch your progress.' } },
      }}
      routerPush={(to) => navigate(stripBase(to))}
      routerReplace={(to) => navigate(stripBase(to), { replace: true })}
    >
      <Switch>
        <Route path="/sign-in/*?">
          <Centered>
            <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} fallbackRedirectUrl={basePath || '/'} />
          </Centered>
        </Route>
        <Route path="/sign-up/*?">
          <Centered>
            <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} fallbackRedirectUrl={basePath || '/'} />
          </Centered>
        </Route>
        <Route>
          <Show when="signed-in">
            <SignedIn />
          </Show>
          <Show when="signed-out">
            <Switch>
              <Route path="/" component={Landing} />
              <Route>
                <Redirect to="/" />
              </Route>
            </Switch>
          </Show>
        </Route>
      </Switch>
    </ClerkProvider>
  );
}

export default function OnlineApp() {
  return (
    <WouterRouter base={basePath}>
      <Routes />
      <Toaster />
    </WouterRouter>
  );
}
