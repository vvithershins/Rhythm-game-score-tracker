import type { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { House, ListMusic, LogOut, Plus } from 'lucide-react';
import { Gem } from '@/components/notes';
import { useJournal } from '@/lib/journal';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', label: 'Home', icon: House, id: 'home' },
  { href: '/songs', label: 'Songs', icon: ListMusic, id: 'songs' },
];

export function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, logOut, requestLog, menu } = useJournal();

  return (
    <div className="min-h-[100dvh] md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="on-ink lanes bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:h-[100dvh]">
        <div className="flex h-full flex-wrap items-center gap-3 px-4 py-3 md:flex-col md:flex-nowrap md:items-stretch md:gap-8 md:overflow-y-auto md:px-5 md:py-7">
          <Link href="/" className="mr-auto block md:mr-0" data-testid="link-brand">
            <span className="mb-3 hidden -space-x-1 md:flex">
              {[0, 1, 2, 3, 4].map((i) => (
                <Gem key={i} lane={i} />
              ))}
            </span>
            <span className="font-display text-base leading-tight md:text-2xl md:leading-[1.05]">
              Rhythm <br className="hidden md:block" />Score <br className="hidden md:block" />Tracker
            </span>
          </Link>

          <nav aria-label="Main" className="order-last flex w-full gap-2 md:order-none md:flex-col">
            <Link
              href="/log"
              onClick={requestLog}
              aria-current={location === '/log' ? 'page' : undefined}
              className="pad pad-gold flex-1 whitespace-nowrap px-3 md:mb-4 md:flex-none"
              data-testid="link-log"
            >
              <Plus className="size-5" aria-hidden /> Log a score
            </Link>
            {NAV.map(({ href, label, icon: Icon, id }) => {
              const active = href === '/' ? location === '/' : location.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  data-testid={`link-${id}`}
                  className={cn(
                    'flex min-h-11 items-center justify-center gap-3 rounded-lg px-3 font-medium md:justify-start',
                    active ? 'bg-sidebar-foreground text-sidebar' : 'bg-sidebar hover:bg-sidebar-accent',
                  )}
                >
                  <Icon className="size-5" aria-hidden /> {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex min-w-0 flex-wrap items-center gap-2 md:mt-auto md:justify-between md:bg-sidebar">
            <span className="hidden min-w-0 sm:block">
              <span className="block text-xs opacity-75">Playing as</span>
              <span className="block max-w-32 truncate font-semibold" title={user} data-testid="text-username">{user}</span>
            </span>
            {menu}
            <button
              type="button"
              onClick={logOut}
              data-testid="button-logout"
              className="flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-2 text-sm font-medium hover:bg-sidebar-accent"
            >
              <LogOut className="size-4" aria-hidden /> Log out
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-[1180px]">{children}</div>
      </main>
    </div>
  );
}
