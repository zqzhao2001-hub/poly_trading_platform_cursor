import type { NewsItem } from '@polyhub/types';
import { insertNews, getRecentTitles, getNewsCount } from './news-db';
import { execSync } from 'child_process';
import path from 'path';

const LLM_BASE_URL = process.env.LLM_API_URL || 'https://gpt-agent.cc/v1';
const LLM_API_KEY = process.env.LLM_API_KEY || '';
const LLM_MODEL = 'claude-sonnet-4-6';
const DAILY_MAX = 30;
const SCORE_THRESHOLD = 7;

function detectLang(text: string): 'zh' | 'en' {
  const zhChars = text.match(/[\u4e00-\u9fff]/g);
  return (zhChars && zhChars.length > text.length * 0.1) ? 'zh' : 'en';
}

function isDuplicate(newTitle: string, recentTitles: Array<{ title_zh: string; title_en: string }>): boolean {
  if (recentTitles.length === 0) return false;

  const normalized = newTitle.toLowerCase().replace(/[^\w\u4e00-\u9fff]/g, '');
  if (normalized.length < 5) return false;

  for (const existing of recentTitles) {
    const ez = (existing.title_zh || '').toLowerCase().replace(/[^\w\u4e00-\u9fff]/g, '');
    const ee = (existing.title_en || '').toLowerCase().replace(/[^\w\u4e00-\u9fff]/g, '');
    if (normalized === ez || normalized === ee) return true;
    if (normalized.length > 20 && (normalized.slice(0, 25) === ez.slice(0, 25) || normalized.slice(0, 25) === ee.slice(0, 25))) return true;
  }

  return false;
}

function getTodayCount(): number {
  try {
    const { db } = require('./news-db');
    const row = db.prepare("SELECT COUNT(*) as c FROM news WHERE date(published_at) = date('now')").get() as { c: number };
    return row.c;
  } catch { return 0; }
}

function callLLMScore(titles: string[]): Record<number, number> | null {
  if (!LLM_API_KEY) return null;
  try {
    const numbered = titles.map((t, i) => `${i + 1}. ${t}`).join('\n');
    const prompt = `You are a news editor for a prediction market platform (like Polymarket).
Score each news headline 1-10 based on its VALUE to prediction market traders.

Scoring rules:
- 10: Directly about prediction markets (Polymarket, Kalshi, etc.)
- 9-10: Major regulatory, election, central bank, or geopolitical events that prediction markets trade on
- 7-8: Significant crypto/finance/tech events with clear market impact (large funding rounds, protocol upgrades, major data releases)
- 4-6: General industry news, commentary, minor project updates
- 1-3: Low quality (ads, PR fluff, trivial flash news, repeated topics)

IMPORTANT: Any news directly mentioning prediction markets (Polymarket, Kalshi, PredictIt, Metaculus, etc.) MUST score 10.

Headlines:
${numbered}

Reply ONLY valid JSON: {"scores":[{"idx":1,"score":8},{"idx":2,"score":3},...]}`;

    const body = JSON.stringify({
      model: LLM_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: 400,
    });
    const tmpFile = `/tmp/llm_score_${process.pid}.json`;
    require('fs').writeFileSync(tmpFile, body);
    const raw = execSync(
      `curl -s --max-time 30 "${LLM_BASE_URL}/chat/completions" -H "Content-Type: application/json" -H "Authorization: Bearer ${LLM_API_KEY}" -d @${tmpFile}`,
      { encoding: 'utf-8', timeout: 35000 }
    );
    try { require('fs').unlinkSync(tmpFile); } catch {}
    const json = JSON.parse(raw);
    const content = (json.choices?.[0]?.message?.content ?? '')
      .replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const data = JSON.parse(match[0]);
    const result: Record<number, number> = {};
    for (const item of (data.scores || [])) {
      result[item.idx] = item.score;
    }
    return result;
  } catch (e) {
    console.error('[Pipeline] LLM score error:', (e as Error).message?.slice(0, 60));
    return null;
  }
}

