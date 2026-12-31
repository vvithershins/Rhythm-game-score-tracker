import { useState } from 'react';
import { ApiError, approveDeviceLogin } from '@workspace/api-client-react';
import { message } from '@/lib/format';
import { useJournal } from '@/lib/journal';

/** Where the desktop app sends the browser. Approval always takes a click. */
export default function LinkPage() {
  const { user } = useJournal();
  const [code] = useState(() => new URLSearchParams(window.location.search).get('code') ?? '');
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState('');

  const approve = async () => {
    setState('busy');
    setError('');
    try {
      await approveDeviceLogin({ userCode: code });
      setState('done');
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? 'That code has expired. Start again from the app.' : message(e));
      setState('ask');
    }
  };

  if (code.length !== 8) return <p>Open this page from the desktop app to sign it in.</p>;

  return (
    <div className="max-w-md">
      <h1 className="font-display text-3xl">{state === 'done' ? 'Desktop app signed in' : 'Sign in the desktop app?'}</h1>
      {state === 'done' ? (
        <p className="mt-3" role="status">You can close this tab and go back to the app.</p>
      ) : (
        <>
          <p className="mt-3">It will be able to read and change the scores for {user}.</p>
          <p className="num mt-5 text-3xl font-bold" data-testid="text-link-code">{code}</p>
          <p className="mt-5 text-sm font-semibold">
            Only continue if you just chose to sign in on your own computer and it shows this same code.
          </p>
          {error && <p role="alert" className="mt-4 rounded-lg bg-destructive px-4 py-3 text-sm font-medium text-destructive-foreground">{error}</p>}
          <button type="button" className="pad pad-hot mt-5" onClick={approve} disabled={state === 'busy'} data-testid="button-approve-link">
            Yes, sign in the app
          </button>
        </>
      )}
    </div>
  );
}
