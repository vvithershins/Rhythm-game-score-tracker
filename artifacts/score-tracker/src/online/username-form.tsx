import { useState, type FormEvent } from 'react';
import { ApiError, saveProfile } from '@workspace/api-client-react';
import { message } from '@/lib/format';

export function UsernameForm({ current = '', label, onSaved }: { current?: string; label: string; onSaved: (name: string) => void }) {
  const [value, setValue] = useState(current);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[A-Za-z0-9_]{3,20}$/.test(value)) {
      setError('Use 3 to 20 letters, numbers or underscores.');
      return;
    }
    setBusy(true);
    try {
      await saveProfile({ username: value });
      onSaved(value);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 ? 'That username is taken.' : message(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="username" className="mb-1.5 block text-sm font-semibold">Username</label>
        <input id="username" className="field" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} data-testid="input-username" />
        <p className="mt-1.5 text-sm text-muted-foreground">3 to 20 letters, numbers or underscores.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-destructive px-4 py-3 text-sm font-medium text-destructive-foreground">{error}</p>}
      <button type="submit" disabled={busy} className="pad pad-hot" data-testid="button-save-username">{label}</button>
    </form>
  );
}
