'use client';

import Link from 'next/link';
import type { TraderStats } from '@polyhub/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatNumber, formatUSD, formatPercent } from '@/lib/utils';
import { Copy, TrendingUp, TrendingDown } from 'lucide-react';
import { useT } from '@/i18n';

interface TraderRowProps {
  trader: TraderStats;
  rank: number;
}

export function TraderRow({ trader, rank }: TraderRowProps) {
  const t = useT();
  const isProfit = trader.total_pnl >= 0;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-surface-3 bg-surface-1 p-4 hover:border-surface-4 hover:bg-surface-2 transition-colors">
      {/* Rank */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-3 text-sm font-bold text-zinc-300">
        {rank}
      </div>

      {/* Trader Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-100 truncate">
            {trader.display_name ?? `${trader.address.slice(0, 6)}...${trader.address.slice(-4)}`}
          </span>
          {trader.win_rate > 0.6 && <Badge variant="success">Top</Badge>}
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
          <span>{trader.total_trades} {t.leaderboard.trades}</span>
          <span>{t.leaderboard.winRate}: {formatPercent(trader.win_rate)}</span>
        </div>
      </div>

      {/* P&L */}
      <div className="text-right shrink-0">
        <div className={`flex items-center gap-1 text-sm font-semibold ${isProfit ? 'text-green-400' : 'text-red-400'}`}>
          {isProfit ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          {formatUSD(trader.total_pnl)}
        </div>
        <div className="text-xs text-zinc-500 mt-0.5">
          ROI: {formatPercent(trader.roi)}
        </div>
      </div>

      {/* 30d Volume */}
      <div className="text-right shrink-0 hidden sm:block">
        <div className="text-sm text-zinc-300">${formatNumber(trader.volume_30d)}</div>
        <div className="text-xs text-zinc-500">30d {t.leaderboard.volume}</div>
      </div>

      {/* Copy Button */}
      <Button size="sm" className="shrink-0 gap-1.5">
        <Copy className="h-3.5 w-3.5" />
        {t.leaderboard.copyBtn}
      </Button>
    </div>
  );
}
