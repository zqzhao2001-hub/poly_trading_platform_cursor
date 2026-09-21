import WebSocket from 'ws';
import { EventEmitter } from 'events';

/**
 * Polymarket Market WebSocket 客户端
 *
 * 连接 wss://ws-subscriptions-clob.polymarket.com/ws/market
 * 订阅 token 的实时数据：订单簿、价格变动、成交
 *
 * 消息类型：
 *   book            — 完整订单簿快照（订阅时 + 成交后）
 *   price_change    — 下单/取消导致的价格变动
 *   last_trade_price — 成交事件
 *   best_bid_ask    — 最优买卖价变化（需 custom_feature_enabled）
 */

const POLY_WS_URL = 'wss://ws-subscriptions-clob.polymarket.com/ws/market';
const RECONNECT_DELAY = 3000;
const PING_INTERVAL = 30000;

// ============ 类型 ============

interface BookLevel {
  price: string;
  size: string;
}

export interface BookSnapshot {
  asset_id: string;
  market: string;
  bids: BookLevel[];
  asks: BookLevel[];
  timestamp: string;
  hash: string;
}

export interface PriceChange {
  asset_id: string;
  market: string;
  price_changes: Array<{
    price: string;
    size: string;
    side: 'BUY' | 'SELL';
    best_bid: string;
    best_ask: string;
  }>;
}

export interface LastTradePrice {
  asset_id: string;
  market: string;
  price: string;
  side: string;
  size: string;
  fee_rate_bps: string;
  timestamp: string;
}

export interface BestBidAsk {
  asset_id: string;
  market: string;
  best_bid: string;
  best_ask: string;
  spread: string;
}

type MarketEvent =
  | { event_type: 'book'; data: BookSnapshot }
  | { event_type: 'price_change'; data: PriceChange }
  | { event_type: 'last_trade_price'; data: LastTradePrice }
  | { event_type: 'best_bid_ask'; data: BestBidAsk };

// ============ 客户端 ============

export class PolymarketWs extends EventEmitter {
  private ws: WebSocket | null = null;
  private subscribedTokens = new Set<string>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private alive = false;

  constructor() {
    super();
    this.setMaxListeners(100);
  }

  /** 连接 Polymarket WebSocket */
  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    console.log('[PolyWS] Connecting to', POLY_WS_URL);
    this.ws = new WebSocket(POLY_WS_URL);

    this.ws.on('open', () => {
      console.log('[PolyWS] Connected');
      this.alive = true;
      this.startPing();

      // 重新订阅所有 token
      if (this.subscribedTokens.size > 0) {
        this.sendSubscribe([...this.subscribedTokens]);
      }
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const msg = JSON.parse(raw.toString());

        // Polymarket 返回的消息格式：顶层有 event_type 字段
        if (msg.event_type) {
          this.emit(msg.event_type, msg);
          this.emit('message', msg);
        }
      } catch {
        // 忽略非 JSON 消息（如 pong）
      }
    });

    this.ws.on('pong', () => {
      this.alive = true;
    });

    this.ws.on('close', (code: number, reason: Buffer) => {
      console.log(`[PolyWS] Disconnected: ${code} ${reason}`);
      this.stopPing();
      this.scheduleReconnect();
    });

    this.ws.on('error', (err: Error) => {
      console.error('[PolyWS] Error:', err.message);
    });
  }

  /** 断开连接 */
  disconnect(): void {
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }

  /**
   * 订阅 token 的实时数据
   * @param tokenIds — clobTokenIds（Yes/No token ID）
   */
  subscribe(tokenIds: string[]): void {
    for (const id of tokenIds) {
      this.subscribedTokens.add(id);
    }

    if (this.ws?.readyState === WebSocket.OPEN) {
      this.sendSubscribe(tokenIds);
    } else {
      this.connect();
    }
  }

  /** 取消订阅 */
  unsubscribe(tokenIds: string[]): void {
    for (const id of tokenIds) {
      this.subscribedTokens.delete(id);
    }
    // Polymarket WS 不支持取消订阅单个 token，需要断开重连
    // 如果还有其他订阅，重连后会自动重新订阅
  }

  /** 当前订阅的 token 数量 */
  get subscriptionCount(): number {
    return this.subscribedTokens.size;
  }

  // ============ 内部方法 ============

  private sendSubscribe(tokenIds: string[]): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const msg = {
      assets_ids: tokenIds,
      type: 'market',
      custom_feature_enabled: true,
    };

    this.ws.send(JSON.stringify(msg));
    console.log(`[PolyWS] Subscribed to ${tokenIds.length} tokens`);
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (!this.alive) {
        console.log('[PolyWS] Ping timeout, reconnecting...');
        this.ws?.terminate();
        return;
      }
      this.alive = false;
      this.ws?.ping();
    }, PING_INTERVAL);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, RECONNECT_DELAY);
  }
}

// 单例
export const polymarketWs = new PolymarketWs();
