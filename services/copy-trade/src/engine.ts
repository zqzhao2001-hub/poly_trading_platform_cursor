import type { CopyTradeConfig, CopyTradeExecution } from '@polyhub/types';
import { COPY_TRADE_DEFAULTS } from '@polyhub/config';
import { WebSocketDetector } from './detectors/ws-detector';
import { ClobApiDetector } from './detectors/clob-detector';
import { TradeExecutor } from './executor';

export interface DetectedTrade {
  trader_address: string;
  market_id: string;
  token_id: string;
  side: 'BUY' | 'SELL';
  price: number;
  size: number;
  timestamp: number;
  source: 'websocket' | 'clob_api' | 'data_api';
}

/**
 * 跟单引擎 - 核心调度器
 * 
 * 职责:
 * 1. 管理跟单配置
 * 2. 协调多个检测源
 * 3. 去重 + 过滤
 * 4. 调度执行
 */
export class CopyTradeEngine {
  private configs: Map<string, CopyTradeConfig> = new Map();
  private wsDetector: WebSocketDetector;
  private clobDetector: ClobApiDetector;
  private executor: TradeExecutor;
  private processedTrades: Set<string> = new Set();
  private running = false;

  constructor() {
    this.wsDetector = new WebSocketDetector(this.onTradeDetected.bind(this));
    this.clobDetector = new ClobApiDetector(this.onTradeDetected.bind(this));
    this.executor = new TradeExecutor();
  }

  async start(): Promise<void> {
    this.running = true;
    console.log('[Engine] Copy trade engine started');
  }

  async stop(): Promise<void> {
    this.running = false;
    this.wsDetector.disconnect();
    this.clobDetector.stop();
    console.log('[Engine] Copy trade engine stopped');
  }

  /**
   * 添加跟单配置
   */
  addConfig(config: CopyTradeConfig): void {
    this.configs.set(config.id, config);
    
    // 为该交易者启动检测
    this.wsDetector.watchTrader(config.trader_address);
    this.clobDetector.watchTrader(config.trader_address);
    
    console.log(`[Engine] Watching trader ${config.trader_address}`);
  }

  /**
   * 移除跟单配置
   */
  removeConfig(configId: string): void {
    const config = this.configs.get(configId);
    if (config) {
      this.configs.delete(configId);
      // 检查是否还有其他配置关注同一交易者
      const stillWatching = Array.from(this.configs.values())
        .some(c => c.trader_address === config.trader_address);
      if (!stillWatching) {
        this.wsDetector.unwatchTrader(config.trader_address);
        this.clobDetector.unwatchTrader(config.trader_address);
      }
    }
  }

  /**
   * 交易检测回调
   */
  private async onTradeDetected(trade: DetectedTrade): Promise<void> {
    if (!this.running) return;

    // 去重
    const tradeKey = `${trade.trader_address}-${trade.market_id}-${trade.token_id}-${trade.side}-${trade.timestamp}`;
    if (this.processedTrades.has(tradeKey)) return;
    this.processedTrades.add(tradeKey);

    // 交易年龄过滤
    const age = (Date.now() - trade.timestamp) / 1000;
    if (age > COPY_TRADE_DEFAULTS.max_trade_age_seconds) {
      console.log(`[Engine] Skipping stale trade (age: ${age.toFixed(1)}s)`);
      return;
    }

    // 找到关注该交易者的所有配置
    const matchedConfigs = Array.from(this.configs.values())
      .filter(c => c.trader_address === trade.trader_address && c.status === 'active');

    for (const config of matchedConfigs) {
      await this.executeCopy(config, trade);
    }
  }

  /**
   * 执行跟单
   */
  private async executeCopy(config: CopyTradeConfig, trade: DetectedTrade): Promise<void> {
    const size = this.calculateSize(config, trade);
    
    console.log(`[Engine] Executing copy: ${trade.side} ${size} on ${trade.market_id}`);

    const execution: CopyTradeExecution = {
      id: `exec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      config_id: config.id,
      original_trade: {
        trader_address: trade.trader_address,
        market_id: trade.market_id,
        token_id: trade.token_id,
        side: trade.side,
        price: trade.price,
        size: trade.size,
      },
      detection_source: trade.source,
      detection_latency_ms: Date.now() - trade.timestamp,
      status: 'executing',
      created_at: new Date().toISOString(),
    };

    try {
      const result = await this.executor.execute({
        market_id: trade.market_id,
        token_id: trade.token_id,
        side: trade.side,
        type: 'FOK',
        size,
        slippage: config.slippage_tolerance,
      });

      execution.executed_trade = result;
      execution.status = 'executed';
      console.log(`[Engine] Copy executed: ${result.order_id}`);
    } catch (err) {
      execution.status = 'failed';
      console.error(`[Engine] Copy failed:`, err);
      
      // 智能重试
      if (COPY_TRADE_DEFAULTS.retry_attempts > 0) {
        console.log('[Engine] Retrying...');
        // TODO: 实现重试队列
      }
    }

    // TODO: 保存执行记录到数据库
  }

  /**
   * 根据配置计算跟单数量
   */
  private calculateSize(config: CopyTradeConfig, trade: DetectedTrade): number {
    switch (config.amount_mode) {
      case 'fixed':
        return config.fixed_amount ?? trade.size;
      case 'mirror':
        return trade.size;
      case 'percentage':
        return trade.size * (config.percentage ?? 100) / 100;
      default:
        return trade.size;
    }
  }
}
