import type { NewsItem } from '@polyhub/types';

/**
 * 新闻-市场关联匹配器
 * 根据新闻内容匹配相关的预测市场
 */
export class MarketMatcher {
  // TODO: 从数据库/缓存加载市场关键词索引
  private marketKeywords: Map<string, string[]> = new Map();

  /**
   * 匹配新闻相关的市场 ID
   */
  async match(news: NewsItem): Promise<string[]> {
    const text = `${news.title} ${news.summary}`.toLowerCase();
    const matched: string[] = [];

    for (const [marketId, keywords] of this.marketKeywords) {
      const isMatch = keywords.some(kw => text.includes(kw.toLowerCase()));
      if (isMatch) {
        matched.push(marketId);
      }
    }

    return matched;
  }

  /**
   * 更新市场关键词索引
   */
  updateIndex(marketId: string, keywords: string[]): void {
    this.marketKeywords.set(marketId, keywords);
  }

  /**
   * 批量更新索引
   */
  bulkUpdateIndex(entries: Array<{ marketId: string; keywords: string[] }>): void {
    for (const entry of entries) {
      this.marketKeywords.set(entry.marketId, entry.keywords);
    }
  }
}
