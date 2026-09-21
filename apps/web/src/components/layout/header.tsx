'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Activity, BarChart3, Copy, Globe, Newspaper, TrendingUp } from 'lucide-react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useI18n, type Locale } from '@/i18n';

export function Header() {
  const pathname = usePathname();
  const { locale, t, setLocale } = useI18n();

  const NAV_ITEMS = [
    { href: '/markets', label: t.nav.markets, icon: BarChart3 },
    { href: '/news', label: t.nav.news, icon: Newspaper },
    { href: '/leaderboard', label: t.nav.leaderboard, icon: TrendingUp },
    { href: '/copy-trading', label: t.nav.copyTrade, icon: Copy },
    { href: '/portfolio', label: t.nav.portfolio, icon: Activity },
  ];

  const toggleLocale = () => {
    setLocale(locale === 'en' ? 'zh' : 'en');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-surface-3 bg-surface-0/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
            <span className="text-sm font-bold text-white">P</span>
          </div>
          <span className="text-lg font-bold text-zinc-100">PolyHub</span>
        </Link>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-surface-2 text-brand-400'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-2',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right side: Language + Wallet */}
        <div className="flex items-center gap-3">
          {/* Language Toggle */}
          <button
            onClick={toggleLocale}
            className="flex items-center gap-1.5 rounded-lg border border-surface-3 bg-surface-1 px-3 py-2 text-sm text-zinc-300 transition-colors hover:bg-surface-2 hover:text-zinc-100"
            title={locale === 'en' ? '切换到中文' : 'Switch to English'}
          >
            <Globe className="h-4 w-4" />
            <span>{locale === 'en' ? 'EN' : '中'}</span>
          </button>

          {/* Wallet Connect */}
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
