// Polymarket API 端点
export const POLYMARKET_CLOB_URL = 'https://clob.polymarket.com';
export const POLYMARKET_DATA_URL = 'https://data-api.polymarket.com';
export const POLYMARKET_WS_URL = 'wss://ws-subscriptions-clob.polymarket.com/ws';

// Polymarket 链上配置 (Polygon)
export const POLYGON_CHAIN_ID = 137;
export const POLYGON_RPC_URL = 'https://polygon-rpc.com';
export const PUSD_CONTRACT_ADDRESS = '0x'; // pUSD 合约地址 (V2)

// 市场分类
export const MARKET_CATEGORIES = [
  'politics', 'sports', 'crypto', 'finance',
  'geopolitics', 'earnings', 'tech', 'culture',
  'world', 'economy', 'climate', 'elections',
] as const;

// 跟单默认配置
export const COPY_TRADE_DEFAULTS = {
  slippage_tolerance: 0.08,
  max_trade_age_seconds: 70,
  take_profit_check_interval_ms: 8000,
  retry_attempts: 2,
  retry_delay_ms: 1000,
  detection_sources: ['websocket', 'clob_api'] as const,
};

// 新闻配置
export const NEWS_DEFAULTS = {
  fetch_interval_ms: 30000,
  max_items_per_fetch: 50,
  sentiment_threshold: {
    bullish: 0.6,
    bearish: -0.6,
  },
};

// 分页默认值
export const PAGINATION_DEFAULTS = {
  limit: 20,
  max_limit: 100,
};
