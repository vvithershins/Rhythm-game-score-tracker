import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'wouter';
import { z } from 'zod';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { OptionField, SuggestField } from '@/components/fields';
import { Highway, laneColor } from '@/components/notes';
import { message, num, pct, songHref } from '@/lib/format';
import { useJournal } from '@/lib/journal';
import { chartKey, options, type Chart, type Entry } from '@/lib/store';

const parsePercent = (s: string) => s.trim().replace(/\s*%$/, '').replace(',', '.');
const parseWhole = (s: string) => s.replace(/[,\s]/g, '');
const isPercent = (s: string) => /^\d+(\.\d+)?$/.test(parsePercent(s)) && Number(parsePercent(s)) <= 100;
const isWhole = (s: string) => /^\d{1,15}$/.test(parseWhole(s));

const text = (what: string) => z.string().trim().min(1, `Enter the ${what}.`);
const schema = z.object({
  game: text('game'),
  instrument: text('instrument'),
  difficulty: text('difficulty'),
  song: text('song name'),
  artist: text('artist'),
  percent: z.string().refine(isPercent, 'Enter a percent from 0 to 100.'),
  score: z.string().refine(isWhole, 'Enter the score as a whole number.'),
  streak: z.string().refine(isWhole, 'Enter the streak as a whole number.'),
  misses: z.string().refine((s) => !s.trim() || isWhole(s), 'Enter a whole number or leave it blank.'),
  notesHit: z.string().refine((s) => !s.trim() || isWhole(s), 'Enter a whole number or leave it blank.'),
  fullCombo: z.boolean(),
  fun: z.number().min(1, 'Pick a fun rating.').max(5),
  notes: z.string(),
});
type Values = z.infer<typeof schema>;

const FUN = ['Not for me', 'It was okay', 'Good', 'Really fun', 'A favorite'];

interface Saved {
  entry: Entry;
  previous: Chart | undefined;
}

export default function LogPage() {
  const { charts, logRequest } = useJournal();
  const [prefill, setPrefill] = useState<Chart | undefined>(() => {
    const key = new URLSearchParams(window.location.search).get('chart');
    return charts.find((c) => c.key === key);
  });
  const [saved, setSaved] = useState<Saved | null>(null);
  const seenRequest = useRef(logRequest);

  useEffect(() => {
    if (seenRequest.current === logRequest) return;
    seenRequest.current = logRequest;
    // Choosing "Log a score" from the confirmation opens a blank form.
    if (saved) {
      setPrefill(undefined);
      setSaved(null);
    }
  }, [logRequest, saved]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [saved]);

  if (saved) {
    return (
      <Result
        {...saved}
        onAgain={() => {
          setPrefill(charts.find((c) => c.key === chartKey(saved.entry)));
          setSaved(null);
        }}
        onDifferent={() => {
          setPrefill(undefined);
          setSaved(null);
        }}
      />
    );
  }
  return <ScoreForm prefill={prefill} onSaved={setSaved} />;
}

