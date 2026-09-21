import { EventEmitter } from 'events';
import type { NewsItem } from '@polyhub/types';
import { getNews } from './news-db';

/**
 * 新闻实时推送服务
 *
 * 后台定时检查 DB 新文章，emit 'news' 事件
 * WebSocket 网关监听该事件，推送给所有前端客户端
 */

const POLL_INTERVAL = 60_000;

export class NewsPusher extends EventEmitter {
  private timer: ReturnType<typeof setInterval> | null = null;
  private seenIds = new Set<string>();
  private _running = false;

  constructor() {
    super();
    this.setMaxListeners(100);
  }

  get running(): boolean {
    return this._running;
  }

  /** 启动后台轮询 */
  start(): void {
    if (this._running) return;
    this._running = true;

    console.log('[NewsPusher] Started (interval=%ds)', POLL_INTERVAL / 1000);

    // 首次拉取，初始化 seenIds（不推送旧文章）
    this.fetchAndSeed().catch(() => {});

    this.timer = setInterval(() => {
      this.fetchAndPush().catch((err) => {
        console.error('[NewsPusher] Error:', err.message);
        this.emit('error', err);
      });
    }, POLL_INTERVAL);
  }

  /** 停止轮询 */
  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this._running = false;
    console.log('[NewsPusher] Stopped');
  }

  /** 首次拉取 — 记录已有文章 ID，不推送 */
  private async fetchAndSeed(): Promise<void> {
    const items = this.fetchNews();
    for (const item of items) {
      this.seenIds.add(item.id);
    }
    console.log('[NewsPusher] Seeded %d existing articles', this.seenIds.size);
  }

  /** 定时拉取 — 检测新文章并推送 */
  private async fetchAndPush(): Promise<void> {
    const items = this.fetchNews();

    const newItems: NewsItem[] = [];
    for (const item of items) {
      if (!this.seenIds.has(item.id)) {
        this.seenIds.add(item.id);
        newItems.push(item);
      }
    }

    // 防止 seenIds 无限增长（保留最近 2000 条）
    if (this.seenIds.size > 2000) {
      const arr = [...this.seenIds];
      this.seenIds = new Set(arr.slice(-1500));
    }

    if (newItems.length > 0) {
      console.log('[NewsPusher] %d new articles detected', newItems.length);
      this.emit('news', newItems);
    }
  }

  /** 从 DB 直接读取，避免 HTTP 回环 */
  private fetchNews(): NewsItem[] {
    const rows = getNews(50, 0);
    return rows.map((row) => ({
      id: row.id,
      title: row.title_zh || row.title_en,
      summary: row.summary_zh || row.summary_en || '',
      content: row.content_zh || row.content_en || '',
      source: row.source as NewsItem['source'],
      source_name: row.source_name,
      url: row.url || '',
      image_url: row.image_url || undefined,
      sentiment: (row.sentiment || 'neutral') as NewsItem['sentiment'],
      related_markets: [],
      tags: [],
      published_at: row.published_at,
      fetched_at: row.fetched_at,
    }));
  }
}

export const newsPusher = new NewsPusher();
