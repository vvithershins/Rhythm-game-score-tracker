import { useState, type FormEvent, type ReactNode } from 'react';
import { HardDrive } from 'lucide-react';
import { message } from '@/lib/format';
import { createAccount, listAccounts, logIn } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function AuthPage({ onEnter, online }: { onEnter: (user: string) => void; online?: ReactNode }) {
  const [accounts] = useState(listAccounts);
  const [creating, setCreating] = useState(accounts.length === 0);
  const [username, setUsername] = useState(accounts.length === 1 ? accounts[0] : '');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (creating && password !== repeat) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      onEnter(await (creating ? createAccount(username, password) : logIn(username, password)));
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  };

  const swap = (next: boolean) => {
    setCreating(next);
    setUsername(!next && accounts.length === 1 ? accounts[0] : '');
    setPassword('');
    setRepeat('');
    setError('');
  };

  return (
    <div className="min-h-[100dvh] md:grid md:grid-cols-[1.1fr_1fr]">
      <div className="on-ink relative h-60 overflow-hidden bg-sidebar md:h-auto">
        <img
          src={`${import.meta.env.BASE_URL}images/stage.jpg`}
          alt=""
          className="absolute inset-0 size-full object-cover object-center"
        />
        <h1 className="absolute bottom-0 left-0 bg-secondary px-5 pb-4 pt-5 font-display text-3xl leading-[1.02] text-secondary-foreground sm:text-4xl md:px-8 md:pb-7 md:pt-8 lg:text-6xl">
          Rhythm<br />Score<br />Tracker
        </h1>
      </div>

      <main className="flex items-center justify-center px-5 py-9 sm:px-10">
        <div className="w-full max-w-md">
          {online}
          <h2 className="font-display text-3xl">{creating ? 'Set up your journal' : 'Welcome back'}</h2>
          <p className="mt-2 text-muted-foreground">
            {creating
              ? 'Log every run, then watch your percent climb.'
              : 'Pick up where your last run ended.'}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-5">
            {!creating && accounts.length > 1 && (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold">Players on this computer</legend>
                <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto">
                  {accounts.map((name) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={username === name}
                      onClick={() => setUsername(name)}
                      data-testid={`button-account-${name}`}
                      className={cn(
                        'min-h-10 max-w-full cursor-pointer truncate rounded-lg border-2 border-foreground px-3.5 text-sm font-medium',
                        username === name ? 'bg-foreground text-background' : 'bg-card hover:bg-accent',
                      )}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm font-semibold">Username</label>
              <input
                id="username"
                className="field"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                data-testid="input-username"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">Password</label>
              <input
                id="password"
                type="password"
                className="field"
                required
                autoComplete={creating ? 'new-password' : 'current-password'}
                aria-describedby={creating ? 'password-help' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                data-testid="input-password"
              />
              {creating && <p id="password-help" className="mt-1.5 text-sm text-muted-foreground">At least 4 characters.</p>}
            </div>
            {creating && (
              <div>
                <label htmlFor="repeat" className="mb-1.5 block text-sm font-semibold">Password again</label>
                <input
                  id="repeat"
                  type="password"
                  className="field"
                  required
                  autoComplete="new-password"
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                  data-testid="input-password-repeat"
                />
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-lg bg-destructive px-4 py-3 text-sm font-medium text-destructive-foreground" data-testid="status-auth-error">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="pad pad-hot w-full text-base" data-testid="button-submit-auth">
              {busy ? 'One moment' : creating ? 'Create account' : 'Log in'}
            </button>
          </form>

          {(accounts.length > 0 || !creating) && (
            <button
              type="button"
              onClick={() => swap(!creating)}
              className="mt-6 min-h-10 cursor-pointer text-sm font-semibold text-primary underline underline-offset-4"
              data-testid="button-switch-auth"
            >
              {creating ? 'Log in to an existing account' : 'Create a new account'}
            </button>
          )}

          <p className="mt-6 flex gap-3 border-t-2 pt-5 text-sm leading-relaxed text-muted-foreground">
            <HardDrive className="mt-0.5 size-5 shrink-0" aria-hidden />
            <span>
              A local account and its scores live only on this computer. There is no reset, so a forgotten password
              cannot be recovered. You stay logged in until you log out.
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}
