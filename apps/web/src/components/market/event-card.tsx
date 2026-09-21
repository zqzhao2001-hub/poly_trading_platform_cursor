'use client';

import Link from 'next/link';
import Image from 'next/image';
import type { MarketEvent } from '@polyhub/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatNumber, formatPercent } from '@/lib/utils';
import { useT } from '@/i18n';

interface EventCardProps {
  event: MarketEvent;
}

export function EventCard({ event }: EventCardProps) {
  const t = useT();
  const cats = t.markets.categories as Record<string, string>;
  const catLabel = cats[event.category] ?? event.category;

  const isMulti = event.market_count > 1;
  const topOutcomes = event.markets.slice(0, 3);

  return (
    <Link href={`/market/${event.id}`}>
      <Card hover className="h-full group overflow-hidden">
        <CardContent className="p-0">
          {/* Header: Image + Category + Time */}
          <div className="relative">
            {/* Category badge + time */}
            <div className="flex items-center justify-between px-4 pt-3 pb-2">
              <Badge variant="default" className="text-xs">{catLabel}</Badge>
            </div>

            {/* Title row with optional image */}
            <div className="flex items-start gap-3 px-4 pb-3">
              {event.image && (
                <div className="shrink-0 w-14 h-14 rounded-lg overflow-hidden bg-surface-3">
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <h3 className="text-sm font-medium text-zinc-100 line-clamp-2 group-hover:text-brand-400 transition-colors flex-1">
                {event.title}
              </h3>
              {/* Top probability badge for binary markets */}
              {!isMulti && topOutcomes[0] && (
                <span className="shrink-0 text-sm font-bold text-brand-400">
                  {formatPercent(topOutcomes[0].price)}
                </span>
              )}
            </div>
          </div>

          {/* Outcomes */}
          <div className="px-4 pb-3">
            {isMulti ? (
              /* Multi-outcome: list of options with prices */
              <div className="space-y-1.5">
                {topOutcomes.map((o) => {
                  const isCodeName = /^Team [A-Z]{1,3}$/.test(o.outcome);
                  return (
                    <div key={o.id + o.outcome} className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs text-zinc-500">☆</span>
                        <span className="text-xs text-zinc-300 truncate">
                          {isCodeName ? `Person ${o.outcome.slice(-1)}` : o.outcome}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-brand-400 shrink-0 ml-2">
                        {formatPercent(o.price)}
                      </span>
                    </div>
                  );
                })}
                {event.markets.length > 3 && (
                  <div className="text-xs text-zinc-600">
                    +{event.markets.length - 3} {t.common.more}
                  </div>
                )}
              </div>
            ) : (
              /* Binary: Yes/No bar */
              <div className="flex gap-2">
                {topOutcomes.map((o) => {
                  const isYes = o.outcome === 'Yes';
                  return (
                    <div
                      key={o.outcome}
                      className={`flex-1 rounded-lg px-3 py-1.5 text-center ${
                        isYes ? 'bg-green-500/15' : 'bg-red-500/15'
                      }`}
                    >
                      <span className={`text-xs font-bold ${isYes ? 'text-green-400' : 'text-red-400'}`}>
                        {isYes ? t.markets.yes : t.markets.no} {formatPercent(o.price)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer: Volume + Market count */}
          <div className="flex items-center justify-between px-4 py-2 border-t border-surface-3 text-xs text-zinc-500">
            <span>${formatNumber(event.volume)} {t.markets.vol}</span>
            {event.market_count > 1 && (
              <span>· {event.market_count} {t.markets.mkts}</span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
