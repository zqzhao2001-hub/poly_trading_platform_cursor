'use client';

import Link from 'next/link';
import { useT } from '@/i18n';

export function Footer() {
  const t = useT();

  return (
    <footer className="border-t border-surface-3 bg-surface-0 py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
                <span className="text-sm font-bold text-white">P</span>
              </div>
              <span className="text-lg font-bold text-zinc-100">PolyHub</span>
            </div>
            <p className="text-sm text-zinc-500">{t.footer.desc}</p>
          </div>

          {/* Product */}
          <div>
            <h4 className="mb-3 text-sm font-semibold text-zinc-300">{t.footer.product}</h4>
            <ul className="space-y-2 text-sm text-zinc-500">
              <li><Link href="/markets" className="hover:text-zinc-300">{t.nav.markets}</Link></li>
              <li><Link href="/portfolio" className="hover:text-zinc-300">{t.nav.portfolio}</Link></li>
              <li><Link href="/leaderboard" className="hover:text-zinc-300">{t.nav.leaderboard}</Link></li>
            </ul>
          </div>

          {/* Features */}
          <div>
            <h4 className="mb-3 text-sm font-semibold text-zinc-300">{t.footer.resources}</h4>
            <ul className="space-y-2 text-sm text-zinc-500">
              <li><Link href="/news" className="hover:text-zinc-300">{t.nav.news}</Link></li>
              <li><Link href="/copy-trading" className="hover:text-zinc-300">{t.nav.copyTrade}</Link></li>
            </ul>
          </div>

          {/* Community */}
          <div>
            <h4 className="mb-3 text-sm font-semibold text-zinc-300">{t.footer.community}</h4>
            <ul className="space-y-2 text-sm text-zinc-500">
              <li><a href="#" className="hover:text-zinc-300">{t.footer.discord}</a></li>
              <li><a href="#" className="hover:text-zinc-300">{t.footer.twitter}</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-surface-3 pt-6 text-center text-xs text-zinc-600">
          © {new Date().getFullYear()} PolyHub. {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
