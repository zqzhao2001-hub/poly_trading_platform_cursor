'use client';

import { cn } from '@/lib/utils';
import { MARKET_CATEGORIES } from '@polyhub/config';
import type { MarketCategory } from '@polyhub/types';
import { useT } from '@/i18n';

interface CategoryTabsProps {
  active: MarketCategory | null;
  onChange: (category: MarketCategory | null) => void;
}

export function CategoryTabs({ active, onChange }: CategoryTabsProps) {
  const t = useT();
  const cats = t.markets.categories as Record<string, string>;

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      <button
        onClick={() => onChange(null)}
        className={cn(
          'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
          active === null
            ? 'bg-brand-600 text-white'
            : 'bg-surface-2 text-zinc-400 hover:text-zinc-200',
        )}
      >
        {cats.all ?? 'All'}
      </button>
      {MARKET_CATEGORIES.map((cat) => (
        <button
          key={cat}
          onClick={() => onChange(cat as MarketCategory)}
          className={cn(
            'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
            active === cat
              ? 'bg-brand-600 text-white'
              : 'bg-surface-2 text-zinc-400 hover:text-zinc-200',
          )}
        >
          {cats[cat] ?? cat}
        </button>
      ))}
    </div>
  );
}
