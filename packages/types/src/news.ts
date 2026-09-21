// 新闻情绪
export type NewsSentiment = 'bullish' | 'bearish' | 'neutral' | 'positive' | 'negative';

// 新闻来源
export type NewsSource = 'newsapi' | 'cryptopanic' | 'twitter' | 'custom' | 'polymarket' | 'google_news' | 'mock' | 'blockbeats' | 'coindesk' | 'theblock' | 'rss';

// 新闻条目
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  source: NewsSource;
  source_name: string;
  url: string;
  image_url?: string;
  sentiment: NewsSentiment;
  related_markets: string[];  // market IDs
  related_market_titles?: string[]; // market titles for display
  title_translated?: string; // 翻译后的标题
  summary_translated?: string; // 翻译后的摘要
  lang?: 'zh' | 'en'; // 原文语言
  tags: string[];
  published_at: string;
  fetched_at: string;
}

// 新闻查询参数
export interface NewsQueryParams {
  category?: string;
  market_id?: string;
  sentiment?: NewsSentiment;
  source?: NewsSource;
  search?: string;
  limit?: number;
  offset?: number;
}

// 新闻推送事件
export interface NewsEvent {
  type: 'news:new' | 'news:update';
  data: NewsItem;
}
