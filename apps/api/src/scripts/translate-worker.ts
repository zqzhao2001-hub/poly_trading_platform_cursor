/**
 * 独立翻译 worker — 作为子进程运行
 * 每次执行翻译 5 条未处理的新闻，然后退出
 */
import 'dotenv/config';
import Database from 'better-sqlite3';
import path from 'path';
import { execSync } from 'child_process';

const DB_PATH = path.resolve(__dirname, '../../data/news.db');
const LLM_BASE_URL = process.env.LLM_API_URL || 'https://gpt-agent.cc/v1';
const LLM_API_KEY = process.env.LLM_API_KEY || '';
const LLM_MODEL = 'claude-sonnet-4-6';
const BATCH_SIZE = 10;

if (!LLM_API_KEY) {
  console.log('[Worker] No LLM_API_KEY, exiting');
  process.exit(0);
}

const db = new Database(DB_PATH);

function callLLM(prompt: string, maxTokens = 500): string | null {
  try {
    const body = JSON.stringify({
      model: LLM_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: maxTokens,
    });
    const tmpFile = `/tmp/llm_worker_${process.pid}.json`;
    require('fs').writeFileSync(tmpFile, body);
    const raw = execSync(
      `curl -s --max-time 30 "${LLM_BASE_URL}/chat/completions" -H "Content-Type: application/json" -H "Authorization: Bearer ${LLM_API_KEY}" -d @${tmpFile}`,
      { encoding: 'utf-8', timeout: 35000 }
    );
    try { require('fs').unlinkSync(tmpFile); } catch {}
    const json = JSON.parse(raw);
    return (json.choices?.[0]?.message?.content ?? '')
      .replace(/<think>[\s\S]*?<\/think>/g, '').trim() || null;
  } catch (e) {
    console.error('[Worker] LLM error:', (e as Error).message?.slice(0, 60));
    return null;
  }
}

function getMarketList(): string {
  try {
    const raw = execSync(
      'curl -s --max-time 10 "http://localhost:4000/api/v1/markets/events?limit=30"',
      { encoding: 'utf-8', timeout: 12000 }
    );
    const json = JSON.parse(raw);
    if (json.success && json.data?.items) {
      return json.data.items.map((e: any) => `[${e.id}] ${e.title}`).join('\n');
    }
  } catch {}
  return '';
}

// 优先处理标题未翻译的（title_zh == title_en），然后是缺 AI 分析的
const rows = db.prepare(
  `SELECT id, title_zh, title_en, summary_zh, summary_en, content_zh, content_en, lang FROM news 
   WHERE (title_zh = title_en AND title_zh != '') 
      OR (analysis_zh IS NULL OR analysis_zh = '')
   ORDER BY 
     CASE WHEN title_zh = title_en AND title_zh != '' THEN 0 ELSE 1 END,
     published_at DESC 
   LIMIT ?`
).all(BATCH_SIZE) as Array<{
  id: string; title_zh: string; title_en: string;
  summary_zh: string | null; summary_en: string | null;
  content_zh: string | null; content_en: string | null; lang: string;
}>;

if (rows.length === 0) {
  console.log('[Worker] Nothing to translate');
  db.close();
  process.exit(0);
}

console.log('[Worker] Processing %d articles...', rows.length);
const marketList = getMarketList();

