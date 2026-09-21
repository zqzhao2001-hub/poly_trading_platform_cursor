import http from 'http';
import { NEWS_DEFAULTS, DEFAULT_PORTS, getEnvNumber } from '@polyhub/config';
import type { NewsItem } from '@polyhub/types';
import { NewsAggregator } from './aggregator';
import { SentimentAnalyzer } from './sentiment';
import { MarketMatcher } from './market-matcher';

const PORT = getEnvNumber('NEWS_SERVICE_PORT', DEFAULT_PORTS.NEWS_SERVICE_PORT);

const aggregator = new NewsAggregator();
const sentiment = new SentimentAnalyzer();
const matcher = new MarketMatcher();

// 内存缓存最近的新闻
let newsCache: NewsItem[] = [];
const MAX_CACHE = 200;

async function fetchAndProcess() {
  try {
    const rawNews = await aggregator.fetchAll();

    for (const item of rawNews) {
      item.sentiment = sentiment.analyze(item.title + ' ' + item.summary);
      item.related_markets = await matcher.match(item);
    }

    // 去重（按标题）
    const existingTitles = new Set(newsCache.map(n => n.title));
    const newItems = rawNews.filter(n => !existingTitles.has(n.title));

    if (newItems.length > 0) {
      newsCache = [...newItems, ...newsCache].slice(0, MAX_CACHE);
      console.log(`[News] Added ${newItems.length} new items, cache size: ${newsCache.length}`);
    }
  } catch (err) {
    console.error('[News] Fetch error:', err);
  }
}

// HTTP 接口供 API 服务查询
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.url === '/health') {
    res.end(JSON.stringify({ status: 'ok', cache_size: newsCache.length }));
    return;
  }

  if (req.url?.startsWith('/news')) {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const limit = parseInt(url.searchParams.get('limit') ?? '20', 10);
    const offset = parseInt(url.searchParams.get('offset') ?? '0', 10);
    const marketId = url.searchParams.get('market_id');
    const sentimentFilter = url.searchParams.get('sentiment');
    const search = url.searchParams.get('search');

    let filtered = newsCache;

    if (marketId) {
      filtered = filtered.filter(n => n.related_markets.includes(marketId));
    }
    if (sentimentFilter) {
      filtered = filtered.filter(n => n.sentiment === sentimentFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q),
      );
    }

    const total = filtered.length;
    const items = filtered.slice(offset, offset + limit);

    res.end(JSON.stringify({
      items,
      total,
      limit,
      offset,
      has_more: offset + limit < total,
    }));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: 'Not found' }));
});

async function startNewsService() {
  console.log('[News] Starting news aggregation service...');

  // 首次拉取
  await fetchAndProcess();

  // 定时拉取
  setInterval(fetchAndProcess, NEWS_DEFAULTS.fetch_interval_ms);

  server.listen(PORT, () => {
    console.log(`[News] HTTP server running on port ${PORT}`);
  });
}

startNewsService();
