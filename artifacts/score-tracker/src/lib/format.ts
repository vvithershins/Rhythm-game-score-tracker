export const pct = (n: number) => `${Number(n.toFixed(2))}%`;
export const num = (n: number) => n.toLocaleString();
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const message = (e: unknown) =>
  e instanceof Error && e.message ? e.message : 'Something went wrong. Try again.';
export const songHref = (key: string) => `/songs/${encodeURIComponent(key)}`;
export const logHref = (key: string) => `/log?chart=${encodeURIComponent(key)}`;
