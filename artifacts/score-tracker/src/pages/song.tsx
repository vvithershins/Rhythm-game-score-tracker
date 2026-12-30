import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ChartLine, FullCombo, FunMeter, laneColor } from '@/components/notes';
import { toast } from '@/hooks/use-toast';
import { day, logHref, message, num, pct, songHref, time } from '@/lib/format';
import { useJournal } from '@/lib/journal';
import type { Entry } from '@/lib/store';
import { cn } from '@/lib/utils';

type Metric = 'percent' | 'score' | 'streak' | 'notesHit';
const METRICS: { id: Metric; label: string; show: (n: number) => string }[] = [
  { id: 'percent', label: 'Percent', show: pct },
  { id: 'score', label: 'Score', show: num },
  { id: 'streak', label: 'Streak', show: num },
  { id: 'notesHit', label: 'Notes hit', show: num },
];
/** First run against the latest one, for whichever measure the graph shows. */
function progressText(history: Entry[], metric: Metric) {
  const values = history.map((e) => e[metric]).filter((v): v is number => v !== null);
  const name = { percent: 'accuracy', score: 'score', streak: 'longest streak', notesHit: 'total notes hit' }[metric];
  if (values.length === 0) return 'No total notes hit entered for this song yet.';
  if (values.length === 1) return `One run with ${name} so far. The next one draws the line.`;
  const change = values[values.length - 1] - values[0];
  const runs = `after ${values.length} plays`;
  if (change === 0) return `Your ${name} is level with your first run ${runs}`;
  const amount = Math.abs(change);
  const better = change > 0;
  const difference = {
    percent: `${Number(amount.toFixed(2))} points ${better ? 'higher' : 'lower'} accuracy`,
    score: `${num(amount)} points ${better ? 'higher' : 'lower'} score`,
    streak: `Streak ${num(amount)} notes ${better ? 'longer' : 'shorter'}`,
    notesHit: `${num(amount)} ${better ? 'more' : 'fewer'} notes hit`,
  }[metric];
  return `${difference} than your first run, ${runs}`;
}

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

