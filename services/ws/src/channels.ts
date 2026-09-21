import { WebSocket } from 'ws';
import type { WsMessage } from '@polyhub/types';

/**
 * WebSocket 频道管理器
 * 
 * 支持的频道:
 * - news:all          全部新闻
 * - news:{category}   分类新闻
 * - market:{id}       市场实时数据
 * - orderbook:{id}    订单簿更新
 * - trades:{address}  交易者动态（跟单用）
 * - copytrade:{id}    跟单执行状态
 */
export class ChannelManager {
  private subscriptions = new Map<string, Set<WebSocket>>();
  private clientChannels = new Map<WebSocket, Set<string>>();

  subscribe(ws: WebSocket, channel: string): void {
    // 添加到频道
    if (!this.subscriptions.has(channel)) {
      this.subscriptions.set(channel, new Set());
    }
    this.subscriptions.get(channel)!.add(ws);

    // 记录客户端订阅
    if (!this.clientChannels.has(ws)) {
      this.clientChannels.set(ws, new Set());
    }
    this.clientChannels.get(ws)!.add(channel);
  }

  unsubscribe(ws: WebSocket, channel: string): void {
    this.subscriptions.get(channel)?.delete(ws);
    this.clientChannels.get(ws)?.delete(channel);
  }

  removeClient(ws: WebSocket): void {
    const channels = this.clientChannels.get(ws);
    if (channels) {
      for (const channel of channels) {
        this.subscriptions.get(channel)?.delete(ws);
      }
    }
    this.clientChannels.delete(ws);
  }

  /**
   * 向频道广播消息
   */
  broadcast<T>(channel: string, event: string, data: T): void {
    const clients = this.subscriptions.get(channel);
    if (!clients) return;

    const message: WsMessage<T> = {
      event,
      data,
      timestamp: Date.now(),
    };
    const payload = JSON.stringify(message);

    for (const ws of clients) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  /**
   * 获取频道订阅数
   */
  getSubscriberCount(channel: string): number {
    return this.subscriptions.get(channel)?.size ?? 0;
  }

  /**
   * 获取所有活跃频道
   */
  getActiveChannels(): string[] {
    return Array.from(this.subscriptions.entries())
      .filter(([, clients]) => clients.size > 0)
      .map(([channel]) => channel);
  }
}