let fixed = 0;
for (const row of rows) {
  let titleZh = row.title_zh;
  let titleEn = row.title_en;
  let summaryZh = row.summary_zh;
  let summaryEn = row.summary_en;
  let contentZh = row.content_zh;
  let contentEn = row.content_en;

  // 翻译标题 — 用字符检测而不是 lang 字段
  const titleHasChinese = /[\u4e00-\u9fff]/.test(titleZh);
  if (!titleHasChinese && titleZh === titleEn) {
    // 英文标题没翻译为中文
    const t = callLLM(`Translate English to Chinese. Reply ONLY the translated text:\n${titleEn.slice(0, 100)}`, 100);
    if (t && t.length > 2) titleZh = t.replace(/^["']|["']$/g, '');
  } else if (titleHasChinese && titleZh === titleEn) {
    // 中文标题没翻译为英文
    const t = callLLM(`Translate Chinese to English. Reply ONLY the translated text:\n${titleZh.slice(0, 100)}`, 100);
    if (t && t.length > 2) titleEn = t.replace(/^["']|["']$/g, '');
  }

  // 翻译摘要
  if (summaryZh && summaryZh === summaryEn) {
    const hasCn = /[\u4e00-\u9fff]/.test(summaryZh);
    if (!hasCn) {
      const t = callLLM(`Translate English to Chinese. Reply ONLY the translated text:\n${summaryEn!.slice(0, 300)}`, 300);
      if (t && t.length > 5) summaryZh = t;
    } else {
      const t = callLLM(`Translate Chinese to English. Reply ONLY the translated text:\n${summaryZh!.slice(0, 300)}`, 300);
      if (t && t.length > 5) summaryEn = t;
    }
  }

  // 翻译正文
  if (contentZh && contentZh === contentEn) {
    const hasCn = /[\u4e00-\u9fff]/.test(contentZh);
    if (!hasCn) {
      const plain = contentEn!.replace(/<[^>]+>/g, '').slice(0, 800);
      const t = callLLM(`Translate English to Chinese. Reply ONLY the translated text:\n${plain}`, 600);
      if (t && t.length > 10) contentZh = t;
    } else {
      const plain = contentZh!.replace(/<[^>]+>/g, '').slice(0, 800);
      const t = callLLM(`Translate Chinese to English. Reply ONLY the translated text:\n${plain}`, 600);
      if (t && t.length > 10) contentEn = t;
    }
  }

  // AI 分析
  let analysisZh = '';
  let analysisEn = '';
  let sentiment = 'neutral';
  let keyPointsZh: string[] = [];
  let keyPointsEn: string[] = [];
  let relatedMarketIds: string[] = [];
  let relatedMarketTitles: string[] = [];

  const analysisRaw = callLLM(
    `Analyze this news for prediction market impact. Respond in JSON:\n{"analysis_en":"2-3 sentences","analysis_zh":"2-3 sentences in Chinese","sentiment":"bullish|bearish|neutral","related_markets":[{"id":"...","title":"..."}],"key_points_en":["..."],"key_points_zh":["..."]}\n\nNews: ${titleEn || titleZh}\n${(summaryEn || summaryZh) ? 'Summary: ' + (summaryEn || summaryZh)!.slice(0, 200) : ''}\n\nMarkets:\n${marketList || 'None'}`,
    800
  );

  if (analysisRaw) {
    try {
      const match = analysisRaw.match(/\{[\s\S]*\}/);
      if (match) {
        const data = JSON.parse(match[0]);
        analysisZh = data.analysis_zh || '';
        analysisEn = data.analysis_en || '';
        sentiment = data.sentiment || 'neutral';
        keyPointsZh = data.key_points_zh || [];
        keyPointsEn = data.key_points_en || [];
        relatedMarketIds = (data.related_markets || []).map((m: any) => m.id).filter(Boolean);
        relatedMarketTitles = (data.related_markets || []).map((m: any) => m.title).filter(Boolean);
      }
    } catch {}
  }

  db.prepare(
    `UPDATE news SET title_zh=?, title_en=?, summary_zh=?, summary_en=?, content_zh=?, content_en=?, analysis_zh=?, analysis_en=?, sentiment=?, key_points_zh=?, key_points_en=?, related_market_ids=?, related_market_titles=? WHERE id=?`
  ).run(
    titleZh, titleEn, summaryZh, summaryEn, contentZh, contentEn,
    analysisZh, analysisEn, sentiment,
    JSON.stringify(keyPointsZh), JSON.stringify(keyPointsEn),
    JSON.stringify(relatedMarketIds), JSON.stringify(relatedMarketTitles),
    row.id
  );

  fixed++;
  console.log('[Worker] Done: %s', (titleEn || titleZh).slice(0, 50));
}

console.log('[Worker] Translated %d articles', fixed);
db.close();
process.exit(0);
