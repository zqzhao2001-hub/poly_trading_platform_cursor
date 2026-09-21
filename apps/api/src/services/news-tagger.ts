import type { NewsItem, MarketEvent } from '@polyhub/types';
import { execSync } from 'child_process';

const LLM_BASE_URL = process.env.LLM_API_URL || 'https://gpt-agent.cc/v1';
const LLM_API_KEY = process.env.LLM_API_KEY || '';
const LLM_MODEL = 'claude-sonnet-4-6';

interface MarketRef {
  id: string;
  title: string;
}

let marketCache: MarketRef[] = [];
let marketCacheTime = 0;
const MARKET_CACHE_TTL = 300_000;

async function getActiveMarkets(): Promise<MarketRef[]> {
  if (Date.now() - marketCacheTime < MARKET_CACHE_TTL && marketCache.length > 0) {
    return marketCache;
  }
  try {
    const res = await fetch('http://localhost:4000/api/v1/markets/events?limit=40');
    const json = await res.json();
    if (json.success && json.data?.items) {
      marketCache = json.data.items.map((e: MarketEvent) => ({ id: e.id, title: e.title }));
      marketCacheTime = Date.now();
    }
  } catch {}
  return marketCache;
}

function callLLM(prompt: string): string {
  const body = JSON.stringify({
    model: LLM_MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0,
    max_tokens: 1000,
  });
  return execSync(
    `curl -s --max-time 25 "${LLM_BASE_URL}/chat/completions" -H "Content-Type: application/json" -H "Authorization: Bearer ${LLM_API_KEY}" -d @-`,
    { input: body, encoding: 'utf-8', timeout: 30000 }
  );
}

export async function tagNewsWithMarkets(newsItems: NewsItem[]): Promise<NewsItem[]> {
  if (!LLM_API_KEY || newsItems.length === 0) return newsItems;

  const markets = await getActiveMarkets();
  if (markets.length === 0) return newsItems;

  const batch = newsItems.filter(n => n.related_markets.length === 0).slice(0, 10);
  if (batch.length === 0) return newsItems;

  const marketList = markets.map(m => `[${m.id}] ${m.title}`).join('\n');
  const newsList = batch.map((n, i) => `${i}. ${n.title}`).join('\n');

  const prompt = `Match news to prediction markets. Output JSON only: [{"index":0,"market_ids":["id1"]}]

Markets:\n${marketList}\n\nNews:\n${newsList}`;

  try {
    console.log('[LLM] Tagging %d news...', batch.length);
    const raw = callLLM(prompt);
    const json = JSON.parse(raw);
    const content: string = (json.choices?.[0]?.message?.content ?? '')
      .replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const jsonMatch = content.match(/\[[\s\S]*?\]/);
    if (!jsonMatch) return newsItems;

    const matches: Array<{ index: number; market_ids: string[] }> = JSON.parse(jsonMatch[0]);
    for (const m of matches) {
      if (m.index >= 0 && m.index < batch.length && m.market_ids.length > 0) {
        batch[m.index].related_markets = m.market_ids;
        batch[m.index].related_market_titles = m.market_ids
          .map(id => markets.find(mk => mk.id === id)?.title)
          .filter(Boolean) as string[];
      }
    }
    console.log('[LLM] Tagged %d/%d', matches.filter(m => m.market_ids.length > 0).length, batch.length);
  } catch (err) {
    console.error('[LLM] Tag failed:', (err as Error).message);
  }

  return newsItems;
}
