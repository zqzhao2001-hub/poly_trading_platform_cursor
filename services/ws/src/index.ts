import { WebSocketServer } from 'ws';
import { DEFAULT_PORTS, getEnvNumber } from '@polyhub/config';
import { ChannelManager } from './channels';

const PORT = getEnvNumber('WS_PORT', DEFAULT_PORTS.WS_PORT);

const wss = new WebSocketServer({ port: PORT });
const channels = new ChannelManager();

wss.on('connection', (ws) => {
  console.log('[WS] Client connected');

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      
      switch (msg.action) {
        case 'subscribe':
          channels.subscribe(ws, msg.channel);
          ws.send(JSON.stringify({ event: 'subscribed', channel: msg.channel }));
          break;
        case 'unsubscribe':
          channels.unsubscribe(ws, msg.channel);
          ws.send(JSON.stringify({ event: 'unsubscribed', channel: msg.channel }));
          break;
        case 'chat':
          if (msg.channel && msg.text) {
            const chatMsg = {
              id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
              user: msg.user || 'Anonymous',
              text: msg.text,
              ts: Date.now(),
            };
            channels.broadcast(msg.channel, 'chat:message', chatMsg);
          }
          break;
        default:
          ws.send(JSON.stringify({ event: 'error', error: 'Unknown action' }));
      }
    } catch {
      ws.send(JSON.stringify({ event: 'error', error: 'Invalid message format' }));
    }
  });

  ws.on('close', () => {
    channels.removeClient(ws);
    console.log('[WS] Client disconnected');
  });
});

console.log(`[WS] WebSocket server running on port ${PORT}`);

export { channels };
