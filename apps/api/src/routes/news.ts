import { Router } from 'express';
import type { ApiResponse, PaginatedResponse } from '@polyhub/types';
import { fetchAllRSS } from '../services/rss-fetcher';
import { processNewsBatch, retranslateIncomplete, translateAndAnalyzeBackground } from '../services/news-pipeline';
import { getNews, getNewsById, getNewsCount, searchNews, cleanOldNews, type NewsRow } from '../services/news-db';

export const newsRouter = Router();

// ============ 工具函数 ============

function safeJSONParse<T>(data: any, fallback: T): T {
  if (!data) return fallback;
  try {
    return JSON.parse(data);
  } catch {
    return fallback;
  }
}

function safeTimestamp(ts: string | undefined): string {
  if (!ts) return new Date().toISOString();
  // 字符串日期格式："2026-07-16 13:38:09"
  if (ts.includes('-') && ts.includes(':')) {
    const d = new Date(ts.replace(' ', 'T'));
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  // Unix 时间戳（秒）
  const n = parseInt(ts);
  if (isNaN(n) || n <= 0) return new Date().toISOString();
  return new Date(n * 1000).toISOString();
}

// ============ BlockBeats API ============

const BLOCKBEATS_API = 'https://api-pro.theblockbeats.info/v1';
const API_KEY = process.env.BLOCKBEATS_API_KEY ?? '';

interface BlockBeatsItem {
  id: number;
  title: string;
  content: string;
  abstract?: string;
  pic: string;
  img_url?: string;
  link: string;
  url: string;
  create_time: string;
}

interface BlockBeatsResponse {
  status: number;
  message: string;
  data: { data: BlockBeatsItem[]; page?: number; size?: number };
}

function curlFetch(url: string, headers?: Record<string, string>): Promise<any> {
  const h: Record<string, string> = { accept: 'application/json', ...headers };
  return fetch(url, { headers: h, signal: AbortSignal.timeout(10000) })
    .then((res) => res.ok ? res.json() : null)
    .catch((err) => {
      console.error('[curlFetch] %s: %s', url.slice(0, 60), (err as Error).message?.slice(0, 40));
      return null;
    });
}

async function fetchBlockBeatsNews(endpoint: string, page = 1, size = 10) {
  const params = new URLSearchParams({
    size: size.toString(),
    page: page.toString(),
    lang: 'cn',
  });
  try {
    const headers: Record<string, string> = { 'accept': 'application/json' };
    if (API_KEY) headers['api-key'] = API_KEY;
    const json = await curlFetch(`${BLOCKBEATS_API}/${endpoint}?${params}`, headers) as BlockBeatsResponse | null;
    if (!json || json.status !== 0 || !json.data?.data) return [];

    return json.data.data.map((item): any => ({
      id: `bb-${item.id}`,
      title: item.title || item.content?.slice(0, 80) || '',
      summary: (item.abstract || item.content || '').replace(/<[^>]+>/g, '').slice(0, 300),
      content: item.content || '',
      source: 'blockbeats',
      source_name: 'BlockBeats',
      url: item.url || item.link || `https://www.theblockbeats.info/flash/${item.id}`,
      image_url: item.img_url || item.pic || undefined,
      sentiment: 'neutral',
      related_markets: [],
      tags: ['crypto'],
      published_at: safeTimestamp(item.create_time),
      fetched_at: new Date().toISOString(),
    }));
  } catch (err) {
    console.error('[News] BlockBeats fetch error (%s):', endpoint, (err as Error).message);
    return [];
  }
}

// ============ 新闻拉取 + 入库管线 ============

let isFetching = false;
const FETCH_INTERVAL = 120_000;

async function fetchAndProcess() {
  if (isFetching) return;
  isFetching = true;

  console.log('[News] Fetching from all sources...');

  try {
    const [important, prediction, rssNews] = await Promise.all([
      fetchBlockBeatsNews('newsflash/important', 1, 10),
      fetchBlockBeatsNews('newsflash/prediction', 1, 10),
      fetchAllRSS(),
    ]);

    const allNews = [...important, ...prediction, ...rssNews];
    console.log('[News] Fetched %d articles, processing...', allNews.length);

    const processed = await processNewsBatch(allNews);
    console.log('[News] Pipeline done: %d new articles ingested', processed);
  } catch (e) {
    console.error('[News] fetchAndProcess error:', (e as Error).message);
  } finally {
    isFetching = false;
  }
}

// 延迟首次拉取，避免与启动期市场缓存冲突
setTimeout(() => fetchAndProcess(), 30_000);

// 翻译 worker 独立运行：pnpm translate
// 不在主进程中 spawn（避免 segfault）

// 定时拉取
setInterval(() => fetchAndProcess(), FETCH_INTERVAL);

// 每天清理 7 天前数据
setInterval(() => {
  const deleted = cleanOldNews(7);
  if (deleted > 0) console.log('[News] Cleaned %d old articles', deleted);
}, 86400_000);

// ============ API 路由 ============

// 将 DB row 转为前端友好格式（有 fallback，避免翻译缺失时显示空白）
function formatRow(row: NewsRow, locale?: string) {
  const titleZh = row.title_zh || row.title_en || '';
  const titleEn = row.title_en || row.title_zh || '';
  const summaryZh = row.summary_zh || row.summary_en || null;
  const summaryEn = row.summary_en || row.summary_zh || null;
  const contentZh = row.content_zh || row.content_en || null;
  const contentEn = row.content_en || row.content_zh || null;

  return {
    id: row.id,
    title: locale === 'en' ? titleEn : titleZh,
    title_zh: titleZh,
    title_en: titleEn,
    summary: locale === 'en' ? summaryEn : summaryZh,
    summary_zh: summaryZh,
    summary_en: summaryEn,
    content: locale === 'en' ? contentEn : contentZh,
    content_zh: contentZh,
    content_en: contentEn,
    source: row.source,
    source_name: row.source_name,
    url: row.url,
    image_url: row.image_url,
    sentiment: row.sentiment,
    lang: row.lang,
    tags: safeJSONParse(row.tags, []),
    related_markets: safeJSONParse(row.related_market_ids, []),
    related_market_titles: safeJSONParse(row.related_market_titles, []),
    analysis: locale === 'en' ? (row.analysis_en || row.analysis_zh) : (row.analysis_zh || row.analysis_en),
    analysis_zh: row.analysis_zh || row.analysis_en,
    analysis_en: row.analysis_en || row.analysis_zh,
    key_points: safeJSONParse(locale === 'en' ? (row.key_points_en || row.key_points_zh) : (row.key_points_zh || row.key_points_en), []),
    key_points_zh: safeJSONParse(row.key_points_zh || row.key_points_en, []),
    key_points_en: safeJSONParse(row.key_points_en || row.key_points_zh, []),
    published_at: row.published_at,
    fetched_at: row.fetched_at,
  };
}

// GET /api/v1/news
newsRouter.get('/', (req, res) => {
  let limit = parseInt(req.query.limit as string);
  if (isNaN(limit) || limit < 1) limit = 50;
  limit = Math.min(limit, 100);
  const offset = Math.max(parseInt(req.query.offset as string) || 0, 0);
  const search = (req.query.search as string || '').toLowerCase().trim();
  const locale = (req.query.locale as string) || 'zh';

  let rows: NewsRow[];
  if (search) {
    rows = searchNews(search, limit);
  } else {
    rows = getNews(limit, offset);
  }

  const total = search ? rows.length : getNewsCount();

  const response: ApiResponse<PaginatedResponse<any>> = {
    success: true,
    data: {
      items: rows.map(r => formatRow(r, locale)),
      total,
      limit,
      offset,
      has_more: offset + limit < total,
    },
    timestamp: Date.now(),
  };

  res.json(response);
});

// GET /api/v1/news/:id
newsRouter.get('/:id', (req, res) => {
  const { id } = req.params;
  const locale = (req.query.locale as string) || 'zh';
  const row = getNewsById(id);
  if (!row) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }
  res.json({ success: true, data: formatRow(row, locale), timestamp: Date.now() });
});

// GET /api/v1/news/:id/analysis
newsRouter.get('/:id/analysis', (req, res) => {
  const { id } = req.params;
  const locale = (req.query.locale as string) || 'zh';
  const row = getNewsById(id);
  if (!row) {
    return res.status(404).json({ success: false, error: 'Not found' });
  }

  res.json({
    success: true,
    data: {
      analysis: locale === 'en' ? row.analysis_en : row.analysis_zh,
      analysis_zh: row.analysis_zh,
      analysis_en: row.analysis_en,
      sentiment: row.sentiment,
      related_markets: safeJSONParse(row.related_market_ids, []).map((mid: string, i: number) => ({
        id: mid,
        title: safeJSONParse(row.related_market_titles, [])[i] || mid,
      })),
      key_points: safeJSONParse(locale === 'en' ? (row.key_points_en || row.key_points_zh) : (row.key_points_zh || row.key_points_en), []),
    },
    timestamp: Date.now(),
  });
});
