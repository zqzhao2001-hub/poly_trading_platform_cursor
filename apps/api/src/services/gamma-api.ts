import type { Market, MarketToken, MarketCategory, MarketQueryParams, MarketEvent, MarketEventOutcome } from '@polyhub/types';

const GAMMA_API = 'https://gamma-api.polymarket.com';

async function gammaFetch(url: string, timeoutMs = 15000): Promise<any> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`Gamma API error: ${res.status}`);
  return res.json();
}

/**
 * Polymarket Gamma API 客户端
 * 用于获取市场数据、事件数据、标签等
 */

// ============ 事件/市场查询 ============

interface GammaEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  image: string;
  icon: string;
  active: boolean;
  closed: boolean;
  archived: boolean;
  new: boolean;
  featured: boolean;
  restricted: boolean;
  volume: number;
  liquidity: number;
  markets: GammaMarket[];
  tags: Array<{ id: string; slug: string; label: string }>;
  commentCount: number;
  volume24hr: number;
}

interface GammaMarket {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  description: string;
  image: string;
  icon: string;
  active: boolean;
  closed: boolean;
  archived: boolean;
  volume: number;
  liquidity: number;
  volume24hr: number;
  outcomePrices: string; // JSON string: "[0.55, 0.45]"
  clobTokenIds: string;  // JSON string: "[\"tokenId1\", \"tokenId2\"]"
  outcomes: string;      // JSON string: "[\"Yes\", \"No\"]"
  groupItemTitle?: string; // 多选项事件中的选项名称
  startDate: string;
  endDate: string;
  negRisk: boolean;
  tickSize: string;
  tags: Array<{ id: string; slug: string; label: string }>;
}

/**
 * 获取活跃事件列表（含市场）
 */
export async function fetchEvents(params: {
  limit?: number;
  offset?: number;
  order?: string;
  ascending?: boolean;
  tagId?: string;
  active?: boolean;
  closed?: boolean;
} = {}): Promise<GammaEvent[]> {
  const searchParams = new URLSearchParams();
  searchParams.set('active', String(params.active ?? true));
  searchParams.set('closed', String(params.closed ?? false));
  searchParams.set('limit', String(params.limit ?? 50));
  searchParams.set('offset', String(params.offset ?? 0));
  if (params.order) searchParams.set('order', params.order);
  if (params.ascending !== undefined) searchParams.set('ascending', String(params.ascending));
  if (params.tagId) searchParams.set('tag_id', params.tagId);

  return await gammaFetch(`${GAMMA_API}/events?${searchParams}`, 15000) as GammaEvent[];
}

/**
 * 按 slug 获取单个事件
 */
export async function fetchEventBySlug(slug: string): Promise<GammaEvent | null> {
  try {
    return await gammaFetch(`${GAMMA_API}/events/slug/${slug}`, 10000) as GammaEvent;
  } catch { return null; }
}

/**
 * 按 ID 获取单个事件（包含完整 groupItemTitle）
 */
export async function fetchEventById(id: string): Promise<GammaEvent | null> {
  try {
    return await gammaFetch(`${GAMMA_API}/events/${id}`, 10000) as GammaEvent;
  } catch { return null; }
}

/**
 * 获取市场列表
 */
export async function fetchMarkets(params: {
  limit?: number;
  offset?: number;
  active?: boolean;
  closed?: boolean;
} = {}): Promise<GammaMarket[]> {
  const searchParams = new URLSearchParams();
  searchParams.set('active', String(params.active ?? true));
  searchParams.set('closed', String(params.closed ?? false));
  searchParams.set('limit', String(params.limit ?? 50));
  searchParams.set('offset', String(params.offset ?? 0));

  return await gammaFetch(`${GAMMA_API}/markets?${searchParams}`, 15000) as GammaMarket[];
}

/**
 * 获取可用标签
 */
export async function fetchTags(): Promise<Array<{ id: string; slug: string; label: string }>> {
  return await gammaFetch(`${GAMMA_API}/tags`, 10000);
}

// ============ 数据转换 ============

/**
 * 将 Gamma API 的市场数据转换为我们的 Market 类型
 */
export function toMarket(gm: GammaMarket, eventTags?: Array<{ slug: string }>): Market {
  let prices: number[] = [];
  let tokenIds: string[] = [];
  let outcomes: string[] = [];

  try { prices = JSON.parse(gm.outcomePrices || '[]'); } catch { /* empty */ }
  try { tokenIds = JSON.parse(gm.clobTokenIds || '[]'); } catch { /* empty */ }
  try { outcomes = JSON.parse(gm.outcomes || '[]'); } catch { /* empty */ }

  const tokens: MarketToken[] = outcomes.map((outcome, i) => ({
    token_id: tokenIds[i] ?? '',
    outcome,
    price: prices[i] ?? 0.5,
    winner: false,
  }));

  // 从标签推断分类
  const category = inferCategory(eventTags ?? gm.tags ?? []);

  return {
    id: gm.id,
    condition_id: gm.conditionId,
    question: gm.question,
    description: gm.description ?? '',
    category,
    status: gm.closed ? 'closed' : gm.active ? 'active' : 'closed',
    tokens,
    volume: gm.volume ?? 0,
    volume_24h: gm.volume24hr ?? 0,
    liquidity: gm.liquidity ?? 0,
    end_date: gm.endDate ?? '',
    image: gm.image ?? '',
    slug: gm.slug ?? '',
    created_at: gm.startDate ?? '',
    updated_at: gm.startDate ?? '',
  };
}

