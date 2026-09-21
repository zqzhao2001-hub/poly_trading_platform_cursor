import WebSocket from 'ws';
import { POLYMARKET_WS_URL } from '@polyhub/config';
import type { DetectedTrade } from '../engine';

type TradeCallback = (trade: DetectedTrade) => void;

/**
 * WebSocket 实时交易检测器
 * 连接 Polymarket WebSocket，监听目标交易者的交易活动
 */
export class WebSocketDetector {
  private ws: WebSocket | null = null;
  private watchedTraders: Set<string> = new Set();
  private onTrade: TradeCallback;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(onTrade: TradeCallback) {
    this.onTrade = onTrade;
  }

  connect(): void {
    if (this.ws) return;

    this.ws = new WebSocket(POLYMARKET_WS_URL);

    this.ws.on('open', () => {
      console.log('[WS-Detector] Connected to Polymarket WebSocket');
      // 重新订阅所有交易者
      for (const addr of this.watchedTraders) {
        this.subscribeTrader(addr);
      }
    });

    this.ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        this.handleMessage(msg);
      } catch {
        // ignore parse errors
      }
    });

    this.ws.on('close', () => {
      console.log('[WS-Detector] Disconnected, reconnecting in 5s...');
      this.ws = null;
      this.reconnectTimer = setTimeout(() => this.connect(), 5000);
    });

    this.ws.on('error', (err) => {
      console.error('[WS-Detector] Error:', err.message);
    });
  }

  disconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  watchTrader(address: string): void {
    this.watchedTraders.add(address);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.subscribeTrader(address);
    } else if (!this.ws) {
      this.connect();
    }
  }

  unwatchTrader(address: string): void {
    this.watchedTraders.delete(address);
  }

  private subscribeTrader(address: string): void {
    // TODO: 根据 Polymarket WS 协议订阅交易者活动
    this.ws?.send(JSON.stringify({
      type: 'subscribe',
      channel: 'user',
      user: address,
    }));
  }

  private handleMessage(msg: Record<string, unknown>): void {
    // TODO: 解析 Polymarket WS 消息格式
    // 检测到交易时调用 this.onTrade(trade)
  }
}
