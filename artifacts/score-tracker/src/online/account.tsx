import { useState, type ChangeEvent } from 'react';
import { importScores, listScores, type Score } from '@workspace/api-client-react';
import { toast } from '@/hooks/use-toast';
import { downloadScores } from '@/lib/export';
import { message } from '@/lib/format';
import { useJournal } from '@/lib/journal';
import { UsernameForm } from './username-form';

function readScores(text: string): Score[] {
  const data = JSON.parse(text) as { app?: string; entries?: Score[] };
  if (data.app !== 'rhythm-score-tracker' || !Array.isArray(data.entries))
    throw new Error('Choose a file made with "Export scores".');
  return data.entries.map((e) => ({ ...e, misses: e.misses ?? null, notesHit: e.notesHit ?? null }));
}

export default function AccountPage({ onRename }: { onRename: (name: string) => void }) {
  const { user, entries, replace } = useJournal();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    setStatus('Uploading');
    try {
      const scores = readScores(await file.text());
      let added = 0;
      for (let i = 0; i < scores.length; i += 500)
        added += (await importScores({ scores: scores.slice(i, i + 500) })).added;
      replace(await listScores());
      setStatus(`Added ${added} of ${scores.length} scores. Ones already in your account were skipped.`);
    } catch (err) {
      setStatus(err instanceof SyntaxError ? 'That file could not be read.' : message(err));
    }
    input.value = '';
    setBusy(false);
  };

  return (
    <div className="max-w-md space-y-10">
      <h1 className="font-display text-3xl lg:text-4xl">Account</h1>
      <section>
        <h2 className="mb-4 border-b-2 border-foreground pb-2 text-lg font-semibold">Your username</h2>
        <UsernameForm
          current={user}
          label="Change username"
          onSaved={(name) => {
            onRename(name);
            toast({ title: 'Username changed' });
          }}
        />
      </section>
      <section>
        <h2 className="mb-4 border-b-2 border-foreground pb-2 text-lg font-semibold">Upload your scores</h2>
        <p className="mb-3 text-sm">In the downloaded app, choose "Export scores", then pick that file here.</p>
        <input type="file" accept=".json,application/json" onChange={upload} disabled={busy} aria-label="Scores file" data-testid="input-import" />
        <p role="status" className="mt-3 text-sm font-medium">{status}</p>
      </section>
      <section>
        <h2 className="mb-4 border-b-2 border-foreground pb-2 text-lg font-semibold">Keep a copy</h2>
        <button type="button" className="pad pad-plain" onClick={() => downloadScores(entries)}>Export scores</button>
      </section>
    </div>
  );
}
