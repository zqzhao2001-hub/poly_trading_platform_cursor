import WebSocket from 'ws';
import { EventEmitter } from 'events';

/**
 * Polymarket User WebSocket 客户端
 *
 * 连接 wss://ws-subscriptions-clob.polymarket.com/ws/user
 * 需要 L2 认证（API Key）
 *
 * 消息类型：
 *   order_update    — 订单状态变化（filled / partially_filled / cancelled）
 *   position_update — 持仓变化
 *   trade           — 成交通知
 */

const POLY_USER_WS = 'wss://ws-subscriptions-clob.polymarket.com/ws/user';
const RECONNECT_DELAY = 5000;
const PING_INTERVAL = 30000;

// ============ 类型 ============

interface ApiCredentials {
  key: string;
  secret: string;
  passphrase: string;
}

export interface OrderUpdate {
  asset_id: string;
  order_id: string;
  type: string;           // 'LIMIT'
  side: 'BUY' | 'SELL';
  status: string;         // 'MATCHED' | 'LIVE' | 'CANCELLED'
  original_size: string;
  size_matched: string;
  price: string;
  associate_trades: Array<{
    trade_id: string;
    price: string;
    size: string;
    fee: string;
    side: string;
    timestamp: string;
  }>;
  timestamp: string;
}

export interface TradeNotification {
  asset_id: string;
  trade_id: string;
  side: 'BUY' | 'SELL';
  price: string;
  size: string;
  fee: string;
  timestamp: string;
  order_id: string;
  market: string;
}

// ============ 客户端 ============

export class UserWs extends EventEmitter {
  private ws: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private alive = false;
  private _connected = false;
  private creds: ApiCredentials | null = null;

  constructor() {
    super();
    this.setMaxListeners(50);
  }

  get connected(): boolean {
    return this._connected;
  }

  /**
   * 连接 User WebSocket
   * @param creds — 从 polymarket-client 的 createOrDeriveApiKey() 获取的凭证
   */
  connect(creds: ApiCredentials): void {
    if (this.ws?.readyState === WebSocket.OPEN) return;

    this.creds = creds;

    console.log('[UserWS] Connecting...');

    // User WS 需要在 URL 中传递认证信息
    const url = `${POLY_USER_WS}?apiKey=${creds.key}&secret=${creds.secret}&passphrase=${creds.passphrase}`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[UserWS] Connected');
      this._connected = true;
      this.alive = true;
      this.startPing();

      // 订阅用户频道
      this.ws?.send(JSON.stringify({ type: 'user' }));
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.event_type) {
          this.emit(msg.event_type, msg);
          this.emit('message', msg);
        }
      } catch {
        // 忽略非 JSON
      }
    });

    this.ws.on('pong', () => {
      this.alive = true;
    });

    this.ws.on('close', (code: number, reason: Buffer) => {
      console.log(`[UserWS] Disconnected: ${code} ${reason}`);
      this._connected = false;
      this.stopPing();
      this.scheduleReconnect();
    });

    this.ws.on('error', (err: Error) => {
      console.error('[UserWS] Error:', err.message);
    });
  }

  disconnect(): void {
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this._connected = false;
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (!this.alive) {
        console.log('[UserWS] Ping timeout, reconnecting...');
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
    if (!this.creds) return;
    const creds = this.creds;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect(creds);
    }, RECONNECT_DELAY);
  }
}

export const userWs = new UserWs();
