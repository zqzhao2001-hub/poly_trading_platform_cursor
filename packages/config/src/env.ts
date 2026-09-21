// 环境变量类型定义和验证
export interface EnvConfig {
  // 服务端口
  API_PORT: number;
  WS_PORT: number;
  NEWS_SERVICE_PORT: number;
  COPY_TRADE_SERVICE_PORT: number;

  // 数据库
  DATABASE_URL: string;
  REDIS_URL: string;

  // Polymarket
  POLYMARKET_API_KEY?: string;
  POLYMARKET_SECRET?: string;
  POLYMARKET_PASSPHRASE?: string;

  // 新闻 API
  NEWS_API_KEY?: string;
  CRYPTOPANIC_API_KEY?: string;

  // AI (V2)
  OPENAI_API_KEY?: string;

  // 通用
  NODE_ENV: 'development' | 'production' | 'test';
  LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error';
}

export const DEFAULT_PORTS = {
  API_PORT: 4000,
  WS_PORT: 4001,
  NEWS_SERVICE_PORT: 4002,
  COPY_TRADE_SERVICE_PORT: 4003,
};

/**
 * 从 process.env 获取环境变量，带默认值
 */
export function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key] ?? defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function getEnvNumber(key: string, defaultValue?: number): number {
  const raw = process.env[key];
  if (raw !== undefined) return parseInt(raw, 10);
  if (defaultValue !== undefined) return defaultValue;
  throw new Error(`Missing required environment variable: ${key}`);
}
