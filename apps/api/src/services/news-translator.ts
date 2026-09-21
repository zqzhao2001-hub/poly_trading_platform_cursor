import type { NewsItem } from '@polyhub/types';
import { execSync } from 'child_process';

const LLM_BASE_URL = process.env.LLM_API_URL || 'https://gpt-agent.cc/v1';
const LLM_API_KEY = process.env.LLM_API_KEY || '';
const LLM_MODEL = 'claude-sonnet-4-6';

function detectLang(text: string): 'zh' | 'en' {
  const zhChars = text.match(/[\u4e00-\u9fff]/g);
  return (zhChars && zhChars.length > text.length * 0.1) ? 'zh' : 'en';
}

function callLLM(prompt: string): string | null {
  try {
    const body = JSON.stringify({
      model: LLM_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: 300,
    });
    const raw = execSync(
      `curl -s --max-time 15 "${LLM_BASE_URL}/chat/completions" -H "Content-Type: application/json" -H "Authorization: Bearer ${LLM_API_KEY}" -d @-`,
      { input: body, encoding: 'utf-8', timeout: 18000 }
    );
    const json = JSON.parse(raw);
    const content = (json.choices?.[0]?.message?.content ?? '')
      .replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    return content || null;
  } catch {
    return null;
  }
}

function translateOne(text: string, direction: string): string | null {
  if (!text || text.length < 3) return null;
  const result = callLLM(`Translate ${direction}. Reply ONLY the translated text, nothing else:\n${text.slice(0, 200)}`);
  if (!result || result.startsWith('<') || result.length < 2) return null;
  return result.replace(/^["']|["']$/g, '');
}

/**
 * 对所有未翻译的新闻进行翻译（标题+摘要）
 * 在新闻采集完成后立即调用
 */
export async function translateNews(items: NewsItem[]): Promise<NewsItem[]> {
  if (!LLM_API_KEY || items.length === 0) return items;

  const untranslated = items.filter(n => !n.title_translated);
  if (untranslated.length === 0) return items;

  console.log('[Translate] Starting translation for %d items...', untranslated.length);
  let count = 0;

  for (const item of untranslated) {
    if (!item.lang) item.lang = detectLang(item.title);
    const dir = item.lang === 'zh' ? 'Chinese to English' : 'English to Chinese';

    const translated = translateOne(item.title, dir);
    if (translated) {
      item.title_translated = translated;
      count++;
    }

    // 摘要也翻译
    if (item.summary && item.summary.length > 10) {
      const summaryT = translateOne(item.summary.slice(0, 200), dir);
      if (summaryT) item.summary_translated = summaryT;
    }
  }

  console.log('[Translate] Done %d/%d', count, untranslated.length);
  return items;
}