function ScoreForm({ prefill, onSaved }: { prefill: Chart | undefined; onSaved: (s: Saved) => void }) {
  const { entries, charts, add } = useJournal();
  const [error, setError] = useState('');
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      game: prefill?.game ?? '',
      instrument: prefill?.instrument ?? '',
      difficulty: prefill?.difficulty ?? '',
      song: prefill?.song ?? '',
      artist: prefill?.artist ?? '',
      percent: '',
      score: '',
      streak: '',
      misses: '',
      notesHit: '',
      fullCombo: false,
      fun: 0,
      notes: '',
    },
  });
  const v = form.watch();
  const { game, instrument } = v;

  const games = useMemo(() => options(entries, 'game'), [entries]);
  const instruments = useMemo(() => options(entries, 'instrument', { game: game.trim() }), [entries, game]);
  const difficulties = useMemo(
    () => options(entries, 'difficulty', { game: game.trim(), instrument: instrument.trim() }),
    [entries, game, instrument],
  );
  const songs = useMemo(() => options(entries, 'song'), [entries]);
  const artists = useMemo(() => options(entries, 'artist'), [entries]);
  const toBeat = charts.find((c) => c.key === chartKey(v));

  const done = [
    Boolean(v.game.trim() && v.instrument.trim() && v.difficulty.trim()),
    Boolean(v.song.trim() && v.artist.trim()),
    isPercent(v.percent),
    isWhole(v.score) && isWhole(v.streak),
    v.fun > 0,
  ];
  const ready = done.every(Boolean);

  // Picking from a list drops later choices that do not exist for the new pick.
  const keepIfListed = (field: 'instrument' | 'difficulty', list: string[]) => {
    if (list.length && !list.includes(form.getValues(field))) form.setValue(field, '');
  };
  const pickGame = (next: string) => {
    form.setValue('game', next, { shouldValidate: true });
    keepIfListed('instrument', options(entries, 'instrument', { game: next }));
    keepIfListed('difficulty', options(entries, 'difficulty', { game: next, instrument: form.getValues('instrument') }));
  };
  const pickInstrument = (next: string) => {
    form.setValue('instrument', next, { shouldValidate: true });
    keepIfListed('difficulty', options(entries, 'difficulty', { game, instrument: next }));
  };

  const submit = form.handleSubmit(async (values) => {
    setError('');
    try {
      const entry = await add({
        ...values,
        percent: Number(parsePercent(values.percent)),
        score: Number(parseWhole(values.score)),
        streak: Number(parseWhole(values.streak)),
        misses: values.misses.trim() ? Number(parseWhole(values.misses)) : null,
        notesHit: values.notesHit.trim() ? Number(parseWhole(values.notesHit)) : null,
      });
      // `charts` is still the list from before this save.
      onSaved({ entry, previous: charts.find((c) => c.key === chartKey(entry)) });
    } catch (e) {
      setError(message(e));
    }
  });

  const numeric = (name: 'percent' | 'score' | 'streak' | 'misses' | 'notesHit', label: string, placeholder: string, big = false) => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel className="font-semibold">{label}</FormLabel>
          <FormControl>
            <input
              {...field}
              className={`field num ${big ? '!h-16 !text-3xl font-bold' : ''}`}
              inputMode={name === 'percent' ? 'decimal' : 'numeric'}
              autoComplete="off"
              placeholder={placeholder}
              data-testid={`input-${name}`}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <div>
      <h1 className="font-display text-3xl lg:text-4xl">Log a score</h1>
      <p className="mt-2 text-muted-foreground">The date and time are saved for you.</p>

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:gap-12">
        <Form {...form}>
          <form onSubmit={submit} noValidate className="space-y-9">
            <fieldset>
              <legend className="mb-4 w-full border-b-2 border-foreground pb-2 text-lg font-semibold">What you played on</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="game"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="font-semibold">Game</FormLabel>
                      <FormControl>
                        <OptionField name="game" value={field.value} inputRef={field.ref} onChange={field.onChange} onPick={pickGame} options={games} placeholder={games.length ? 'Choose a game' : 'Type the name of the game'} addLabel="Add a new game" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="instrument"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Instrument</FormLabel>
                      <FormControl>
                        <OptionField name="instrument" value={field.value} inputRef={field.ref} onChange={field.onChange} onPick={pickInstrument} options={instruments} disabled={entries.length > 0 && !game.trim()} placeholder={entries.length > 0 && !game.trim() ? 'Choose a game first' : instruments.length ? 'Choose an instrument' : 'Guitar, drums, bass'} addLabel="Add a new instrument" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Difficulty</FormLabel>
                      <FormControl>
                        <OptionField name="difficulty" value={field.value} inputRef={field.ref} onChange={field.onChange} options={difficulties} disabled={entries.length > 0 && !(game.trim() && instrument.trim())} placeholder={entries.length > 0 && !(game.trim() && instrument.trim()) ? 'Choose an instrument first' : difficulties.length ? 'Choose a difficulty' : 'Medium, hard, expert'} addLabel="Add a new difficulty" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-4 w-full border-b-2 border-foreground pb-2 text-lg font-semibold">The song</legend>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="song"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Song name</FormLabel>
                      <FormControl>
                        <SuggestField name="song" value={field.value} inputRef={field.ref} onChange={field.onChange} options={songs} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="artist"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Artist</FormLabel>
                      <FormControl>
                        <SuggestField name="artist" value={field.value} inputRef={field.ref} onChange={field.onChange} options={artists} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-4 w-full border-b-2 border-foreground pb-2 text-lg font-semibold">Your result</legend>
              <div className="grid items-start gap-5 sm:grid-cols-2">
                {numeric('percent', 'Percent of notes hit', '0 to 100', true)}
                {numeric('score', 'Score', '', true)}
                {numeric('streak', 'Longest streak', '')}
                {numeric('notesHit', 'Total notes hit (optional)', '')}
                {numeric('misses', 'Misses (optional)', '')}
                <FormField
                  control={form.control}
                  name="fullCombo"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 border-input bg-card px-4 text-base font-semibold has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-secondary">
                        <FormControl>
                          <Checkbox className="size-5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} data-testid="checkbox-full-combo" />
                        </FormControl>
                        Full combo
                      </FormLabel>
                    </FormItem>
                  )}
                />
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-4 w-full border-b-2 border-foreground pb-2 text-lg font-semibold">How it felt</legend>
              <FormField
                control={form.control}
                name="fun"
                render={({ field }) => (
                  <FormItem>
                    <div role="radiogroup" aria-label="Fun rating from 1 to 5" className="grid grid-cols-5 gap-2 sm:gap-3">
                      {FUN.map((label, i) => {
                        const on = field.value === i + 1;
                        return (
                          <label
                            key={label}
                            title={label}
                            className="flex h-16 cursor-pointer items-center justify-center rounded-lg border-2 border-foreground font-display text-2xl has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring"
                            style={{ background: on ? laneColor(i) : 'hsl(var(--card))', color: on && i === 1 ? 'hsl(var(--card))' : undefined }}
                          >
                            <input
                              type="radio"
                              name="fun"
                              className="sr-only"
                              ref={i === 0 ? field.ref : undefined}
                              checked={on}
                              aria-label={`${i + 1}, ${label}`}
                              onChange={() => field.onChange(i + 1)}
                              data-testid={`radio-fun-${i + 1}`}
                            />
                            {i + 1}
                          </label>
                        );
                      })}
                    </div>
                    <p className="pt-1 text-sm text-muted-foreground">
                      {field.value ? FUN[field.value - 1] : 'Fun rating: 1 is not for me, 5 is a favorite.'}
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem className="mt-5">
                    <FormLabel className="font-semibold">Notes (optional)</FormLabel>
                    <FormControl>
                      <textarea {...field} rows={3} className="field !h-auto py-3" placeholder="Lost it on the second solo" data-testid="input-notes" />
                    </FormControl>
                  </FormItem>
                )}
              />
            </fieldset>

            {error && (
              <p role="alert" className="rounded-lg bg-destructive px-4 py-3 font-medium text-destructive-foreground" data-testid="status-save-error">
                The score was not saved. {error}
              </p>
            )}
            <button type="submit" disabled={form.formState.isSubmitting} className="pad pad-hot w-full text-base sm:w-auto sm:px-10" data-testid="button-save-score">
              Save score
            </button>
          </form>
        </Form>

        <aside className="hidden overflow-hidden rounded-lg bg-sidebar p-5 text-sidebar-foreground lg:sticky lg:top-10 lg:block">
          <Highway done={done} />
          <p className="mt-3 font-semibold text-secondary">{ready ? 'All five lanes hit. Save it.' : 'Fill the form to hit every lane.'}</p>
          {toBeat && (
            <dl className="mt-4 space-y-1.5 border-t-2 border-sidebar-border pt-4 text-sm" data-testid="text-best-to-beat">
              {[
                ['Best percent', pct(toBeat.bestPercent)],
                ['Best score', num(toBeat.bestScore)],
                ['Best streak', num(toBeat.bestStreak)],
                ['Most notes hit', toBeat.bestNotesHit === null ? 'Not set' : num(toBeat.bestNotesHit)],
              ].map(([k, value]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt>{k}</dt>
                  <dd className="num font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </aside>
      </div>
    </div>
  );
}

function Result({ entry, previous, onAgain, onDifferent }: Saved & { onAgain: () => void; onDifferent: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);

  const rows = [
    { label: 'Accuracy', now: entry.percent, before: previous?.bestPercent, show: pct },
    { label: 'Score', now: entry.score, before: previous?.bestScore, show: num },
    { label: 'Longest streak', now: entry.streak, before: previous?.bestStreak, show: num },
    ...(entry.notesHit === null
      ? []
      : [{ label: 'Total notes hit', now: entry.notesHit, before: previous?.bestNotesHit ?? undefined, show: num }]),
  ].map((r) => ({ ...r, best: r.before !== undefined && r.now > r.before }));
  const best = rows.some((r) => r.best);

  return (
    <div className="on-ink lanes relative overflow-hidden rounded-lg bg-sidebar px-5 py-10 text-sidebar-foreground sm:px-10 lg:py-14">
      {best && (
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              className="fly absolute size-7 rounded-full border-4 border-card"
              style={
                {
                  background: laneColor(i),
                  '--dx': `${Math.round(Math.cos((i / 20) * Math.PI * 2) * (300 + (i % 3) * 110))}px`,
                  '--dy': `${Math.round(Math.sin((i / 20) * Math.PI * 2) * (190 + (i % 4) * 50))}px`,
                  '--delay': `${(i % 4) * 60}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
      <div className="relative" role="status">
        <h1 ref={heading} tabIndex={-1} className="font-display text-4xl leading-none text-secondary outline-none sm:text-5xl lg:text-6xl" data-testid="status-saved">
          <span className="strike inline-block origin-left">
            {best ? 'New personal best' : previous ? 'Score saved' : 'First score saved'}
          </span>
        </h1>
        <p className="mt-5 break-words text-xl font-semibold">{entry.song}</p>
        <p className="break-words">{entry.artist}</p>
        <p className="mt-1 break-words text-sm">
          {entry.instrument}, {entry.difficulty}, {entry.game}
          {entry.fullCombo && ', full combo'}
        </p>
      </div>
      <dl className="relative mt-8 grid max-w-4xl gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map((r) => (
          <div key={r.label} className="border-t-4 pt-3" style={{ borderColor: r.best ? 'hsl(var(--secondary))' : 'hsl(288 30% 40%)' }}>
            <dt className="text-sm">{r.label}</dt>
            <dd className="num mt-1 break-all text-2xl font-bold">{r.show(r.now)}</dd>
            <dd className={`mt-1 text-sm ${r.best ? 'font-semibold text-secondary' : ''}`}>
              {r.before === undefined
                ? 'The mark to beat'
                : r.best
                  ? `Best, up from ${r.show(r.before)}`
                  : r.now === r.before
                    ? 'Matches your best'
                    : `Best is ${r.show(r.before)}`}
            </dd>
          </div>
        ))}
      </dl>
      <div className="relative mt-10 flex flex-wrap gap-4">
        <button type="button" onClick={onAgain} className="pad pad-hot" data-testid="button-log-again">Log another run</button>
        <Link href={songHref(chartKey(entry))} className="pad pad-gold" data-testid="link-see-progress">See progress</Link>
        <button type="button" onClick={onDifferent} className="pad pad-plain" data-testid="button-log-different">Log a different song</button>
      </div>
    </div>
  );
}
