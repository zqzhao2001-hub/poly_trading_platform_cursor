'use client';

import Link from 'next/link';
import type { Market } from '@polyhub/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatNumber, formatPercent } from '@/lib/utils';
import { useT } from '@/i18n';

interface MarketCardProps {
  market: Market;
}

export function MarketCard({ market }: MarketCardProps) {
  const t = useT();

  const yesToken = market.tokens.find((tk) => tk.outcome === 'Yes');
  const noToken = market.tokens.find((tk) => tk.outcome === 'No');
  const yesPrice = yesToken?.price ?? 0.5;
  const noPrice = noToken?.price ?? 0.5;

  const catLabel = (t.markets.categories as Record<string, string>)[market.category] ?? market.category;

  return (
    <Link href={`/market/${market.id}`}>
      <Card hover className="h-full">
        <CardContent>
          {/* Category */}
          <div className="flex items-center mb-3">
            <Badge>{catLabel}</Badge>
          </div>

          {/* Question */}
          <h3 className="text-sm font-medium text-zinc-100 mb-4 line-clamp-2 min-h-[2.5rem]">
            {market.question}
          </h3>

          {/* Yes/No Prices */}
          <div className="flex gap-2 mb-3">
            <div className="flex-1 rounded-lg bg-green-500/10 px-3 py-2 text-center">
              <div className="text-xs text-zinc-500 mb-0.5">{t.markets.yes}</div>
              <div className="text-sm font-bold text-green-400">
                {formatPercent(yesPrice)}
              </div>
            </div>
            <div className="flex-1 rounded-lg bg-red-500/10 px-3 py-2 text-center">
              <div className="text-xs text-zinc-500 mb-0.5">{t.markets.no}</div>
              <div className="text-sm font-bold text-red-400">
                {formatPercent(noPrice)}
              </div>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>{t.markets.vol}: ${formatNumber(market.volume_24h)}</span>
            <span>{t.markets.liq}: ${formatNumber(market.liquidity)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
