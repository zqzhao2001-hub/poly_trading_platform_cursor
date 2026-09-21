import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.resolve(__dirname, '../../data/news.db');

// 确保 data 目录存在
import { mkdirSync } from 'fs';
mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS news (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    source_name TEXT NOT NULL,
    url TEXT,
    image_url TEXT,
    -- 中文版
    title_zh TEXT NOT NULL,
    summary_zh TEXT,
    content_zh TEXT,
    -- 英文版
    title_en TEXT NOT NULL,
    summary_en TEXT,
    content_en TEXT,
    -- AI 分析
    analysis_zh TEXT,
    analysis_en TEXT,
    related_market_ids TEXT, -- JSON array
    related_market_titles TEXT, -- JSON array
    sentiment TEXT DEFAULT 'neutral',
    key_points_zh TEXT, -- JSON array
    key_points_en TEXT, -- JSON array
    -- 元数据
    lang TEXT NOT NULL, -- 原文语言 zh|en
    tags TEXT DEFAULT '[]', -- JSON array
    published_at TEXT NOT NULL,
    fetched_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_news_published ON news(published_at DESC);
  CREATE INDEX IF NOT EXISTS idx_news_source ON news(source);
`);

export { db };

// ============ 查询方法 ============

export interface NewsRow {
  id: string;
  source: string;
  source_name: string;
  url: string;
  image_url: string | null;
  title_zh: string;
  summary_zh: string | null;
  content_zh: string | null;
  title_en: string;
  summary_en: string | null;
  content_en: string | null;
  analysis_zh: string | null;
  analysis_en: string | null;
  related_market_ids: string | null;
  related_market_titles: string | null;
  sentiment: string;
  key_points_zh: string | null;
  key_points_en: string | null;
  lang: string;
  tags: string;
  published_at: string;
  fetched_at: string;
  created_at: string;
}

const stmtInsert = db.prepare(`
  INSERT OR IGNORE INTO news (
    id, source, source_name, url, image_url,
    title_zh, summary_zh, content_zh,
    title_en, summary_en, content_en,
    analysis_zh, analysis_en,
    related_market_ids, related_market_titles,
    sentiment, key_points_zh, key_points_en,
    lang, tags, published_at, fetched_at
  ) VALUES (
    @id, @source, @source_name, @url, @image_url,
    @title_zh, @summary_zh, @content_zh,
    @title_en, @summary_en, @content_en,
    @analysis_zh, @analysis_en,
    @related_market_ids, @related_market_titles,
    @sentiment, @key_points_zh, @key_points_en,
    @lang, @tags, @published_at, @fetched_at
  )
`);

export function insertNews(row: Partial<NewsRow> & { id: string }) {
  return stmtInsert.run({
    id: row.id,
    source: row.source ?? '',
    source_name: row.source_name ?? '',
    url: row.url ?? '',
    image_url: row.image_url ?? null,
    title_zh: row.title_zh ?? '',
    summary_zh: row.summary_zh ?? null,
    content_zh: row.content_zh ?? null,
    title_en: row.title_en ?? '',
    summary_en: row.summary_en ?? null,
    content_en: row.content_en ?? null,
    analysis_zh: row.analysis_zh ?? null,
    analysis_en: row.analysis_en ?? null,
    related_market_ids: row.related_market_ids ?? '[]',
    related_market_titles: row.related_market_titles ?? '[]',
    sentiment: row.sentiment ?? 'neutral',
    key_points_zh: row.key_points_zh ?? '[]',
    key_points_en: row.key_points_en ?? '[]',
    lang: row.lang ?? 'en',
    tags: row.tags ?? '[]',
    published_at: row.published_at ?? new Date().toISOString(),
    fetched_at: row.fetched_at ?? new Date().toISOString(),
  });
}

export function getNews(limit = 50, offset = 0): NewsRow[] {
  return db.prepare(
    'SELECT * FROM news ORDER BY published_at DESC LIMIT ? OFFSET ?'
  ).all(limit, offset) as NewsRow[];
}

export function getNewsById(id: string): NewsRow | undefined {
  return db.prepare('SELECT * FROM news WHERE id = ?').get(id) as NewsRow | undefined;
}

export function getNewsCount(): number {
  return (db.prepare('SELECT COUNT(*) as count FROM news').get() as { count: number }).count;
}

export function getRecentTitles(hours = 24): Array<{ id: string; title_zh: string; title_en: string }> {
  const since = new Date(Date.now() - hours * 3600_000).toISOString();
  return db.prepare(
    'SELECT id, title_zh, title_en FROM news WHERE published_at > ? ORDER BY published_at DESC'
  ).all(since) as Array<{ id: string; title_zh: string; title_en: string }>;
}

export function cleanOldNews(days = 30): number {
  const cutoff = new Date(Date.now() - days * 86400_000).toISOString();
  const result = db.prepare('DELETE FROM news WHERE published_at < ?').run(cutoff);
  return result.changes;
}

export function searchNews(query: string, limit = 20): NewsRow[] {
  const like = `%${query}%`;
  return db.prepare(
    'SELECT * FROM news WHERE title_zh LIKE ? OR title_en LIKE ? OR summary_zh LIKE ? OR summary_en LIKE ? ORDER BY published_at DESC LIMIT ?'
  ).all(like, like, like, like, limit) as NewsRow[];
}
