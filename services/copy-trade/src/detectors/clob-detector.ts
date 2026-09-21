import { POLYMARKET_CLOB_URL, COPY_TRADE_DEFAULTS } from '@polyhub/config';
import type { DetectedTrade } from '../engine';

type TradeCallback = (trade: DetectedTrade) => void;

/**
 * CLOB API 轮询检测器
 * 每 1.5 秒轮询 Polymarket CLOB API 检测目标交易者的新交易
 */
export class ClobApiDetector {
  private watchedTraders: Set<string> = new Set();
  private onTrade: TradeCallback;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastChecked: Map<string, number> = new Map();

  constructor(onTrade: TradeCallback) {
    this.onTrade = onTrade;
  }

  start(): void {
    if (this.pollTimer) return;
    
    this.pollTimer = setInterval(() => {
      this.pollAll();
    }, 1500); // 1.5 秒轮询

    console.log('[CLOB-Detector] Started polling');
  }

  stop(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  watchTrader(address: string): void {
    this.watchedTraders.add(address);
    this.lastChecked.set(address, Date.now());
    if (!this.pollTimer) this.start();
  }

  unwatchTrader(address: string): void {
    this.watchedTraders.delete(address);
    this.lastChecked.delete(address);
    if (this.watchedTraders.size === 0) this.stop();
  }

  private async pollAll(): Promise<void> {
    for (const address of this.watchedTraders) {
      try {
        await this.pollTrader(address);
      } catch (err) {
        console.error(`[CLOB-Detector] Error polling ${address}:`, err);
      }
    }
  }

  private async pollTrader(address: string): Promise<void> {
    const since = this.lastChecked.get(address) ?? Date.now();
    
    // TODO: 调用 Polymarket CLOB API 获取交易者最近的交易
    // const url = `${POLYMARKET_CLOB_URL}/trades?maker=${address}&after=${since}`;
    // const res = await fetch(url);
    // const trades = await res.json();

    this.lastChecked.set(address, Date.now());
  }
}
