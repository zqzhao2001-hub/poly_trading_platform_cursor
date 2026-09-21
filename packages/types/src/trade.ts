// 订单方向
export type OrderSide = 'BUY' | 'SELL';

// 订单类型
export type OrderType = 'LIMIT' | 'MARKET' | 'FOK';

// 订单状态
export type OrderStatus = 'pending' | 'open' | 'filled' | 'partial' | 'cancelled' | 'expired';

// 下单请求
export interface PlaceOrderRequest {
  market_id: string;
  token_id: string;
  side: OrderSide;
  type: OrderType;
  price?: number;       // 限价单必填
  size: number;         // 份额数量
  slippage?: number;    // 滑点容忍度 (0-1)
}

// 订单
export interface Order {
  id: string;
  market_id: string;
  token_id: string;
  side: OrderSide;
  type: OrderType;
  price: number;
  size: number;
  filled_size: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

// 持仓
export interface Position {
  market_id: string;
  token_id: string;
  outcome: string;
  size: number;
  avg_price: number;
  current_price: number;
  unrealized_pnl: number;
  realized_pnl: number;
}

// 交易记录
export interface TradeRecord {
  id: string;
  market_id: string;
  token_id: string;
  side: OrderSide;
  price: number;
  size: number;
  fee: number;
  timestamp: string;
}
