import { Router } from 'express';
import type { ApiResponse, Order, Position, TradeRecord, PaginatedResponse } from '@polyhub/types';
import {
  getOrCreateClient,
  placeOrder,
  placeMarketOrder,
  cancelOrder as cancelClobOrder,
  getOpenOrders as getClobOpenOrders,
  getTrades as getClobTrades,
  Side,
  OrderType,
} from '../services/polymarket-client';

export const tradeRouter = Router();

// 下单（限价单）
tradeRouter.post('/order', async (req, res, next) => {
  try {
    const { private_key, token_id, price, size, side, tick_size, neg_risk } = req.body;

    if (!private_key || !token_id || !size || !side) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Missing required fields: private_key, token_id, size, side',
        timestamp: Date.now(),
      });
    }

    const client = await getOrCreateClient(private_key);

    const result = await placeOrder(client, {
      tokenID: token_id,
      price: parseFloat(price),
      size: parseFloat(size),
      side: side === 'BUY' ? Side.BUY : Side.SELL,
      tickSize: tick_size ?? '0.01',
      negRisk: neg_risk ?? false,
      orderType: OrderType.GTC,
    });

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 下市价单 (FOK)
tradeRouter.post('/market-order', async (req, res, next) => {
  try {
    const { private_key, token_id, amount, side, tick_size, neg_risk } = req.body;

    if (!private_key || !token_id || !amount || !side) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Missing required fields: private_key, token_id, amount, side',
        timestamp: Date.now(),
      });
    }

    const client = await getOrCreateClient(private_key);

    const result = await placeMarketOrder(client, {
      tokenID: token_id,
      amount: parseFloat(amount),
      side: side === 'BUY' ? Side.BUY : Side.SELL,
      tickSize: tick_size ?? '0.01',
      negRisk: neg_risk ?? false,
    });

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 取消订单
tradeRouter.delete('/order/:id', async (req, res, next) => {
  try {
    const { private_key } = req.body;
    const { id } = req.params;

    if (!private_key) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Missing required field: private_key',
        timestamp: Date.now(),
      });
    }

    const client = await getOrCreateClient(private_key);
    const result = await cancelClobOrder(client, id);

    const response: ApiResponse<typeof result> = {
      success: true,
      data: result,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取当前挂单
tradeRouter.get('/orders', async (req, res, next) => {
  try {
    const { private_key } = req.query as Record<string, string>;

    if (!private_key) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Missing required query: private_key',
        timestamp: Date.now(),
      });
    }

    const client = await getOrCreateClient(private_key);
    const orders = await getClobOpenOrders(client);

    const response: ApiResponse<typeof orders> = {
      success: true,
      data: orders,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取交易历史
tradeRouter.get('/history', async (req, res, next) => {
  try {
    const { private_key } = req.query as Record<string, string>;

    if (!private_key) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Missing required query: private_key',
        timestamp: Date.now(),
      });
    }

    const client = await getOrCreateClient(private_key);
    const trades = await getClobTrades(client);

    const response: ApiResponse<typeof trades> = {
      success: true,
      data: trades,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 获取持仓（通过 Data API）
tradeRouter.get('/positions', async (req, res, next) => {
  try {
    const { address } = req.query as Record<string, string>;

    if (!address) {
      return res.status(400).json({
        success: false,
        data: null,
        error: 'Missing required query: address',
        timestamp: Date.now(),
      });
    }

    // 从 Polymarket Data API 获取持仓
    const dataRes = await fetch(
      `https://data-api.polymarket.com/positions?user=${address}`,
    );
    const positions = dataRes.ok ? await dataRes.json() : [];

    const response: ApiResponse<typeof positions> = {
      success: true,
      data: positions,
      timestamp: Date.now(),
    };
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// 费用预估
tradeRouter.get('/fee-estimate', async (req, res) => {
  const { size, price, category } = req.query as Record<string, string>;

  if (!size || !price) {
    return res.status(400).json({
      success: false,
      data: null,
      error: 'Missing required query: size, price',
      timestamp: Date.now(),
    });
  }

  const { calculateTakerFee, getFeeRate, isFeeFree } = await import('../services/fees');
  const cat = category ?? 'other';
  const fee = calculateTakerFee(parseFloat(size), parseFloat(price), cat);

  res.json({
    success: true,
    data: {
      fee,
      fee_rate: getFeeRate(cat),
      fee_free: isFeeFree(cat),
      category: cat,
    },
    timestamp: Date.now(),
  });
});
