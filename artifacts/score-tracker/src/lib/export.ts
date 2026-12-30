import type { Entry } from '@/lib/store';

/** Saves every score to a file that the web version can upload. */
export function downloadScores(entries: Entry[]) {
  const file = new Blob([JSON.stringify({ app: 'rhythm-score-tracker', entries })], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'rhythm-scores.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
