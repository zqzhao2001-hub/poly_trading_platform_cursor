'use client';

import { useEffect, useState } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { NewsCard } from '@/components/news/news-card';
import { Skeleton } from '@/components/ui/skeleton';
import { FadeUp, FadeIn, Stagger, StaggerItem } from '@/components/ui/motion';
import { Newspaper, ChevronLeft, ChevronRight } from 'lucide-react';
import { useT } from '@/i18n';
import { api } from '@/lib/api-client';
import type { NewsItem, ApiResponse, PaginatedResponse } from '@polyhub/types';

const PAGE_SIZE = 20;

export default function NewsPage() {
  const t = useT();
  const [items, setItems] = useState<NewsItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const currentLocale = localStorage.getItem('polyhub_locale') || 'zh';
    setLoading(true);
    api.get<ApiResponse<PaginatedResponse<NewsItem>>>('/api/v1/news', {
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      locale: currentLocale,
    }).then(res => {
      setItems(res.data.items);
      setTotal(res.data.total);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [page]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <FadeUp>
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600/20">
              <Newspaper className="h-5 w-5 text-brand-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-zinc-100">{t.news.title}</h1>
              <p className="text-zinc-400 text-sm">{t.news.subtitle}</p>
            </div>
          </div>
        </FadeUp>

        <FadeIn delay={0.2}>
          <div className="flex items-center gap-2 mb-6">
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs text-zinc-500">{t.news.liveUpdates}</span>
          </div>
        </FadeIn>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : items.length > 0 ? (
          <>
            <Stagger className="space-y-3" stagger={0.06}>
              {items.map((item) => (
                <StaggerItem key={item.id}>
                  <NewsCard item={item} />
                </StaggerItem>
              ))}
            </Stagger>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8 pb-4">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-surface-3 bg-surface-2 px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  let p: number;
                  if (totalPages <= 7) p = i + 1;
                  else if (page <= 4) p = i + 1;
                  else if (page >= totalPages - 3) p = totalPages - 6 + i;
                  else p = page - 3 + i;
                  return p;
                }).map(p => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                      p === page
                        ? 'bg-brand-600 text-white'
                        : 'border border-surface-3 bg-surface-2 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-lg border border-surface-3 bg-surface-2 px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          <FadeIn>
            <div className="text-center py-20 text-zinc-500">
              <Newspaper className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg">{t.common.noData}</p>
              <p className="text-sm mt-2">{t.news.noNewsDesc}</p>
            </div>
          </FadeIn>
        )}
      </div>
    </MainLayout>
  );
}
