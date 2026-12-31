import { ClerkProvider, Show, SignIn, SignUp, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { Link, Redirect, Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { Toaster } from '@/components/ui/toaster';
import { Centered, OnlineJournal } from './journal';
import LinkPage from './link';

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

/** Sends a signed-out player to sign in, then back to the desktop approval page. */
function SignInToLink() {
  return <Redirect to={`/sign-in?redirect_url=${encodeURIComponent(window.location.href)}`} />;
}

function SignedIn() {
  const { user } = useUser();
  const { signOut } = useClerk();
  // Keyed so one player's scores never carry over to the next.
  return (
    <OnlineJournal key={user?.id} logOut={() => void signOut({ redirectUrl: basePath || '/' })}>
      <Route path="/link">
        <LinkPage />
      </Route>
    </OnlineJournal>
  );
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
              <Route path="/link" component={SignInToLink} />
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
