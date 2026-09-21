import type { NewsItem } from '@polyhub/types';

interface RSSSource {
  name: string;
  source_id: string;
  url: string;
}

const RSS_SOURCES: RSSSource[] = [
  {
    name: 'CoinDesk',
    source_id: 'coindesk',
    url: 'https://www.coindesk.com/arc/outboundfeeds/rss/',
  },
  {
    name: 'The Block',
    source_id: 'theblock',
    url: 'https://www.theblock.co/rss.xml',
  },
];

interface RSSItem {
  title: string;
  link: string;
  description?: string;
  pubDate?: string;
  content?: string;
}

function parseRSSXml(xml: string): RSSItem[] {
  const items: RSSItem[] = [];
  const itemMatches = xml.match(/<item[\s\S]*?<\/item>/gi) ?? [];

  for (const block of itemMatches.slice(0, 15)) {
    const title = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i)?.[1]?.trim() ?? '';
    const link = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1]?.trim() ?? '';
    const desc = block.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i)?.[1]?.trim() ?? '';
    const pubDate = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1]?.trim() ?? '';

    if (title && link) {
      items.push({ title, link, description: desc, pubDate });
    }
  }
  return items;
}

function stripHtml(s: string): string {
  return s
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchText(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PolyHub/1.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return '';
    return res.text();
  } catch {
    return '';
  }
}

async function fetchSingleRSS(source: RSSSource): Promise<NewsItem[]> {
  try {
    const xml = await fetchText(source.url);
    if (!xml) return [];

    const items = parseRSSXml(xml);

    return items.map((item, idx) => ({
      id: `${source.source_id}-${Date.now()}-${idx}`,
      title: stripHtml(item.title),
      summary: stripHtml(item.description ?? '').slice(0, 300),
      content: '',
      source: source.source_id as NewsItem['source'],
      source_name: source.name,
      url: item.link,
      sentiment: 'neutral' as const,
      related_markets: [],
      tags: [],
      published_at: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
      fetched_at: new Date().toISOString(),
    }));
  } catch (err) {
    console.error(`[RSS] Failed to fetch ${source.name}:`, (err as Error).message);
    return [];
  }
}

export async function fetchAllRSS(): Promise<NewsItem[]> {
  const all: NewsItem[] = [];
  for (const source of RSS_SOURCES) {
    try {
      const items = await fetchSingleRSS(source);
      all.push(...items);
    } catch {}
  }

  // 按发布时间降序排列
  all.sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime());
  return all;
}
