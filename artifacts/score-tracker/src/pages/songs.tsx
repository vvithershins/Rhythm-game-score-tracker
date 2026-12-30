import { useMemo, useState } from 'react';
import { Link } from 'wouter';
import { Search } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartLine, FullCombo, FunMeter, NoteTrail } from '@/components/notes';
import { day, num, pct, songHref } from '@/lib/format';
import { useJournal } from '@/lib/journal';
import { options } from '@/lib/store';

const ALL = '\u0000all';

function Filter({ label, value, values, onChange }: { label: string; value: string; values: string[]; onChange: (v: string) => void }) {
  const id = label.toLowerCase();
  return (
    <div className="min-w-0 flex-1 basis-40">
      <label htmlFor={`filter-${id}`} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
        <SelectTrigger id={`filter-${id}`} className="h-12 rounded-lg border-2 border-input bg-card px-3.5 text-base shadow-none hover:border-foreground aria-[invalid=true]:border-destructive" data-testid={`select-filter-${id}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Any</SelectItem>
          {values.map((v) => (
            <SelectItem key={v} value={v}>{v}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function SongsPage() {
  const { entries, charts } = useJournal();
  const [query, setQuery] = useState('');
  const [game, setGame] = useState('');
  const [instrument, setInstrument] = useState('');
  const [difficulty, setDifficulty] = useState('');

  const instruments = options(entries, 'instrument', { game });
  const difficulties = options(entries, 'difficulty', { game, instrument });

  const chooseInstrument = (next: string, inGame = game) => {
    setInstrument(next);
    if (!options(entries, 'difficulty', { game: inGame, instrument: next }).includes(difficulty)) setDifficulty('');
  };
  const chooseGame = (next: string) => {
    setGame(next);
    chooseInstrument(options(entries, 'instrument', { game: next }).includes(instrument) ? instrument : '', next);
  };
  const clear = () => {
    setQuery('');
    setGame('');
    setInstrument('');
    setDifficulty('');
  };

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const same = (a: string, b: string) => !b || a.toLowerCase() === b.toLowerCase();
    return charts.filter((c) => {
      const haystack = [c.song, c.artist, c.game, c.instrument, c.difficulty, ...c.history.map((e) => e.notes)]
        .join(' ')
        .toLowerCase();
      return (
        same(c.game, game) &&
        same(c.instrument, instrument) &&
        same(c.difficulty, difficulty) &&
        words.every((w) => haystack.includes(w))
      );
    });
  }, [charts, query, game, instrument, difficulty]);

  const filtered = Boolean(query || game || instrument || difficulty);
  const scoreCount = shown.reduce((n, c) => n + c.plays, 0);

  if (charts.length === 0) {
    return (
      <div className="max-w-xl">
        <h1 className="font-display text-4xl">Songs</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Every song you log is kept here, with its own history and progress line for each instrument and difficulty.
        </p>
        <Link href="/log" className="pad pad-hot mt-7" data-testid="link-first-score">Log your first score</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-display text-3xl lg:text-4xl">Songs</h1>
      <div className="mt-6 flex flex-wrap items-end gap-4">
        <div className="relative w-full xl:flex-[2] xl:basis-72">
          <label htmlFor="search" className="mb-1.5 block text-sm font-semibold">Search</label>
          <Search className="pointer-events-none absolute bottom-3.5 left-3.5 size-5 text-muted-foreground" aria-hidden />
          <input
            id="search"
            type="search"
            className="field !pl-11"
            placeholder="Song, artist, game or notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            data-testid="input-search"
          />
        </div>
        <Filter label="Game" value={game} values={options(entries, 'game')} onChange={chooseGame} />
        <Filter label="Instrument" value={instrument} values={instruments} onChange={chooseInstrument} />
        <Filter label="Difficulty" value={difficulty} values={difficulties} onChange={setDifficulty} />
      </div>

      <div className="mt-7 flex min-h-10 flex-wrap items-center justify-between gap-3 border-b-2 border-foreground pb-2">
        <p role="status" className="text-sm font-medium" data-testid="text-result-count">
          {num(scoreCount)} {scoreCount === 1 ? 'score' : 'scores'} on {num(shown.length)} {shown.length === 1 ? 'chart' : 'charts'}
        </p>
        {filtered && (
          <button type="button" onClick={clear} className="cursor-pointer text-sm font-semibold text-primary underline underline-offset-4" data-testid="button-clear-filters">
            Clear search and filters
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="py-12">
          <h2 className="text-xl font-semibold">No scores match</h2>
          <p className="mt-2 text-muted-foreground">Try fewer words, or set a filter back to Any.</p>
        </div>
      ) : (
        <ul>
          {shown.map((c, i) => (
            <li key={c.key} className="border-b">
              <Link
                href={songHref(c.key)}
                data-testid={`row-song-${i}`}
                className="row-link grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-4 lg:grid-cols-[minmax(0,1fr)_120px_190px_120px]"
              >
                <span className="min-w-0">
                  <span className="block break-words text-lg font-semibold leading-snug">{c.song}</span>
                  <span className="block break-words text-sm text-muted-foreground">{c.artist}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <ChartLine chart={c} />
                    {c.fullCombo && <FullCombo />}
                  </span>
                </span>
                <NoteTrail history={c.history} className="hidden lg:block" />
                <span className="text-right">
                  <span className="num block text-xl font-bold">{pct(c.bestPercent)}</span>
                  <span className="num block text-sm">{num(c.bestScore)}</span>
                </span>
                <span className="col-span-2 flex items-center justify-between gap-3 text-sm text-muted-foreground lg:col-span-1 lg:flex-col lg:items-end lg:gap-1.5">
                  <FunMeter value={c.fun} />
                  <span>{c.plays} {c.plays === 1 ? 'play' : 'plays'}</span>
                  <span>{day(c.latest.playedAt)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
