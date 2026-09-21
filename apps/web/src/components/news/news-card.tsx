'use client';

import type { NewsItem } from '@polyhub/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { timeAgo } from '@/lib/utils';
import { ExternalLink, TrendingUp } from 'lucide-react';
import { useI18n } from '@/i18n';
import Link from 'next/link';

import { useRouter } from 'next/navigation';

interface NewsCardProps {
  item: NewsItem;
}

export function NewsCard({ item }: NewsCardProps) {
  const { t } = useI18n();
  const router = useRouter();

  const sentimentLabel: Record<string, string> = {
    positive: t.news.sentiment.positive,
    negative: t.news.sentiment.negative,
    neutral: t.news.sentiment.neutral,
    bullish: t.news.sentiment.positive,
    bearish: t.news.sentiment.negative,
  };

  const sentimentVariant = {
    bullish: 'success' as const,
    bearish: 'danger' as const,
    positive: 'success' as const,
    negative: 'danger' as const,
    neutral: 'default' as const,
  };

  const handleClick = () => {
    router.push(`/news/${item.id}`);
  };

  const hasRelatedMarkets = item.related_markets && item.related_markets.length > 0;

  return (
    <Card hover className="group cursor-pointer" onClick={handleClick}>
      <CardContent>
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            {/* Source + Time + Sentiment */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-zinc-500">{item.source_name}</span>
              <span className="text-xs text-zinc-600">·</span>
              <span className="text-xs text-zinc-500">{timeAgo(item.published_at)}</span>
              <Badge
                variant={sentimentVariant[item.sentiment] ?? 'default'}
                className="ml-auto"
              >
                {sentimentLabel[item.sentiment] ?? item.sentiment}
              </Badge>
            </div>

            {/* Title */}
            <h3 className="text-sm font-medium text-zinc-100 mb-1 line-clamp-2 group-hover:text-brand-400 transition-colors">
              {item.title}
            </h3>
            {item.summary && (
              <p className="text-xs text-zinc-500 line-clamp-2">{item.summary}</p>
            )}

            {/* Related Markets */}
            {hasRelatedMarkets && (
              <div className="flex items-center gap-2 mt-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
                <TrendingUp className="h-3 w-3 text-brand-400 shrink-0" />
                {item.related_markets.slice(0, 2).map((marketId, idx) => (
                  <Link
                    key={marketId}
                    href={`/market/${marketId}`}
                    className="inline-flex items-center gap-1 rounded-md bg-brand-600/15 border border-brand-500/30 px-2 py-0.5 text-[11px] text-brand-400 hover:bg-brand-600/25 transition-colors"
                  >
                    {item.related_market_titles?.[idx]
                      ? (item.related_market_titles[idx].length > 25
                          ? item.related_market_titles[idx].slice(0, 25) + '...'
                          : item.related_market_titles[idx])
                      : `Market ${marketId.slice(0, 6)}`}
                  </Link>
                ))}
              </div>
            )}

            {/* Tags */}
            {item.tags.length > 0 && (
              <div className="flex gap-1 mt-2">
                {item.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="text-xs text-zinc-600">#{tag}</span>
                ))}
              </div>
            )}
          </div>

          {/* External link icon */}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 text-zinc-600 hover:text-brand-400 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
