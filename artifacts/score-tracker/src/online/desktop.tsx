import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { endDeviceLogin, pollDeviceLogin, setAuthTokenGetter, startDeviceLogin } from '@workspace/api-client-react';
import { message } from '@/lib/format';
import { OnlineJournal } from './journal';

const SERVER = import.meta.env.VITE_SERVER_URL as string;
const TOKEN = 'rst.onlineToken';
setAuthTokenGetter(() => localStorage.getItem(TOKEN));

export const hasOnlineSession = () => localStorage.getItem(TOKEN) !== null;

/** Sign-in happens in the real browser (Google refuses embedded windows); the app waits for approval. */
export function OnlineSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [login, setLogin] = useState<{ deviceCode: string; userCode: string }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const link = login && `${SERVER}/link?code=${login.userCode}`;

  const start = async () => {
    setError('');
    setBusy(true);
    try {
      const next = await startDeviceLogin();
      setLogin(next);
      window.open(`${SERVER}/link?code=${next.userCode}`, '_blank');
    } catch {
      setError('Could not reach the online service. Check your internet connection.');
    }
    setBusy(false);
  };

  useEffect(() => {
    if (!login) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      try {
        const { token } = await pollDeviceLogin({ deviceCode: login.deviceCode });
        if (stopped) return;
        if (token) {
          localStorage.setItem(TOKEN, token);
          onSignedIn();
          return;
        }
        setError('');
      } catch (e) {
        if (stopped) return;
        setError(message(e));
      }
      timer = setTimeout(check, 3000);
    };
    timer = setTimeout(check, 3000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [login, onSignedIn]);

  return (
    <div className="mb-7 border-b-2 pb-7">
      {login ? (
        <div role="status">
          <p className="font-semibold">Finish signing in using your web browser.</p>
          <p className="mt-2 text-sm">Check that the browser shows this code:</p>
          <p className="num mt-1 text-2xl font-bold" data-testid="text-device-code">{login.userCode}</p>
          <p className="mt-2 select-all break-all text-sm text-muted-foreground">{link}</p>
          <button type="button" className="pad pad-plain mt-4" onClick={() => setLogin(undefined)}>Cancel</button>
        </div>
      ) : (
        <>
          <button type="button" className="pad pad-gold w-full text-base" onClick={start} disabled={busy} data-testid="button-online-sign-in">
            Sign in with Google or email
          </button>
          <p className="mt-2 text-sm text-muted-foreground">Uses your online account, shared with the website. Needs internet.</p>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}

export function OnlineDesktop({ onSignedOut }: { onSignedOut: () => void }) {
  const [, navigate] = useLocation();
  const logOut = async () => {
    // Signing out works offline too; the server copy of the token then expires on its own.
    await endDeviceLogin().catch(() => {});
    localStorage.removeItem(TOKEN);
    navigate('/', { replace: true });
    onSignedOut();
  };
  return <OnlineJournal logOut={() => void logOut()} />;
}
