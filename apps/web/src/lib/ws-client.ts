const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:4000/ws';

type MessageHandler = (data: unknown) => void;

/**
 * WebSocket 客户端 - 实时数据订阅
 *
 * 连接后端 WebSocket 网关，接收：
 *   - Polymarket 市场数据（book / price_change / last_trade_price / best_bid_ask）
 *   - 用户订单/持仓变化（order_update / trade）
 *   - 新闻实时推送（news）
 *
 * 用法：
 *   wsClient.connect();
 *   const unsub = wsClient.on('news', (data) => { ... });
 *   wsClient.subscribeTokens(['tokenId1', 'tokenId2']);
 *   unsub(); // 取消监听
 */
class WsClient {
  private ws: WebSocket | null = null;
  private handlers = new Map<string, Set<MessageHandler>>();
  private subscribedTokens = new Set<string>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private _connected = false;

  get connected(): boolean {
    return this._connected;
  }

  connect(): void {
    if (typeof window === 'undefined') return; // SSR guard
    if (this.ws?.readyState === WebSocket.OPEN) return;

    this.ws = new WebSocket(WS_URL);

    this.ws.onopen = () => {
      console.log('[WS] Connected');
      this._connected = true;

      // 重新订阅 token
      if (this.subscribedTokens.size > 0) {
        this.send({ action: 'subscribe', tokens: [...this.subscribedTokens] });
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        // 后端转发的消息格式：{ event_type: 'xxx', data: ... } 或 { event: 'xxx', ... }
        const eventType = msg.event_type ?? msg.event;
        if (!eventType) return;

        const handlers = this.handlers.get(eventType);
        if (handlers) {
          for (const handler of handlers) {
            handler(msg.data ?? msg);
          }
        }

        // 通配符 '*' 监听所有消息
        const allHandlers = this.handlers.get('*');
        if (allHandlers) {
          for (const handler of allHandlers) {
            handler(msg);
          }
        }
      } catch {
        // ignore
      }
    };

    this.ws.onclose = () => {
      console.log('[WS] Disconnected, reconnecting in 3s...');
      this._connected = false;
      this.reconnectTimer = setTimeout(() => this.connect(), 3000);
    };

    this.ws.onerror = () => {
      // onclose 会自动触发重连
    };
  }

  disconnect(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
    this._connected = false;
  }

  /**
   * 订阅 Polymarket token 的实时数据（订单簿、价格、成交）
   */
  subscribeTokens(tokenIds: string[]): void {
    for (const id of tokenIds) {
      this.subscribedTokens.add(id);
    }
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.send({ action: 'subscribe', tokens: tokenIds });
    } else {
      this.connect();
    }
  }

  /**
   * 监听事件
   *
   * 事件类型：
   *   'book'             — 订单簿快照
   *   'price_change'     — 价格变动
   *   'last_trade_price' — 成交
   *   'best_bid_ask'     — 最优买卖价
   *   'order_update'     — 用户订单状态变化
   *   'trade'            — 用户成交通知
   *   'news'             — 新闻推送
   *   '*'                — 所有消息
   *
   * @returns 取消监听函数
   */
  on(event: string, handler: MessageHandler): () => void {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);

    return () => {
      this.handlers.get(event)?.delete(handler);
    };
  }

  private send(data: unknown): void {
    this.ws?.send(JSON.stringify(data));
  }
}

// 单例
export const wsClient = new WsClient();
