import { Router } from 'express';
import type { ApiResponse, Market, MarketEvent, PaginatedResponse, OrderBook } from '@polyhub/types';
import { fetchEvents, eventToMarkets, eventToMarketEvent, fetchMarkets, toMarket, fetchEventById, fetchEventBySlug } from '../services/gamma-api';
import { getOrCreateClient, getOrderBook as getClobOrderBook } from '../services/polymarket-client';

export const marketRouter = Router();

// 内存缓存：events 数据 60 秒有效
let eventsCache: { data: any[]; time: number } = { data: [], time: 0 };
const CACHE_TTL = 60_000;

async function getCachedEvents(params?: any) {
  if (Date.now() - eventsCache.time < CACHE_TTL && eventsCache.data.length > 0) {
    return eventsCache.data;
  }
  try {
    const events = await fetchEvents({ limit: 100, offset: 0, ...params });
    eventsCache = { data: events, time: Date.now() };
    return events;
  } catch (e) {
    console.error('[Market] Gamma API fetch failed:', (e as Error).message?.slice(0, 60));
    return eventsCache.data;
  }
}

// 启动时预热 + 定时刷新
setTimeout(() => getCachedEvents().then(() => console.log('[Market] Cache warmed')), 2000);
setInterval(() => getCachedEvents(), CACHE_TTL);

// ============ 事件级别端点（Betmoar 风格） ============

