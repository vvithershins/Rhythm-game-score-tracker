import { Link } from 'wouter';

export default function NotFound() {
  return (
    <div className="max-w-xl">
      <h1 className="font-display text-4xl">Missed note</h1>
      <p className="mt-3 text-lg text-muted-foreground">There is no page here.</p>
      <Link href="/" className="pad pad-hot mt-6" data-testid="link-home-missing">Back to home</Link>
    </div>
  );
}
