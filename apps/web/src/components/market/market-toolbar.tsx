'use client';

import { cn } from '@/lib/utils';
import { useT } from '@/i18n';
import {
  LayoutGrid,
  LayoutList,
  Maximize2,
  TrendingUp,
  AlertTriangle,
  MessageSquare,
} from 'lucide-react';

type SortBy = 'volume_24h' | 'volume' | 'liquidity';
type ViewMode = 'grid' | 'list' | 'full';

interface MarketToolbarProps {
  sortBy: SortBy;
  onSortChange: (sort: SortBy) => void;
  viewMode: ViewMode;
  onViewChange: (mode: ViewMode) => void;
}

export function MarketToolbar({ sortBy, onSortChange, viewMode, onViewChange }: MarketToolbarProps) {
  const t = useT();

  const SORT_OPTIONS: { value: SortBy; label: string }[] = [
    { value: 'volume_24h', label: t.toolbar.sort24h },
    { value: 'volume', label: t.toolbar.sortTotal },
    { value: 'liquidity', label: t.toolbar.sortLiq },
  ];

  const QUICK_FILTERS = [
    { id: 'movers', icon: TrendingUp, label: t.toolbar.movers },
    { id: 'disputed', icon: AlertTriangle, label: t.toolbar.disputed },
    { id: 'comments', icon: MessageSquare, label: t.toolbar.comments },
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {/* Sort Dropdown */}
      <select
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value as SortBy)}
        className="shrink-0 rounded-lg border border-surface-3 bg-surface-1 px-3 py-1.5 text-xs text-zinc-300 outline-none focus:border-brand-500"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <div className="h-5 w-px bg-surface-3 shrink-0" />

      {/* View Mode Toggle */}
      <div className="flex shrink-0 rounded-lg border border-surface-3 bg-surface-1 overflow-hidden">
        <button
          onClick={() => onViewChange('grid')}
          className={cn(
            'p-1.5 transition-colors',
            viewMode === 'grid' ? 'bg-brand-600 text-white' : 'text-zinc-500 hover:text-zinc-300',
          )}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onViewChange('list')}
          className={cn(
            'p-1.5 transition-colors',
            viewMode === 'list' ? 'bg-brand-600 text-white' : 'text-zinc-500 hover:text-zinc-300',
          )}
        >
          <LayoutList className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => onViewChange('full')}
          className={cn(
            'p-1.5 transition-colors',
            viewMode === 'full' ? 'bg-brand-600 text-white' : 'text-zinc-500 hover:text-zinc-300',
          )}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="h-5 w-px bg-surface-3 shrink-0" />

      {/* Quick Filters */}
      {QUICK_FILTERS.map((f) => {
        const Icon = f.icon;
        return (
          <button
            key={f.id}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-surface-3 bg-surface-1 px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 hover:border-surface-4 transition-colors"
          >
            <Icon className="h-3.5 w-3.5" />
            {f.label}
          </button>
        );
      })}
    </div>
  );
}
