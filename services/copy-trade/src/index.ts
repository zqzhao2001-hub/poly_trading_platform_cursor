import { CopyTradeEngine } from './engine';
import { DEFAULT_PORTS, getEnvNumber } from '@polyhub/config';

const PORT = getEnvNumber('COPY_TRADE_SERVICE_PORT', DEFAULT_PORTS.COPY_TRADE_SERVICE_PORT);

async function startCopyTradeService() {
  console.log('[CopyTrade] Starting copy trade engine...');
  
  const engine = new CopyTradeEngine();
  await engine.start();

  console.log(`[CopyTrade] Service running on port ${PORT}`);

  // 优雅关闭
  process.on('SIGINT', async () => {
    console.log('[CopyTrade] Shutting down...');
    await engine.stop();
    process.exit(0);
  });
}

startCopyTradeService();