/**
 * 将 Gamma 事件转换为 Market 数组
 */
export function eventToMarkets(event: GammaEvent): Market[] {
  return (event.markets ?? []).map(m => toMarket(m, event.tags));
}

/**
 * 将 Gamma 事件转换为 MarketEvent（事件级别，含多选项）
 */
export function eventToMarketEvent(event: GammaEvent): MarketEvent {
  const category = inferCategory(event.tags ?? []);
  const markets = (event.markets ?? []);

  // 判断是否是多选项事件（多个子市场）
  const isMultiOutcome = markets.length > 1;

  let outcomes: MarketEventOutcome[] = [];

  if (isMultiOutcome) {
    // 多选项事件：每个子市场是一个选项，使用 groupItemTitle
    outcomes = markets.map((m) => {
      let prices: number[] = [];
      let tokenIds: string[] = [];
      try { prices = JSON.parse(m.outcomePrices || '[]'); } catch { /* empty */ }
      try { tokenIds = JSON.parse(m.clobTokenIds || '[]'); } catch { /* empty */ }

      // 优先使用 groupItemTitle，其次从 question 提取
      const outcomeName = m.groupItemTitle || extractOutcomeName(m.question, event.title);

      return {
        id: m.id,
        question: m.question,
        outcome: outcomeName,
        price: prices[0] ?? 0.5,
        token_id: tokenIds[0] ?? '',
      };
    });

    // 按价格降序排列
    outcomes.sort((a, b) => b.price - a.price);
  } else if (markets.length === 1) {
    // 二元市场：Yes/No
    const m = markets[0];
    let prices: number[] = [];
    let tokenIds: string[] = [];
    let outcomeNames: string[] = [];
    try { prices = JSON.parse(m.outcomePrices || '[]'); } catch { /* empty */ }
    try { tokenIds = JSON.parse(m.clobTokenIds || '[]'); } catch { /* empty */ }
    try { outcomeNames = JSON.parse(m.outcomes || '[]'); } catch { /* empty */ }

    outcomes = outcomeNames.map((name, i) => ({
      id: m.id,
      question: m.question,
      outcome: name,
      price: prices[i] ?? 0.5,
      token_id: tokenIds[i] ?? '',
    }));
  }

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    description: event.description ?? '',
    category,
    status: event.closed ? 'closed' : event.active ? 'active' : 'closed',
    image: event.image ?? '',
    icon: event.icon ?? '',
    markets: outcomes,
    market_count: markets.length,
    volume: event.volume ?? 0,
    volume_24h: event.volume24hr ?? 0,
    liquidity: event.liquidity ?? 0,
    comment_count: event.commentCount ?? 0,
    end_date: event.endDate ?? '',
    created_at: event.startDate ?? '',
    featured: event.featured ?? false,
  };
}

/**
 * 从子市场问题中提取选项名称
 * 例如 "Will France win the 2026 FIFA World Cup?" -> "France"
 */
function extractOutcomeName(question: string, eventTitle: string): string {
  // 尝试提取 "Will X win/be/..." 中的 X
  const willMatch = question.match(/^Will\s+(.+?)\s+(win|be|hit|reach|make|get|have|become|pass)/i);
  if (willMatch) return willMatch[1];

  // 如果问题和事件标题差异不大，直接用问题
  if (question.length < 40) return question;

  // 截断
  return question.slice(0, 35) + '...';
}

// 标签 -> 分类映射
const TAG_CATEGORY_MAP: Record<string, MarketCategory> = {
  politics: 'politics',
  elections: 'elections',
  sports: 'sports',
  nba: 'sports',
  nfl: 'sports',
  mlb: 'sports',
  soccer: 'sports',
  crypto: 'crypto',
  bitcoin: 'crypto',
  ethereum: 'crypto',
  finance: 'finance',
  stocks: 'finance',
  fed: 'finance',
  geopolitics: 'geopolitics',
  war: 'geopolitics',
  earnings: 'earnings',
  tech: 'tech',
  ai: 'tech',
  culture: 'culture',
  entertainment: 'culture',
  climate: 'climate',
  weather: 'climate',
  science: 'climate',
  world: 'world',
  economy: 'economy',
};

function inferCategory(tags: Array<{ slug?: string; label?: string }>): MarketCategory {
  for (const tag of tags) {
    const slug = (tag.slug ?? tag.label ?? '').toLowerCase();
    for (const [key, cat] of Object.entries(TAG_CATEGORY_MAP)) {
      if (slug.includes(key)) return cat;
    }
  }
  return 'world'; // 默认分类
}
