// 市场状态
export type MarketStatus = 'active' | 'closed' | 'resolved';

// 市场分类
export type MarketCategory =
  | 'politics' | 'sports' | 'crypto' | 'finance'
  | 'geopolitics' | 'earnings' | 'tech' | 'culture'
  | 'world' | 'economy' | 'climate' | 'elections';

// 市场结果代币
export interface MarketToken {
  token_id: string;
  outcome: string;  // "Yes" | "No" 或多选项名称
  price: number;
  winner: boolean;
}

// 单个子市场
export interface Market {
  id: string;
  condition_id: string;
  question: string;
  description: string;
  category: MarketCategory;
  status: MarketStatus;
  tokens: MarketToken[];
  volume: number;
  volume_24h: number;
  liquidity: number;
  end_date: string;
  image: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

// 事件级别数据（一个事件包含多个子市场）
export interface MarketEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: MarketCategory;
  status: MarketStatus;
  image: string;
  icon: string;
  /** 子市场列表 */
  markets: MarketEventOutcome[];
  /** 子市场数量 */
  market_count: number;
  volume: number;
  volume_24h: number;
  liquidity: number;
  comment_count: number;
  end_date: string;
  created_at: string;
  featured: boolean;
}

// 事件中的单个结果/子市场
export interface MarketEventOutcome {
  id: string;
  question: string;
  outcome: string;
  price: number;
  token_id: string;
}

// 市场列表查询参数
export interface MarketQueryParams {
  category?: MarketCategory;
  status?: MarketStatus;
  search?: string;
  sort_by?: 'volume' | 'volume_24h' | 'liquidity' | 'end_date' | 'created_at';
  sort_order?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

// 订单簿条目
export interface OrderBookEntry {
  price: number;
  size: number;
}

// 订单簿
export interface OrderBook {
  market_id: string;
  token_id: string;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  timestamp: number;
}
