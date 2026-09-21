// 跟单金额模式
export type CopyAmountMode = 'fixed' | 'mirror' | 'percentage';

// 跟单状态
export type CopyStatus = 'active' | 'paused' | 'stopped';

// 交易者统计
export interface TraderStats {
  address: string;
  display_name?: string;
  total_trades: number;
  win_rate: number;
  total_pnl: number;
  roi: number;
  avg_trade_size: number;
  active_positions: number;
  last_trade_at: string;
  volume_30d: number;
}

// 跟单配置
export interface CopyTradeConfig {
  id: string;
  user_address: string;
  trader_address: string;
  amount_mode: CopyAmountMode;
  fixed_amount?: number;       // fixed 模式的金额
  percentage?: number;         // percentage 模式的百分比 (0-100)
  max_per_trade?: number;      // 单笔最大金额
  take_profit?: number;        // 止盈金额
  slippage_tolerance: number;  // 滑点容忍度 (默认 0.08)
  auto_execute: boolean;
  status: CopyStatus;
  created_at: string;
}

// 跟单执行记录
export interface CopyTradeExecution {
  id: string;
  config_id: string;
  original_trade: {
    trader_address: string;
    market_id: string;
    token_id: string;
    side: string;
    price: number;
    size: number;
  };
  executed_trade?: {
    order_id: string;
    price: number;
    size: number;
    status: string;
  };
  detection_source: 'websocket' | 'clob_api' | 'data_api';
  detection_latency_ms: number;
  status: 'detected' | 'executing' | 'executed' | 'failed' | 'skipped';
  skip_reason?: string;
  created_at: string;
}

// 跟单 P&L
export interface CopyTradePnL {
  config_id: string;
  trader_address: string;
  total_invested: number;
  current_value: number;
  realized_pnl: number;
  unrealized_pnl: number;
  total_pnl: number;
  total_trades: number;
  successful_trades: number;
  failed_trades: number;
}
