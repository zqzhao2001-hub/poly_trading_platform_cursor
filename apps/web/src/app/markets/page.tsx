'use client';

import { useEffect } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { EventCard } from '@/components/market/event-card';
import { CategoryTabs } from '@/components/market/category-tabs';
import { MarketToolbar } from '@/components/market/market-toolbar';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { FadeUp, FadeIn, Stagger, StaggerItem, HoverScale } from '@/components/ui/motion';
import { useMarketStore } from '@/stores/market-store';
import { Search } from 'lucide-react';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

export default function MarketsPage() {
  const t = useT();
  const {
    events, loading, category, search, sortBy, viewMode,
    fetchEvents, setCategory, setSearch, setSortBy, setViewMode,
  } = useMarketStore();

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return (
    <MainLayout>
      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* Search */}
        <FadeUp>
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              placeholder={t.markets.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </FadeUp>

        {/* Category Tabs */}
        <FadeIn delay={0.1}>
          <div className="mb-3">
            <CategoryTabs active={category} onChange={setCategory} />
          </div>
        </FadeIn>

        {/* Toolbar */}
        <FadeIn delay={0.15}>
          <div className="mb-4">
            <MarketToolbar
              sortBy={sortBy as 'volume_24h' | 'volume' | 'liquidity'}
              onSortChange={setSortBy}
              viewMode={viewMode}
              onViewChange={setViewMode}
            />
          </div>
        </FadeIn>

        {/* Market Grid */}
        {loading ? (
          <div className={cn(
            'grid gap-4',
            viewMode === 'full' ? 'grid-cols-1' :
            viewMode === 'list' ? 'grid-cols-1 md:grid-cols-2' :
            'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
          )}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-xl" />
            ))}
          </div>
        ) : events.length > 0 ? (
          <Stagger
            className={cn(
              'grid gap-4',
              viewMode === 'full' ? 'grid-cols-1' :
              viewMode === 'list' ? 'grid-cols-1 md:grid-cols-2' :
              'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
            )}
            stagger={0.05}
          >
            {events.map((event) => (
              <StaggerItem key={event.id}>
                <HoverScale scale={1.015}>
                  <EventCard event={event} />
                </HoverScale>
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          <FadeIn>
            <div className="text-center py-20 text-zinc-500">
              <p className="text-lg">{t.common.noData}</p>
            </div>
          </FadeIn>
        )}
      </div>
    </MainLayout>
  );
}
