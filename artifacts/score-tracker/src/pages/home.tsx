import { useMemo } from 'react';
import { Link } from 'wouter';
import { ArrowRight, Plus } from 'lucide-react';
import { ChartLine, FullCombo, FunMeter, NoteTrail } from '@/components/notes';
import { day, logHref, num, pct, songHref, time } from '@/lib/format';
import { useJournal } from '@/lib/journal';
import { chartKey, practiceRecommendations, replayRecommendations } from '@/lib/store';

export default function HomePage() {
  const { user, entries, charts } = useJournal();
  const practice = useMemo(() => practiceRecommendations(charts), [charts]);
  const replay = useMemo(() => replayRecommendations(charts), [charts]);
  const recent = useMemo(
    () => [...entries].sort((a, b) => b.playedAt.localeCompare(a.playedAt)).slice(0, 8),
    [entries],
  );

  if (entries.length === 0) {
    return (
      <div className="grid items-center gap-8 lg:min-h-[78dvh] lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="break-words font-display text-4xl leading-[1.05] lg:text-5xl">Ready when you are, {user}</h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            Finish a song, copy the numbers off the results screen, and your journal begins. After a few runs, this
            page suggests what to practice and what to play again.
          </p>
          <Link href="/log" className="pad pad-hot mt-7 text-base" data-testid="link-first-score">
            <Plus className="size-5" aria-hidden /> Log your first score
          </Link>
        </div>
        <img
          src={`${import.meta.env.BASE_URL}images/ready.jpg`}
          alt="A drum kit controller and a guitar controller waiting to be played"
          className="aspect-square w-full rounded-lg bg-muted object-cover"
        />
      </div>
    );
  }

  const [first, ...rest] = practice;

  return (
    <div>
      <h1 className="break-words font-display text-3xl leading-tight lg:text-4xl">What are you playing next, {user}?</h1>

      <div className="mt-7 grid items-start gap-6 xl:grid-cols-[1.45fr_1fr]">
        <section aria-labelledby="practice" className="on-ink lanes overflow-hidden rounded-lg bg-sidebar text-sidebar-foreground">
          <h2 id="practice" className="px-5 pt-5 text-lg font-semibold sm:px-7">Practice these</h2>
          {first ? (
            <>
              <div className="px-5 pb-7 pt-4 sm:px-7">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="min-w-0 flex-1 basis-64">
                    <Link
                      href={songHref(first.chart.key)}
                      className="break-words font-display text-3xl leading-[1.08] text-secondary underline-offset-4 hover:underline sm:text-4xl"
                      data-testid="link-practice-0"
                    >
                      {first.chart.song}
                    </Link>
                    <p className="mt-2 break-words text-lg">{first.chart.artist}</p>
                  </div>
                  <NoteTrail history={first.chart.history} className="h-16 w-48" />
                </div>
                <ChartLine chart={first.chart} className="mt-4" />
                <p className="mt-2 text-sm">{first.reason}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <Link href={logHref(first.chart.key)} className="pad pad-hot" data-testid="button-log-practice-0">
                    Log a run
                  </Link>
                  <span className="text-sm">Best so far <strong className="num ml-1 text-lg">{pct(first.chart.bestPercent)}</strong></span>
                </div>
              </div>
              {rest.length > 0 && (
                <ul className="border-t-2 border-sidebar-border bg-sidebar-accent">
                  {rest.map(({ chart, reason }, i) => (
                    <li key={chart.key} className="border-b border-sidebar-border last:border-0">
                      <Link
                        href={songHref(chart.key)}
                        className="row-link flex items-center gap-4 px-5 py-4 sm:px-7"
                        data-testid={`link-practice-${i + 1}`}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block break-words text-lg font-semibold leading-snug">{chart.song}</span>
                          <span className="block break-words text-sm">{chart.artist}</span>
                          <ChartLine chart={chart} className="mt-1.5" />
                          <span className="mt-1 block text-sm opacity-80">{reason}</span>
                        </span>
                        <NoteTrail history={chart.history} className="hidden sm:block" />
                        <span className="num text-lg font-bold">{pct(chart.bestPercent)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="max-w-md px-5 pb-8 pt-3 leading-relaxed sm:px-7">
              Nothing is giving you trouble. Songs averaging under 90% without a full combo show up here.
            </p>
          )}
        </section>

        <section aria-labelledby="replay" className="rounded-lg bg-secondary p-5 text-secondary-foreground sm:p-6">
          <h2 id="replay" className="text-lg font-semibold">Play again for fun</h2>
          {replay.length ? (
            <ul className="mt-2 divide-y-2 divide-foreground/20">
              {replay.map(({ chart, reason }, i) => (
                <li key={chart.key}>
                  <Link href={songHref(chart.key)} className="row-link flex items-center gap-3 py-3.5" data-testid={`link-replay-${i}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-lg font-bold leading-snug">{chart.song}</span>
                      <span className="block break-words text-sm">{chart.artist}</span>
                      <span className="mt-1 block break-words text-sm font-medium">
                        {chart.instrument}, {chart.difficulty}, {chart.game}
                      </span>
                      <span className="mt-0.5 block text-sm">{reason}</span>
                    </span>
                    <ArrowRight className="size-5 shrink-0" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 leading-relaxed">Rate a song 4 or 5 for fun and it lands here, ready for another go.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="recent" className="mt-11">
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-foreground pb-2">
          <h2 id="recent" className="font-display text-xl">Recent scores</h2>
          <Link href="/songs" className="text-sm font-semibold text-primary underline underline-offset-4" data-testid="link-all-songs">
            All songs
          </Link>
        </div>
        <ul>
          {recent.map((e) => (
            <li key={e.id} className="border-b">
              <Link
                href={songHref(chartKey(e))}
                data-testid={`row-recent-${e.id}`}
                className="row-link grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-3.5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_90px_110px_130px]"
              >
                <span className="min-w-0">
                  <span className="block break-words font-semibold">{e.song}</span>
                  <span className="block break-words text-sm text-muted-foreground">{e.artist}</span>
                </span>
                <span className="num text-right text-lg font-bold lg:order-3">{pct(e.percent)}</span>
                <span className="flex min-w-0 flex-wrap items-center gap-2 lg:order-2">
                  <ChartLine chart={e} />
                  {e.fullCombo && <FullCombo />}
                </span>
                <span className="num text-right text-sm lg:order-4">{num(e.score)}</span>
                <span className="col-span-2 flex items-center justify-between gap-3 text-sm text-muted-foreground lg:order-5 lg:col-span-1 lg:justify-end lg:text-right">
                  <span>{day(e.playedAt)}<span className="lg:block"> {time(e.playedAt)}</span></span>
                  <FunMeter value={e.fun} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
