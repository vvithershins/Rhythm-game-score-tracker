import { useJournal } from '@/lib/journal';
import type { Entry } from '@/lib/store';
import { cn } from '@/lib/utils';

export const laneColor = (i: number) => `hsl(var(--chart-${(i % 5) + 1}))`;

export function Gem({ lane, className }: { lane: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('grid size-6 shrink-0 place-items-center rounded-full border-2 border-foreground', className)}
      style={{ background: laneColor(lane) }}
    >
      <span className="size-1/3 rounded-full bg-card" />
    </span>
  );
}

export function ChartLine({
  chart,
  className,
}: {
  chart: Pick<Entry, 'game' | 'instrument' | 'difficulty'>;
  className?: string;
}) {
  const { lane } = useJournal();
  return (
    <span className={cn('flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm', className)}>
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-full"
        style={{ background: laneColor(lane(chart.instrument)) }}
      />
      <span className="break-words font-medium">{chart.instrument}</span>
      <span className="break-words">{chart.difficulty}</span>
      <span className="break-words opacity-75">{chart.game}</span>
    </span>
  );
}

/** The last ten plays as notes on a line, higher is better. */
export function NoteTrail({ history, className }: { history: Entry[]; className?: string }) {
  const { lane } = useJournal();
  const plays = history.slice(-10);
  const values = plays.map((e) => e.percent);
  const high = Math.max(...values);
  const low = Math.min(...values, high - 8);
  const points = plays.map((e, i) => ({
    x: plays.length === 1 ? 60 : 7 + (i * 106) / (plays.length - 1),
    y: 33 - ((e.percent - low) / (high - low)) * 26,
  }));
  const color = laneColor(lane(plays[0].instrument));
  return (
    <svg viewBox="0 0 120 40" className={cn('h-10 w-[120px]', className)} aria-hidden>
      <polyline
        points={points.map((p) => `${p.x},${p.y}`).join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        opacity="0.45"
      />
      {points.map((p, i) => (
        <circle key={plays[i].id} cx={p.x} cy={p.y} r={i === points.length - 1 ? 5.5 : 3.5} fill={color} stroke="currentColor" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

export function FunMeter({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`Fun ${value} out of 5`} className="inline-flex items-end gap-[3px]">
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className="w-1.5 rounded-sm"
          style={{ height: 6 + n * 2.5, background: n <= value ? laneColor(n - 1) : 'hsl(var(--border))' }}
        />
      ))}
    </span>
  );
}

export function FullCombo() {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded bg-secondary px-1.5 py-0.5 text-xs font-bold text-secondary-foreground">
      Full combo
    </span>
  );
}

const LANES = ['Setup', 'Song', 'Hit', 'Score', 'Fun'];
const WAITING = [0.34, 0.56, 0.2, 0.63, 0.42];
const place = (lane: number, t: number) => {
  const half = 50 + 140 * t;
  return `translate(${200 + (lane - 2) * ((half * 2) / 5)}px, ${30 + 370 * t}px) scale(${0.3 + 0.7 * t})`;
};

/** Each finished part of the form drops its note onto the strike line. */
export function Highway({ done }: { done: boolean[] }) {
  return (
    <svg
      viewBox="0 0 400 440"
      className="block w-full"
      role="img"
      aria-label={`${done.filter(Boolean).length} of 5 parts filled in`}
    >
      <polygon points="150,30 250,30 390,400 10,400" fill="hsl(288 38% 20%)" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <line key={i} x1={150 + i * 20} y1={30} x2={10 + i * 76} y2={400} stroke="hsl(288 30% 36%)" strokeWidth="2" />
      ))}
      {[0.12, 0.3, 0.52, 0.76].map((t) => (
        <line key={t} x1={150 - 140 * t} x2={250 + 140 * t} y1={30 + 370 * t} y2={30 + 370 * t} stroke="hsl(288 30% 32%)" strokeWidth={1 + t * 2} />
      ))}
      {LANES.map((label, i) => (
        <g key={label}>
          <g style={{ transform: place(i, 0.88) }}>
            <ellipse rx="33" ry="22" fill="hsl(288 52% 10%)" stroke={laneColor(i)} strokeWidth="5" />
          </g>
          <g className="gem-move" style={{ transform: place(i, done[i] ? 0.88 : WAITING[i]) }}>
            <ellipse cy="5" rx="30" ry="19" fill="hsl(288 52% 8%)" />
            <ellipse rx="30" ry="19" fill={laneColor(i)} />
            <ellipse cy="-2" rx="13" ry="7" fill="hsl(150 45% 98%)" />
          </g>
          <text x={48 + i * 76} y="428" textAnchor="middle" fontSize="15" fontWeight="600" fill={done[i] ? 'hsl(44 100% 60%)' : 'hsl(150 20% 78%)'}>
            {label}
          </text>
        </g>
      ))}
    </svg>
  );
}
