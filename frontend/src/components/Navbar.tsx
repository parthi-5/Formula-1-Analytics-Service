'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Home, Trophy, Users, Warehouse } from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: '1. Overview',
    mobileLabel: 'Overview',
    icon: Home,
    match: (p) => p === '/',
  },
  {
    href: '/teams',
    label: '2. Teams',
    mobileLabel: 'Teams',
    icon: Users,
    match: (p) => p === '/teams',
  },
  {
    href: '/team-profile',
    label: '3. Team Profile',
    mobileLabel: 'Profile',
    icon: Warehouse,
    match: (p) => p.startsWith('/team-profile') || p.startsWith('/teams/'),
  },
  {
    href: '/driver-analytics',
    label: '4. Driver Analytics',
    mobileLabel: 'Driver',
    icon: BarChart3,
    match: (p) => p.startsWith('/driver-analytics'),
  },
  {
    href: '/predict',
    label: '5. Predict',
    mobileLabel: 'Predict',
    icon: Trophy,
    match: (p) => p.startsWith('/predict'),
  },
];

export function Navbar() {
  const pathname = usePathname() || '/';

  return (
    <>
      <header className="sticky top-0 z-30 bg-surface border-b border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <svg
              className="w-7 h-7 text-primary"
              viewBox="0 0 32 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 18L9 6H17L12 14H22L26 6H30L24 18H2Z"
                fill="currentColor"
              />
            </svg>
            <span className="font-headline text-headline-sm text-text-primary">
              F1 Analytics Hub
            </span>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-5 lg:gap-7 overflow-x-auto h-full"
          >
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'h-full inline-flex items-center border-b-2 border-primary text-text-primary font-label text-label-lg whitespace-nowrap'
                      : 'h-full inline-flex items-center border-b-2 border-transparent text-text-secondary hover:text-text-primary font-label text-label-lg whitespace-nowrap transition-colors duration-state-change'
                  }
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              role="status"
              aria-label="Live telemetry active"
              className="inline-block w-2 h-2 rounded-full bg-status-positive"
            />
            <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
              2026 SEASON
            </span>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border-subtle grid grid-cols-5 h-16"
      >
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={
                active
                  ? 'flex flex-col items-center justify-center gap-0.5 text-text-primary border-t-2 border-primary'
                  : 'flex flex-col items-center justify-center gap-0.5 text-text-secondary'
              }
            >
              <Icon
                className={active ? 'w-5 h-5 text-primary' : 'w-5 h-5'}
                aria-hidden="true"
              />
              <span className="font-label text-label-sm">{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