function callLLMTranslate(text: string, direction: 'zh2en' | 'en2zh', maxTokens = 300): string | null {
  if (!LLM_API_KEY || !text) return null;
  const prompt = direction === 'en2zh'
    ? `Translate English to Chinese. Reply ONLY the translated text:\n${text.slice(0, 600)}`
    : `Translate Chinese to English. Reply ONLY the translated text:\n${text.slice(0, 600)}`;
  try {
    const body = JSON.stringify({
      model: LLM_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: maxTokens,
    });
    const tmpFile = `/tmp/llm_tr_${process.pid}_${Date.now()}.json`;
    require('fs').writeFileSync(tmpFile, body);
    const raw = execSync(
      `curl -s --max-time 25 "${LLM_BASE_URL}/chat/completions" -H "Content-Type: application/json" -H "Authorization: Bearer ${LLM_API_KEY}" -d @${tmpFile}`,
      { encoding: 'utf-8', timeout: 30000 }
    );
    try { require('fs').unlinkSync(tmpFile); } catch {}
    const json = JSON.parse(raw);
    const content = (json.choices?.[0]?.message?.content ?? '')
      .replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    return content.length > 2 ? content.replace(/^["']|["']$/g, '') : null;
  } catch {
    return null;
  }
}

function translateArticle(item: NewsItem, lang: 'zh' | 'en') {
  const dir = lang === 'zh' ? 'zh2en' : 'en2zh';
  const title = item.title.replace(/<[^>]+>/g, '').slice(0, 100);
  const summary = (item.summary || '').replace(/<[^>]+>/g, '').slice(0, 300);
  const content = (item.content || '').replace(/<[^>]+>/g, '').slice(0, 800);

  const titleTr = callLLMTranslate(title, dir, 100);
  const summaryTr = summary ? callLLMTranslate(summary, dir, 300) : null;
  const contentTr = content ? callLLMTranslate(content, dir, 600) : null;

  if (lang === 'zh') {
    return {
      title_zh: item.title,
      title_en: titleTr || item.title,
      summary_zh: item.summary || null,
      summary_en: summaryTr || item.summary || null,
      content_zh: item.content || null,
      content_en: contentTr || item.content || null,
    };
  } else {
    return {
      title_zh: titleTr || item.title,
      title_en: item.title,
      summary_zh: summaryTr || item.summary || null,
      summary_en: item.summary || null,
      content_zh: contentTr || item.content || null,
      content_en: item.content || null,
    };
  }
}

// 主管线：去重 → 筛选 → 入库（翻译由 translate-worker 异步补充）
export async function processNewsBatch(items: NewsItem[]): Promise<number> {
  if (items.length === 0) return 0;

  // 过滤掉没有 title 的条目
  const validItems = items.filter(item => item && typeof item.title === 'string' && item.title.trim().length > 0);
  if (validItems.length === 0) return 0;

  const recentTitles = getRecentTitles(24);
  console.log('[Pipeline] Starting: %d items, %d recent titles in DB', validItems.length, recentTitles.length);

  // 检查今日额度
  const todayCount = getTodayCount();
  if (todayCount >= DAILY_MAX) {
    console.log('[Pipeline] Daily limit reached (%d/%d), skipping', todayCount, DAILY_MAX);
    return 0;
  }
  const remaining = DAILY_MAX - todayCount;

  // Step 1: 去重
  const unique: NewsItem[] = [];
  for (const item of validItems) {
    if (!isDuplicate(item.title, recentTitles)) {
      unique.push(item);
      recentTitles.push({ id: item.id, title_zh: item.title, title_en: item.title });
    } else {
      console.log('[Pipeline] Dup: %s', item.title.slice(0, 50));
    }
  }
  if (unique.length === 0) {
    console.log('[Pipeline] All duplicates, nothing new');
    return 0;
  }
  console.log('[Pipeline] %d unique after dedup', unique.length);

  // Step 2: 全部默认入库（不阻塞主进程调 LLM），每批限 remaining 条
  // 打分由 translate-worker 异步处理后续优化，这里先保证不丢新闻
  const accepted = unique.slice(0, remaining);

  // Step 2: 直接入库（原文），翻译由 translate-worker 异步补充
  let processed = 0;
  for (const item of accepted) {
    const lang = detectLang(item.title);
    const isZh = lang === 'zh';
    try {
      insertNews({
        id: item.id,
        source: item.source,
        source_name: item.source_name,
        url: item.url,
        image_url: item.image_url || null,
        title_zh: isZh ? item.title : item.title,   // worker 补翻译
        title_en: isZh ? item.title : item.title,   // worker 补翻译
        summary_zh: item.summary || null,
        summary_en: item.summary || null,
        content_zh: item.content || null,
        content_en: item.content || null,
        analysis_zh: null,
        analysis_en: null,
        related_market_ids: '[]',
        related_market_titles: '[]',
        sentiment: 'neutral',
        key_points_zh: '[]',
        key_points_en: '[]',
        lang,
        tags: JSON.stringify(item.tags || []),
        published_at: item.published_at,
        fetched_at: new Date().toISOString(),
      });
      processed++;
      console.log('[Pipeline] Stored: %s', item.title.slice(0, 50));
    } catch (e) {
      console.error('[Pipeline] Insert error for %s:', item.id, (e as Error).message);
    }
  }

  console.log('[Pipeline] Stored %d articles (today total: %d/%d)', processed, todayCount + processed, DAILY_MAX);
  return processed;
}

// 启动翻译 worker 子进程（完全独立，不影响主进程稳定性）
let workerRunning = false;

export function translateAndAnalyzeBackground(): void {
  if (workerRunning) return;
  workerRunning = true;

  const workerPath = path.resolve(__dirname, '../scripts/translate-worker.ts');
  const { spawn } = require('child_process');
  
  const child = spawn('npx', ['tsx', workerPath], {
    cwd: path.resolve(__dirname, '../..'),
    env: { ...process.env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  child.stdout.on('data', (d: Buffer) => { output += d.toString(); });
  child.stderr.on('data', (d: Buffer) => { output += d.toString(); });

  child.on('close', (code: number | null) => {
    workerRunning = false;
    if (output.trim()) {
      const lines = output.trim().split('\n').slice(-5);
      lines.forEach(l => console.log('[Worker]', l));
    }
    if (code && code !== 0) console.error('[Pipeline] Worker exited with code', code);
  });

  child.on('error', (e: Error) => {
    workerRunning = false;
    console.error('[Pipeline] Worker spawn error:', e.message);
  });
}

// retranslateIncomplete 也通过 worker 完成
export async function retranslateIncomplete(): Promise<number> {
  translateAndAnalyzeBackground();
  return 0;
}
