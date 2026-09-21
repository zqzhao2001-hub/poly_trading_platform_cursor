'use client';

import { useEffect, useRef } from 'react';
import { wsClient } from '@/lib/ws-client';

/**
 * Hook: 订阅 WebSocket 事件
 */
export function useWsChannel(channel: string, onMessage: (data: unknown) => void) {
  const callbackRef = useRef(onMessage);
  callbackRef.current = onMessage;

  useEffect(() => {
    wsClient.connect();
    const unsub = wsClient.on(channel, (data) => callbackRef.current(data));

    return () => {
      unsub();
    };
  }, [channel]);
}

/**
 * Hook: 订阅实时新闻
 */
export function useRealtimeNews(onNews: (data: unknown) => void) {
  useWsChannel('news', onNews);
}

/**
 * Hook: 订阅市场实时数据（订单簿、价格变动、成交）
 */
export function useMarketRealtime(tokenIds: string[], onUpdate: (data: unknown) => void) {
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;

  useEffect(() => {
    if (!tokenIds.length) return;

    wsClient.connect();
    wsClient.subscribeTokens(tokenIds);

    const unsubBook = wsClient.on('book', (data) => callbackRef.current(data));
    const unsubPrice = wsClient.on('price_change', (data) => callbackRef.current(data));
    const unsubTrade = wsClient.on('last_trade_price', (data) => callbackRef.current(data));

    return () => {
      unsubBook();
      unsubPrice();
      unsubTrade();
    };
  }, [tokenIds.join(',')]);
}
