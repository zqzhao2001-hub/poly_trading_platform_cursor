import { Router } from 'express';
import type { ApiResponse, CopyTradeConfig, CopyTradeExecution, CopyTradePnL } from '@polyhub/types';

export const copyTradeRouter = Router();

// ============ Mock 数据 ============
const MOCK_CONFIGS: CopyTradeConfig[] = [
  {
    id: 'cfg-001',
    user_address: '0xMyWallet...',
    trader_address: '0x1a2B3c4D5e6F7890AbCdEf1234567890aBcDeF01',
    amount_mode: 'fixed',
    fixed_amount: 50,
    max_per_trade: 200,
    take_profit: 500,
    slippage_tolerance: 0.08,
    auto_execute: true,
    status: 'active',
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
  {
    id: 'cfg-002',
    user_address: '0xMyWallet...',
    trader_address: '0x2B3c4D5e6F7890AbCdEf1234567890aBcDeF0123',
    amount_mode: 'mirror',
    max_per_trade: 500,
    slippage_tolerance: 0.08,
    auto_execute: true,
    status: 'active',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    id: 'cfg-003',
    user_address: '0xMyWallet...',
    trader_address: '0x6F7890AbCdEf1234567890aBcDeF012345678901',
    amount_mode: 'percentage',
    percentage: 10,
    max_per_trade: 300,
    slippage_tolerance: 0.05,
    auto_execute: false,
    status: 'paused',
    created_at: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
];

const MOCK_EXECUTIONS: CopyTradeExecution[] = [
  {
    id: 'exec-001',
    config_id: 'cfg-001',
    original_trade: { trader_address: '0x1a2B...eF01', market_id: '573655', token_id: 'tk-1', side: 'buy', price: 0.014, size: 5000 },
    executed_trade: { order_id: 'ord-001', price: 0.015, size: 50, status: 'filled' },
    detection_source: 'websocket',
    detection_latency_ms: 1200,
    status: 'executed',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'exec-002',
    config_id: 'cfg-001',
    original_trade: { trader_address: '0x1a2B...eF01', market_id: '891234', token_id: 'tk-2', side: 'sell', price: 0.998, size: 12000 },
    executed_trade: { order_id: 'ord-002', price: 0.995, size: 50, status: 'filled' },
    detection_source: 'clob_api',
    detection_latency_ms: 1800,
    status: 'executed',
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'exec-003',
    config_id: 'cfg-002',
    original_trade: { trader_address: '0x2B3c...0123', market_id: '456789', token_id: 'tk-3', side: 'buy', price: 0.52, size: 800 },
    executed_trade: { order_id: 'ord-003', price: 0.53, size: 800, status: 'filled' },
    detection_source: 'data_api',
    detection_latency_ms: 2100,
    status: 'executed',
    created_at: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    id: 'exec-004',
    config_id: 'cfg-001',
    original_trade: { trader_address: '0x1a2B...eF01', market_id: '112233', token_id: 'tk-4', side: 'buy', price: 0.07, size: 3000 },
    executed_trade: { order_id: '', price: 0, size: 0, status: 'failed' },
    detection_source: 'websocket',
    detection_latency_ms: 900,
    status: 'failed',
    skip_reason: 'Dead orderbook — cached and skipped',
    created_at: new Date(Date.now() - 28800000).toISOString(),
  },
];

const MOCK_PNL: CopyTradePnL[] = [
  { config_id: 'cfg-001', trader_address: '0x1a2B3c4D5e6F7890AbCdEf1234567890aBcDeF01', total_invested: 2450, current_value: 3120, realized_pnl: 420, unrealized_pnl: 250, total_pnl: 670, total_trades: 48, successful_trades: 35, failed_trades: 3 },
  { config_id: 'cfg-002', trader_address: '0x2B3c4D5e6F7890AbCdEf1234567890aBcDeF0123', total_invested: 5800, current_value: 6430, realized_pnl: 310, unrealized_pnl: 320, total_pnl: 630, total_trades: 32, successful_trades: 22, failed_trades: 2 },
  { config_id: 'cfg-003', trader_address: '0x6F7890AbCdEf1234567890aBcDeF012345678901', total_invested: 1200, current_value: 1050, realized_pnl: -80, unrealized_pnl: -70, total_pnl: -150, total_trades: 15, successful_trades: 8, failed_trades: 4 },
];

// ============ Routes ============

// 创建跟单配置
copyTradeRouter.post('/config', async (_req, res) => {
  res.status(501).json({ success: false, data: null, error: 'Not implemented', timestamp: Date.now() });
});

// 获取我的跟单配置列表
copyTradeRouter.get('/configs', async (_req, res) => {
  res.json({ success: true, data: MOCK_CONFIGS, timestamp: Date.now() });
});

// 获取跟单执行记录
copyTradeRouter.get('/executions', async (_req, res) => {
  res.json({ success: true, data: MOCK_EXECUTIONS, timestamp: Date.now() });
});

// 获取跟单盈亏
copyTradeRouter.get('/pnl', async (_req, res) => {
  res.json({ success: true, data: MOCK_PNL, timestamp: Date.now() });
});

// 更新跟单配置
copyTradeRouter.put('/config/:id', async (_req, res) => {
  res.status(501).json({ success: false, data: null, error: 'Not implemented', timestamp: Date.now() });
});

// 删除跟单配置
copyTradeRouter.delete('/config/:id', async (_req, res) => {
  res.status(501).json({ success: false, data: null, error: 'Not implemented', timestamp: Date.now() });
});
