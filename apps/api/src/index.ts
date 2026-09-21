import 'dotenv/config';
import dns from 'dns';
dns.setDefaultResultOrder('ipv4first');

process.on('unhandledRejection', (err) => {
  console.error('[Process] Unhandled rejection:', err);
});

process.on('uncaughtException', (err) => {
  console.error('[Process] Uncaught exception:', err);
});

process.on('exit', (code) => {
  console.error('[Process] EXIT with code:', code);
  console.trace('[Process] Exit trace');
});

process.on('SIGTERM', () => console.error('[Process] SIGTERM'));
process.on('SIGINT', () => console.error('[Process] SIGINT'));

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { DEFAULT_PORTS, getEnvNumber } from '@polyhub/config';
import { marketRouter } from './routes/market';
import { tradeRouter } from './routes/trade';
import { newsRouter } from './routes/news';
import { copyTradeRouter } from './routes/copy-trade';
import { leaderboardRouter } from './routes/leaderboard';
import { errorHandler } from './middleware/error-handler';
import { polymarketWs } from './services/polymarket-ws';
import { userWs } from './services/user-ws';
import { newsPusher } from './services/news-pusher';

const app = express();
const server = createServer(app);
const PORT = getEnvNumber('API_PORT', DEFAULT_PORTS.API_PORT);

// ============ HTTP 中间件 ============

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// 健康检查
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    ws_subscriptions: polymarketWs.subscriptionCount,
  });
});

// ============ HTTP 路由 ============

app.use('/api/v1/markets', marketRouter);
app.use('/api/v1/trade', tradeRouter);
app.use('/api/v1/news', newsRouter);
app.use('/api/v1/copy-trade', copyTradeRouter);
app.use('/api/v1/leaderboard', leaderboardRouter);

app.use(errorHandler);

// ============ WebSocket 网关 ============
//
// 前端连接 ws://localhost:4000/ws
// 发送: { action: "subscribe", tokens: ["tokenId1", "tokenId2"] }
// 接收: Polymarket 实时数据（book / price_change / last_trade_price / best_bid_ask）
//

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (client: WebSocket) => {
  console.log('[WS Gateway] Client connected');

  // 转发 Polymarket 实时数据给前端
  const forwardMarket = (msg: unknown) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(msg));
    }
  };
  const forwardUser = (msg: unknown) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(msg));
    }
  };
  const forwardNews = (items: unknown) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ event_type: 'news', data: items }));
    }
  };

  polymarketWs.on('message', forwardMarket);
  userWs.on('message', forwardUser);
  newsPusher.on('news', forwardNews);

  // 处理前端发来的订阅请求
  client.on('message', (raw: Buffer) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.action === 'subscribe' && Array.isArray(msg.tokens)) {
        polymarketWs.subscribe(msg.tokens);
        client.send(JSON.stringify({
          event: 'subscribed',
          tokens: msg.tokens,
          timestamp: Date.now(),
        }));
      }
    } catch {
      // 忽略无效消息
    }
  });

  client.on('close', () => {
    console.log('[WS Gateway] Client disconnected');
    polymarketWs.removeListener('message', forwardMarket);
    userWs.removeListener('message', forwardUser);
    newsPusher.removeListener('news', forwardNews);
  });
});

// ============ 启动 ============

server.listen(PORT, () => {
  console.log(`[API] Server running on port ${PORT} (HTTP + WS)`);

  // Polymarket WebSocket
  polymarketWs.connect();

  // 启动新闻实时推送（每 60 秒检查新文章）
  newsPusher.start();
});

export default app;
