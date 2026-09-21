'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ExternalLink, TrendingUp, Brain, MessageSquare } from 'lucide-react';
import { useI18n } from '@/i18n';
import { timeAgo } from '@/lib/utils';
import Link from 'next/link';
import type { NewsItem } from '@polyhub/types';
import { api } from '@/lib/api-client';
import { NewsComments } from './comments';

interface AnalysisData {
  analysis: string;
  sentiment?: string;
  related_markets?: Array<{ id: string; title: string; impact: string }>;
  key_points?: string[];
}

export default function NewsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { locale, t } = useI18n();
  const [item, setItem] = useState<NewsItem | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [loadingNews, setLoadingNews] = useState(true);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);

  useEffect(() => {
    if (!id) return;
    const currentLocale = localStorage.getItem('polyhub_locale') || locale || 'zh';

    api.get<{ success: boolean; data: NewsItem }>(`/api/v1/news/${id}?locale=${currentLocale}`)
      .then(res => { setItem(res.data); setLoadingNews(false); })
      .catch(() => setLoadingNews(false));

    api.get<{ success: boolean; data: AnalysisData }>(`/api/v1/news/${id}/analysis?locale=${currentLocale}`)
      .then(res => { setAnalysis(res.data); setLoadingAnalysis(false); })
      .catch(() => {
        setAnalysis({ analysis: 'Analysis temporarily unavailable.', related_markets: [], key_points: [] });
        setLoadingAnalysis(false);
      });
  }, [id, locale]);

  const sentimentColor: Record<string, string> = {
    bullish: 'text-green-400', bearish: 'text-red-400', neutral: 'text-zinc-400',
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl px-4 py-8">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-200 mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.newsDetail.backToNews}</span>
        </button>

        {loadingNews ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-32" />
          </div>
        ) : !item ? (
          <div className="text-center py-20 text-zinc-500">{t.newsDetail.notFound}</div>
        ) : (
          <div className="space-y-6">
            {/* News Header */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Badge variant="default">{item.source_name}</Badge>
                <span className="text-xs text-zinc-500">{timeAgo(item.published_at)}</span>
                <a href={item.url} target="_blank" rel="noopener noreferrer"
                  className="ml-auto text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" /> {t.newsDetail.source}
                </a>
              </div>
              {(() => {
                const contentText = item.content?.replace(/<[^>]+>/g, '').trim() || '';
                const summaryText = item.summary?.trim() || '';
                const isDuplicate = contentText === summaryText || contentText.slice(0, 100) === summaryText.slice(0, 100);
                return (
                  <>
                    <h1 className="text-2xl font-bold text-zinc-100 mb-3">{item.title}</h1>
                    {!isDuplicate && item.summary && (
                      <p className="text-zinc-400 leading-relaxed">{item.summary}</p>
                    )}
                  </>
                );
              })()}
              {item.content && (
                <div
                  className="text-zinc-500 text-sm mt-3 leading-relaxed prose prose-invert prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: item.content.slice(0, 1200) }}
                />
              )}
            </div>

            {/* AI Analysis Section */}
            <Card className="border-brand-500/30 bg-brand-600/5">
              <CardContent>
                <div className="flex items-center gap-2 mb-4">
                  <Brain className="h-5 w-5 text-brand-400" />
                  <h2 className="text-lg font-semibold text-zinc-100">{t.newsDetail.aiAnalysis}</h2>
                  {analysis?.sentiment && (
                    <Badge variant={analysis.sentiment === 'bullish' ? 'success' : analysis.sentiment === 'bearish' ? 'danger' : 'default'} className="ml-auto">
                      {analysis.sentiment}
                    </Badge>
                  )}
                </div>

                {loadingAnalysis ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-4 w-3/5" />
                  </div>
                ) : analysis ? (
                  <div className="space-y-4">
                    <p className="text-sm text-zinc-300 leading-relaxed">{analysis.analysis}</p>

                    {analysis.key_points && analysis.key_points.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-zinc-400">{t.newsDetail.keyPoints}</span>
                        <ul className="space-y-1">
                          {analysis.key_points.map((p, i) => (
                            <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                              <span className="text-brand-400 mt-0.5">-</span>
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysis.related_markets && analysis.related_markets.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1">
                          <TrendingUp className="h-3.5 w-3.5 text-brand-400" />
                          <span className="text-xs font-medium text-zinc-400">{t.newsDetail.relatedMarkets}</span>
                        </div>
                        <div className="space-y-2">
                          {analysis.related_markets.map((m) => (
                            <Link key={m.id} href={`/market/${m.id}`}
                              className="block rounded-lg border border-surface-3 bg-surface-2 p-3 hover:border-brand-500/40 transition-colors">
                              <div className="text-sm text-zinc-200 font-medium">{m.title}</div>
                              <div className="text-xs text-zinc-500 mt-1">{m.impact}</div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">{t.newsDetail.analysisUnavailable}</p>
                )}
              </CardContent>
            </Card>

            {/* Comments Section */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="h-5 w-5 text-zinc-400" />
                <h2 className="text-lg font-semibold text-zinc-100">{t.newsDetail.comments}</h2>
              </div>
              <NewsComments newsId={id} />
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
