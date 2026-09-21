import type { NewsSentiment } from '@polyhub/types';
import { NEWS_DEFAULTS } from '@polyhub/config';

// 关键词情绪词典
const BULLISH_KEYWORDS = [
  'surge', 'rally', 'win', 'victory', 'approve', 'pass', 'success',
  'breakthrough', 'gain', 'rise', 'positive', 'bullish', 'up', 'growth',
  'confirmed', 'agreement', 'deal', 'support', 'boost', 'record',
];

const BEARISH_KEYWORDS = [
  'crash', 'fall', 'lose', 'defeat', 'reject', 'fail', 'crisis',
  'decline', 'drop', 'negative', 'bearish', 'down', 'risk',
  'scandal', 'investigation', 'collapse', 'warning', 'threat', 'ban',
];

/**
 * 基于关键词的简单情绪分析器
 * V2 将升级为 AI 驱动的情绪分析
 */
export class SentimentAnalyzer {
  analyze(text: string): NewsSentiment {
    const lower = text.toLowerCase();
    
    let score = 0;
    for (const word of BULLISH_KEYWORDS) {
      if (lower.includes(word)) score += 1;
    }
    for (const word of BEARISH_KEYWORDS) {
      if (lower.includes(word)) score -= 1;
    }

    // 归一化
    const maxPossible = Math.max(BULLISH_KEYWORDS.length, BEARISH_KEYWORDS.length);
    const normalized = score / maxPossible;

    if (normalized >= NEWS_DEFAULTS.sentiment_threshold.bullish / maxPossible) return 'bullish';
    if (normalized <= NEWS_DEFAULTS.sentiment_threshold.bearish / maxPossible) return 'bearish';
    return 'neutral';
  }
}