// 获取事件列表（每个事件含多个子市场/选项）
marketRouter.get('/events', async (req, res, next) => {
  try {
    const {
      category,
      search,
      sort_by = 'volume_24hr',
      sort_order = 'desc',
      limit = '20',
      offset = '0',
    } = req.query as Record<string, string>;

    const events = await getCachedEvents({
      order: sort_by === 'volume_24h' ? 'volume_24hr' : sort_by,
      ascending: sort_order === 'asc',
    });

    let marketEvents: MarketEvent[] = events.map(e => eventToMarketEvent(e));

    // 内容过滤：政治/地缘政治分类下移除中国相关敏感内容
    const BLOCKED_KEYWORDS = ['china', 'taiwan', 'xi jinping', 'ccp', 'chinese communist', 'beijing', 'prc', 'cross-strait'];
    marketEvents = marketEvents.filter(e => {
      if (e.category !== 'politics' && e.category !== 'geopolitics') return true;
      const text = (e.title + ' ' + e.description).toLowerCase();
      return !BLOCKED_KEYWORDS.some(kw => text.includes(kw));
    });

    // 按分类过滤
    if (category) {
      marketEvents = marketEvents.filter(e => e.category === category);
    }

    // 按关键词搜索
    if (search) {
      const q = search.toLowerCase();
      marketEvents = marketEvents.filter(e =>
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q),
      );
    }

    // 排序
    marketEvents.sort((a, b) => {
      let va = 0, vb = 0;
      switch (sort_by) {
        case 'volume_24h':
        case 'volume_24hr':
          va = a.volume_24h; vb = b.volume_24h; break;
        case 'volume':
          va = a.volume; vb = b.volume; break;
        case 'liquidity':
          va = a.liquidity; vb = b.liquidity; break;
        default:
          va = a.volume_24h; vb = b.volume_24h;
      }
      return sort_order === 'asc' ? va - vb : vb - va;
    });

    // 分页
    const total = marketEvents.length;
    const lim = parseInt(limit, 10);
    const off = parseInt(offset, 10);
    const paged = marketEvents.slice(off, off + lim);

    const response: ApiResponse<PaginatedResponse<MarketEvent>> = {
      success: true,
      data: { items: paged, total, limit: lim, offset: off, has_more: off + lim < total },
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取市场列表（从 Gamma API 拉取真实数据）
marketRouter.get('/', async (req, res, next) => {
  try {
    const {
      category,
      search,
      sort_by = 'volume_24hr',
      sort_order = 'desc',
      limit = '20',
      offset = '0',
    } = req.query as Record<string, string>;

    // 从 Gamma API 获取事件（含市场）— 使用缓存
    const events = await getCachedEvents({
      order: sort_by === 'volume_24h' ? 'volume_24hr' : sort_by,
      ascending: sort_order === 'asc',
    });

    // 展开事件为市场列表
    let markets: Market[] = events.flatMap(e => eventToMarkets(e));

    // 内容过滤：政治/地缘政治分类下移除中国相关敏感内容
    const BLOCKED_KEYWORDS = ['china', 'taiwan', 'xi jinping', 'ccp', 'chinese communist', 'beijing', 'prc', 'cross-strait'];
    markets = markets.filter(m => {
      if (m.category !== 'politics' && m.category !== 'geopolitics') return true;
      const text = (m.question + ' ' + m.description).toLowerCase();
      return !BLOCKED_KEYWORDS.some(kw => text.includes(kw));
    });

    // 按分类过滤
    if (category) {
      markets = markets.filter(m => m.category === category);
    }

    // 按关键词搜索
    if (search) {
      const q = search.toLowerCase();
      markets = markets.filter(m =>
        m.question.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q),
      );
    }

    // 排序
    markets.sort((a, b) => {
      let va = 0, vb = 0;
      switch (sort_by) {
        case 'volume_24h':
        case 'volume_24hr':
          va = a.volume_24h; vb = b.volume_24h; break;
        case 'volume':
          va = a.volume; vb = b.volume; break;
        case 'liquidity':
          va = a.liquidity; vb = b.liquidity; break;
        default:
          va = a.volume_24h; vb = b.volume_24h;
      }
      return sort_order === 'asc' ? va - vb : vb - va;
    });

    // 分页
    const total = markets.length;
    const lim = parseInt(limit, 10);
    const off = parseInt(offset, 10);
    const paged = markets.slice(off, off + lim);

    const response: ApiResponse<PaginatedResponse<Market>> = {
      success: true,
      data: {
        items: paged,
        total,
        limit: lim,
        offset: off,
        has_more: off + lim < total,
      },
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取单个事件详情（事件级别）
marketRouter.get('/event/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // 优先从缓存查找
    const allEvents = await getCachedEvents();
    let event = allEvents.find((e: any) => e.id === id || e.slug === id) ?? null;

    // 缓存没有再调外部 API
    if (!event) {
      event = await fetchEventById(id);
    }
    if (!event) {
      event = await fetchEventBySlug(id);
    }

    if (!event) {
      return res.status(404).json({
        success: false, data: null,
        error: `Event ${id} not found`, timestamp: Date.now(),
      });
    }

    const marketEvent = eventToMarketEvent(event);
    const response: ApiResponse<MarketEvent> = {
      success: true, data: marketEvent, timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取单个市场详情（子市场级别）
marketRouter.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // 从 Gamma API 获取
    const allEvents = await getCachedEvents();
    const allMarkets = allEvents.flatMap(e => eventToMarkets(e));
    const market = allMarkets.find(m => m.id === id || m.slug === id);

    if (!market) {
      const response: ApiResponse<null> = {
        success: false,
        data: null,
        error: `Market ${id} not found`,
        timestamp: Date.now(),
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse<Market> = {
      success: true,
      data: market,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取订单簿（从 CLOB API 获取真实数据）
marketRouter.get('/:id/orderbook', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { token_id } = req.query as Record<string, string>;

    if (!token_id) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'token_id query parameter is required',
        timestamp: Date.now(),
      });
    }

    // 使用无认证客户端获取订单簿（公开数据）
    const { ClobClient } = await import('@polymarket/clob-client-v2');
    const publicClient = new ClobClient({
      host: 'https://clob.polymarket.com',
      chain: 137,
    });

    const book = await publicClient.getOrderBook(token_id);

    const response: ApiResponse<typeof book> = {
      success: true,
      data: book,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});
