import {
  ArrowUpRight,
  Briefcase,
  FileText,
  Image,
  LayoutGrid,
  LogOut,
  Settings,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { env } from '../../env';
import { useAuth } from '../../lib/auth';
import { cn } from '../../lib/utils';

interface NavItem {
  label: string;
  icon: LucideIcon;
  to: string;
  /** Screens of later phases are listed but not linked yet. */
  phase?: number;
}

const NAV: NavItem[] = [
  { label: 'Overview', icon: LayoutGrid, to: '/overview', phase: 4 },
  { label: 'Articles', icon: FileText, to: '/articles' },
  { label: 'Projects', icon: Briefcase, to: '/projects', phase: 5 },
  { label: 'AI skills', icon: Sparkles, to: '/ai', phase: 5 },
  { label: 'Media', icon: Image, to: '/media', phase: 5 },
  { label: 'Settings', icon: Settings, to: '/settings', phase: 5 },
];

const itemClass = 'flex min-h-10 items-center gap-2.5 rounded-button px-2.5 text-sm font-medium [&_svg]:size-4';

/** Fixed left sidebar and the screen on the right. */
export function AdminLayout() {
  const { session, signOut } = useAuth();
  const email = session?.user.email ?? '';
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-ink md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-card-border bg-surface px-4 py-5 md:sticky md:top-0 md:h-dvh md:w-[248px] md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2 px-2">
          <span className="font-display text-[17px] font-bold tracking-[-0.02em]">
            Sidi Xhoxhaj<span className="text-accent-ink">.</span>
          </span>
          <span className="rounded-pill bg-ink/[0.06] px-2 py-0.5 text-[11px] font-semibold text-ink-muted">Admin</span>
        </div>
        <nav aria-label="Admin" className="flex flex-row flex-wrap gap-0.5 md:flex-col">
          {NAV.map(({ label, icon: Icon, to, phase }) =>
            phase ? (
              <span
                key={to}
                aria-disabled="true"
                title={`Coming in phase ${String(phase)}`}
                className={cn(itemClass, 'cursor-not-allowed text-ink-subtle/70')}
              >
                <Icon aria-hidden="true" />
                {label}
              </span>
            ) : (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(itemClass, isActive ? 'bg-ink text-bg' : 'text-ink-muted hover:bg-ink/5 hover:text-ink')
                }
              >
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ),
          )}
        </nav>
        <div className="mt-auto hidden flex-col gap-1 border-t border-card-border pt-4 md:flex">
          <a
            href={env.siteUrl}
            target="_blank"
            rel="noreferrer"
            className={cn(itemClass, 'justify-between text-ink-muted hover:bg-ink/5 hover:text-ink')}
          >
            View site
            <ArrowUpRight aria-hidden="true" />
          </a>
          <div className="flex items-center gap-2.5 px-2.5 py-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-card-border text-xs font-semibold">
              SX
            </span>
            <span className="flex min-w-0 flex-1 flex-col text-[13px]">
              <span className="font-semibold">Sidi</span>
              <span className="truncate text-ink-subtle">{email}</span>
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Log out"
              title="Log out"
              className="flex size-9 cursor-pointer items-center justify-center rounded-button text-ink-muted hover:bg-ink/5 hover:text-ink [&_svg]:size-4"
            >
              <LogOut aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-5 pb-12 pt-7 md:px-10">
        <Outlet />
      </main>
    </div>
  );
}
