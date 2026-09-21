import type { NewsItem, NewsSource } from '@polyhub/types';
import { getEnv } from '@polyhub/config';

interface NewsProvider {
  source: NewsSource;
  fetch(): Promise<Partial<NewsItem>[]>;
}

/**
 * 新闻聚合器 - 从多个来源拉取新闻
 */
export class NewsAggregator {
  private providers: NewsProvider[] = [];

  constructor() {
    this.providers.push(new NewsAPIProvider());
    this.providers.push(new CryptoPanicProvider());
  }

  async fetchAll(): Promise<NewsItem[]> {
    const results: NewsItem[] = [];

    for (const provider of this.providers) {
      try {
        const items = await provider.fetch();
        for (const item of items) {
          results.push({
            id: `${provider.source}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            title: item.title ?? '',
            summary: item.summary ?? '',
            content: item.content ?? '',
            source: provider.source,
            source_name: item.source_name ?? provider.source,
            url: item.url ?? '',
            image_url: item.image_url,
            sentiment: 'neutral',
            related_markets: [],
            tags: item.tags ?? [],
            published_at: item.published_at ?? new Date().toISOString(),
            fetched_at: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error(`[News] Error fetching from ${provider.source}:`, err);
      }
    }

    return results;
  }
}

/**
 * NewsAPI 新闻源
 * https://newsapi.org/docs/endpoints/everything
 */
class NewsAPIProvider implements NewsProvider {
  source: NewsSource = 'newsapi';

  async fetch(): Promise<Partial<NewsItem>[]> {
    const apiKey = getEnv('NEWS_API_KEY', '');
    if (!apiKey) {
      console.log('[NewsAPI] No API key configured, skipping');
      return [];
    }

    const queries = [
      'prediction market',
      'polymarket',
      'election odds',
      'crypto regulation',
      'federal reserve',
      'geopolitics',
    ];
    const q = queries.join(' OR ');

    const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&sortBy=publishedAt&pageSize=30&language=en&apiKey=${apiKey}`;

    const res = await fetch(url);
    if (!res.ok) {
      console.error(`[NewsAPI] HTTP ${res.status}`);
      return [];
    }

    const data = await res.json() as {
      articles: Array<{
        title: string;
        description: string;
        content: string;
        source: { name: string };
        url: string;
        urlToImage: string;
        publishedAt: string;
      }>;
    };

    return (data.articles ?? []).map(a => ({
      title: a.title,
      summary: a.description ?? '',
      content: a.content ?? '',
      source_name: a.source?.name ?? 'NewsAPI',
      url: a.url,
      image_url: a.urlToImage,
      published_at: a.publishedAt,
      tags: extractTags(a.title + ' ' + (a.description ?? '')),
    }));
  }
}

/**
 * CryptoPanic 新闻源
 * https://cryptopanic.com/developers/api/
 */
class CryptoPanicProvider implements NewsProvider {
  source: NewsSource = 'cryptopanic';

  async fetch(): Promise<Partial<NewsItem>[]> {
    const apiKey = getEnv('CRYPTOPANIC_API_KEY', '');
    if (!apiKey) {
      console.log('[CryptoPanic] No API key configured, skipping');
      return [];
    }

    const url = `https://cryptopanic.com/api/v1/posts/?auth_token=${apiKey}&filter=important&kind=news`;

    const res = await fetch(url);
    if (!res.ok) {
      console.error(`[CryptoPanic] HTTP ${res.status}`);
      return [];
    }

    const data = await res.json() as {
      results: Array<{
        title: string;
        url: string;
        source: { title: string };
        published_at: string;
        currencies: Array<{ code: string }>;
        kind: string;
      }>;
    };

    return (data.results ?? []).map(r => ({
      title: r.title,
      summary: '',
      content: '',
      source_name: r.source?.title ?? 'CryptoPanic',
      url: r.url,
      published_at: r.published_at,
      tags: [
        ...(r.currencies ?? []).map(c => c.code.toLowerCase()),
        'crypto',
      ],
    }));
  }
}

// 从文本中提取标签
function extractTags(text: string): string[] {
  const lower = text.toLowerCase();
  const tagKeywords = [
    'bitcoin', 'btc', 'ethereum', 'eth', 'crypto',
    'trump', 'biden', 'election', 'politics',
    'fed', 'interest rate', 'inflation', 'economy',
    'war', 'ukraine', 'china', 'russia',
    'ai', 'tech', 'apple', 'google', 'nvidia',
    'nba', 'nfl', 'sports',
    'climate', 'weather',
  ];

  return tagKeywords.filter(kw => lower.includes(kw));
}
