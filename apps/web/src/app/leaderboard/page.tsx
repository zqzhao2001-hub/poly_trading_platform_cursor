'use client';

import { useEffect } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { TraderRow } from '@/components/copy-trade/trader-row';
import { Skeleton } from '@/components/ui/skeleton';
import { FadeUp, FadeIn, Stagger, StaggerItem, HoverScale } from '@/components/ui/motion';
import { useCopyTradeStore } from '@/stores/copy-trade-store';
import { TrendingUp } from 'lucide-react';
import { useT } from '@/i18n';

export default function LeaderboardPage() {
  const t = useT();
  const { leaderboard, leaderboardLoading, fetchLeaderboard } = useCopyTradeStore();

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Header */}
        <FadeUp>
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600/20">
              <TrendingUp className="h-5 w-5 text-brand-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-zinc-100">{t.leaderboard.title}</h1>
              <p className="text-zinc-400 text-sm">{t.leaderboard.subtitle}</p>
            </div>
          </div>
        </FadeUp>

        {/* Trader List */}
        {leaderboardLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : leaderboard.length > 0 ? (
          <Stagger className="space-y-3" stagger={0.05}>
            {leaderboard.map((trader, i) => (
              <StaggerItem key={trader.address}>
                <HoverScale scale={1.01}>
                  <TraderRow trader={trader} rank={i + 1} />
                </HoverScale>
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          <FadeIn>
            <div className="text-center py-20 text-zinc-500">
              <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg">{t.common.noData}</p>
              <p className="text-sm mt-2">{t.leaderboard.noTraders}</p>
            </div>
          </FadeIn>
        )}
      </div>
    </MainLayout>
  );
}