export default function SongPage() {
  const { charts, lane, remove } = useJournal();
  const [, navigate] = useLocation();
  const [metric, setMetric] = useState<Metric>('percent');
  const [doomed, setDoomed] = useState<Entry | null>(null);

  // Compared in encoded form: the router partly decodes params, which breaks titles containing "%".
  const chart = charts.find((c) => window.location.pathname.endsWith(songHref(c.key)));

  if (!chart) {
    return (
      <div className="max-w-xl">
        <h1 className="font-display text-3xl">No scores for this song</h1>
        <p className="mt-3 text-muted-foreground">Its entries may have been deleted.</p>
        <Link href="/songs" className="pad pad-hot mt-6" data-testid="link-back-songs">Back to songs</Link>
      </div>
    );
  }

  const confirmDelete = async () => {
    if (!doomed) return;
    try {
      await remove(doomed.id);
      toast({ title: 'Score deleted' });
      if (chart.plays === 1) navigate('/songs', { replace: true });
    } catch (e) {
      toast({ variant: 'destructive', title: 'The score was not deleted', description: message(e) });
    }
    setDoomed(null);
  };

  const current = METRICS.find((m) => m.id === metric)!;
  const color = laneColor(lane(chart.instrument));
  const data = chart.history.map((e, i) => ({ ...e, play: i + 1 }));

  return (
    <div>
      <Link href="/songs" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline" data-testid="link-back-songs">
        <ArrowLeft className="size-4" aria-hidden /> Songs
      </Link>
      <header className="mt-2 flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="break-words font-display text-4xl leading-[1.05] lg:text-5xl" data-testid="text-song">{chart.song}</h1>
          <p className="mt-2 break-words text-xl">{chart.artist}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ChartLine chart={chart} />
            {chart.fullCombo && <FullCombo />}
            <FunMeter value={chart.fun} />
          </div>
        </div>
        <Link href={logHref(chart.key)} className="pad pad-hot" data-testid="button-log-same">
          <Plus className="size-5" aria-hidden /> Log another run
        </Link>
      </header>

      <div className="mt-8 grid overflow-hidden rounded-lg bg-sidebar text-sidebar-foreground xl:grid-cols-[230px_minmax(0,1fr)]">
        <dl className="lanes grid gap-5 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4 xl:grid-cols-1 xl:content-start">
          <div>
            <dt className="text-sm">Best percent</dt>
            <dd className="num mt-1 text-4xl font-bold text-secondary" data-testid="text-best-percent">{pct(chart.bestPercent)}</dd>
          </div>
          <div>
            <dt className="text-sm">Best score</dt>
            <dd className="num mt-1 break-all text-2xl font-bold" data-testid="text-best-score">{num(chart.bestScore)}</dd>
          </div>
          <div>
            <dt className="text-sm">Best streak</dt>
            <dd className="num mt-1 text-2xl font-bold" data-testid="text-best-streak">{num(chart.bestStreak)}</dd>
          </div>
          <div>
            <dt className="text-sm">Most notes hit</dt>
            <dd className="num mt-1 text-2xl font-bold" data-testid="text-best-notes-hit">
              {chart.bestNotesHit === null ? 'Not set' : num(chart.bestNotesHit)}
            </dd>
          </div>
        </dl>
        <section aria-labelledby="progress" className="min-w-0 border-t-2 border-foreground bg-card p-4 text-foreground sm:p-6 xl:border-l-2 xl:border-t-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="progress" className="text-lg font-semibold">Progress</h2>
              <p className="text-sm text-muted-foreground">
                {progressText(chart.history, metric)}
              </p>
            </div>
            <div role="group" aria-label="Graph shows" className="flex rounded-lg border-2 border-foreground p-0.5">
              {METRICS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={metric === m.id}
                  onClick={() => setMetric(m.id)}
                  data-testid={`button-metric-${m.id}`}
                  className={cn('min-h-9 cursor-pointer rounded-md px-3 text-sm font-semibold', metric === m.id ? 'bg-foreground text-background' : 'hover:bg-accent')}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-5 h-72" data-testid="chart-progress">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 12, right: 18, bottom: 4, left: 0 }} accessibilityLayer>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="play"
                  tickFormatter={(n: number) =>
                    data[n - 1] ? new Date(data[n - 1].playedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''
                  }
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: 'hsl(var(--foreground))', strokeWidth: 2 }}
                  minTickGap={28}
                  tickMargin={10}
                />
                <YAxis
                  width={52}
                  domain={
                    metric === 'percent'
                      ? [(low: number) => Math.max(0, Math.floor((low - 3) / 5) * 5), 100]
                      : ['auto', 'auto']
                  }
                  allowDecimals={false}
                  tickFormatter={(n: number) => (metric === 'percent' ? `${n}%` : compact.format(n))}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ stroke: 'hsl(var(--foreground))', strokeDasharray: '3 4' }}
                  content={({ active, payload }) => {
                    const e = active ? (payload?.[0]?.payload as Entry | undefined) : undefined;
                    if (!e) return null;
                    return (
                      <div className="rounded-lg bg-foreground px-3.5 py-2.5 text-sm text-background">
                        <p className="num text-base font-bold">{e[metric] === null ? 'Notes hit not entered' : current.show(e[metric])}</p>
                        <p>{day(e.playedAt)}, {time(e.playedAt)}</p>
                        {e.fullCombo && <p className="font-semibold text-secondary">Full combo</p>}
                      </div>
                    );
                  }}
                />
                <Line
                  type="linear"
                  dataKey={metric}
                  connectNulls
                  stroke="hsl(var(--foreground))"
                  strokeWidth={3}
                  isAnimationActive={false}
                  dot={{ r: 6, fill: color, stroke: 'hsl(var(--foreground))', strokeWidth: 2 }}
                  activeDot={{ r: 9, fill: color, stroke: 'hsl(var(--foreground))', strokeWidth: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section aria-labelledby="history" className="mt-10">
        <h2 id="history" className="border-b-2 border-foreground pb-2 font-display text-xl">Every run</h2>
        <ul>
          {[...chart.history].reverse().map((e) => (
            <li key={e.id} className="border-b py-4" data-testid={`row-entry-${e.id}`}>
              <div className="flex items-start gap-4">
                <div className="grid min-w-0 flex-1 grid-cols-2 items-baseline gap-x-5 gap-y-3 sm:grid-cols-3 lg:grid-cols-[130px_90px_110px_minmax(0,1fr)_90px_80px_50px]">
                  <span>
                    <span className="block font-semibold">{day(e.playedAt)}</span>
                    <span className="block text-sm text-muted-foreground">{time(e.playedAt)}</span>
                  </span>
                  <Stat label="Accuracy" value={pct(e.percent)} best={e.percent === chart.bestPercent} />
                  <Stat label="Total notes hit" value={e.notesHit === null ? 'Not set' : num(e.notesHit)} best={e.notesHit !== null && e.notesHit === chart.bestNotesHit} />
                  <Stat label="Score" value={num(e.score)} best={e.score === chart.bestScore} />
                  <Stat label="Streak" value={num(e.streak)} best={e.streak === chart.bestStreak} />
                  <Stat label="Misses" value={e.misses === null ? 'Not set' : num(e.misses)} />
                  <span>
                    <span className="block text-xs text-muted-foreground">Fun</span>
                    <FunMeter value={e.fun} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDoomed(e)}
                  aria-label={`Delete the score from ${day(e.playedAt)}, ${time(e.playedAt)}`}
                  title="Delete this score"
                  data-testid={`button-delete-${e.id}`}
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-destructive hover:text-destructive-foreground"
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
              </div>
              {(e.fullCombo || e.notes) && (
                <div className="mt-2.5 flex flex-wrap items-start gap-3 pr-14">
                  {e.fullCombo && <FullCombo />}
                  {e.notes && <p className="min-w-0 max-w-prose flex-1 whitespace-pre-wrap break-words text-sm">{e.notes}</p>}
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <AlertDialog open={doomed !== null} onOpenChange={(open) => !open && setDoomed(null)}>
        <AlertDialogContent className="border-2 border-foreground bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this score?</AlertDialogTitle>
            <AlertDialogDescription>
              {doomed && `${pct(doomed.percent)} on ${chart.song}, logged ${day(doomed.playedAt)} at ${time(doomed.playedAt)}. This cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={confirmDelete} data-testid="button-confirm-delete">
              Delete score
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value, best = false }: { label: string; value: string; best?: boolean }) {
  return (
    <span className="min-w-0">
      <span className="block text-xs text-muted-foreground">{label}</span>
      <span className="num break-all font-bold">{value}</span>
      {best && <span className="ml-2 text-xs font-semibold text-primary">Best</span>}
    </span>
  );
}
