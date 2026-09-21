import { Router } from 'express';
import type { ApiResponse, TraderStats, PaginatedResponse } from '@polyhub/types';

export const leaderboardRouter = Router();

const DATA_API = 'https://data-api.polymarket.com';

// 缓存排行榜数据 120 秒
let leaderboardCache: { data: any[]; time: number; key: string } = { data: [], time: 0, key: '' };

// ============ Mock 数据（Data API 不可用时的 fallback）============
const MOCK_TRADERS: TraderStats[] = [
  { address: '0x1a2B3c4D5e6F7890AbCdEf1234567890aBcDeF01', display_name: 'GCRClassic', total_trades: 4821, win_rate: 0.73, total_pnl: 2847291, roi: 3.42, avg_trade_size: 12500, active_positions: 34, last_trade_at: new Date(Date.now() - 120000).toISOString(), volume_30d: 18420000 },
  { address: '0x2B3c4D5e6F7890AbCdEf1234567890aBcDeF0123', display_name: 'Theo4', total_trades: 3156, win_rate: 0.68, total_pnl: 1923847, roi: 2.87, avg_trade_size: 8900, active_positions: 28, last_trade_at: new Date(Date.now() - 300000).toISOString(), volume_30d: 12350000 },
  { address: '0x3c4D5e6F7890AbCdEf1234567890aBcDeF012345', display_name: 'Domer', total_trades: 5432, win_rate: 0.71, total_pnl: 1456723, roi: 2.15, avg_trade_size: 6200, active_positions: 42, last_trade_at: new Date(Date.now() - 60000).toISOString(), volume_30d: 9870000 },
  { address: '0x4D5e6F7890AbCdEf1234567890aBcDeF01234567', display_name: 'SilverBullet', total_trades: 2789, win_rate: 0.76, total_pnl: 1102456, roi: 4.21, avg_trade_size: 15300, active_positions: 19, last_trade_at: new Date(Date.now() - 900000).toISOString(), volume_30d: 7650000 },
  { address: '0x5e6F7890AbCdEf1234567890aBcDeF0123456789', display_name: 'PolyWhale', total_trades: 8921, win_rate: 0.62, total_pnl: 987654, roi: 1.89, avg_trade_size: 4500, active_positions: 67, last_trade_at: new Date(Date.now() - 45000).toISOString(), volume_30d: 15200000 },
  { address: '0x6F7890AbCdEf1234567890aBcDeF012345678901', display_name: 'PredictoorAI', total_trades: 1567, win_rate: 0.81, total_pnl: 876543, roi: 5.67, avg_trade_size: 22000, active_positions: 12, last_trade_at: new Date(Date.now() - 180000).toISOString(), volume_30d: 6430000 },
  { address: '0x7890AbCdEf1234567890aBcDeF01234567890123', display_name: 'MrBigShort', total_trades: 3421, win_rate: 0.65, total_pnl: 654321, roi: 2.34, avg_trade_size: 7800, active_positions: 23, last_trade_at: new Date(Date.now() - 600000).toISOString(), volume_30d: 5120000 },
  { address: '0x890AbCdEf1234567890aBcDeF0123456789012345', display_name: 'ElectionKing', total_trades: 2134, win_rate: 0.69, total_pnl: 543210, roi: 3.12, avg_trade_size: 9100, active_positions: 15, last_trade_at: new Date(Date.now() - 240000).toISOString(), volume_30d: 4890000 },
  { address: '0x90AbCdEf1234567890aBcDeF012345678901234A', display_name: 'CryptoOracle', total_trades: 6789, win_rate: 0.58, total_pnl: 432109, roi: 1.45, avg_trade_size: 3200, active_positions: 51, last_trade_at: new Date(Date.now() - 30000).toISOString(), volume_30d: 8760000 },
  { address: '0xAbCdEf1234567890aBcDeF012345678901234567', display_name: 'DeFiDegen', total_trades: 4567, win_rate: 0.64, total_pnl: 321098, roi: 1.98, avg_trade_size: 5600, active_positions: 38, last_trade_at: new Date(Date.now() - 420000).toISOString(), volume_30d: 6540000 },
  { address: '0xBcDeF012345678901234567890aBcDeF01234567A', display_name: 'AlphaSeeker', total_trades: 1890, win_rate: 0.74, total_pnl: 287654, roi: 3.87, avg_trade_size: 11200, active_positions: 9, last_trade_at: new Date(Date.now() - 720000).toISOString(), volume_30d: 3210000 },
  { address: '0xcDeF012345678901234567890aBcDeF012345678B', display_name: 'MarketMaven', total_trades: 3678, win_rate: 0.67, total_pnl: 234567, roi: 2.56, avg_trade_size: 6800, active_positions: 27, last_trade_at: new Date(Date.now() - 150000).toISOString(), volume_30d: 4320000 },
  { address: '0xDeF012345678901234567890aBcDeF0123456789C', display_name: 'OddsHunter', total_trades: 5123, win_rate: 0.61, total_pnl: 198765, roi: 1.67, avg_trade_size: 4100, active_positions: 44, last_trade_at: new Date(Date.now() - 540000).toISOString(), volume_30d: 7890000 },
  { address: '0xeF012345678901234567890aBcDeF01234567890D', display_name: 'SmartMoney', total_trades: 2456, win_rate: 0.72, total_pnl: 176543, roi: 2.89, avg_trade_size: 8400, active_positions: 16, last_trade_at: new Date(Date.now() - 360000).toISOString(), volume_30d: 3980000 },
  { address: '0xF012345678901234567890aBcDeF012345678901E', display_name: 'BetaTrader', total_trades: 7890, win_rate: 0.56, total_pnl: 154321, roi: 1.23, avg_trade_size: 2800, active_positions: 59, last_trade_at: new Date(Date.now() - 90000).toISOString(), volume_30d: 9120000 },
];

// ============ Data API → TraderStats 映射 ============

function mapDataApiTrader(raw: Record<string, unknown>): TraderStats {
  return {
    address: String(raw.address ?? raw.proxyWallet ?? ''),
    display_name: (raw.username as string) ?? (raw.displayName as string) ?? undefined,
    total_trades: Number(raw.numTrades ?? raw.totalTrades ?? 0),
    win_rate: Number(raw.winRate ?? 0),
    total_pnl: Number(raw.profit ?? raw.totalPnl ?? 0),
    roi: Number(raw.roi ?? 0),
    avg_trade_size: Number(raw.avgTradeSize ?? 0),
    active_positions: Number(raw.activePositions ?? raw.numPositions ?? 0),
    last_trade_at: String(raw.lastTradeAt ?? raw.lastTradedAt ?? ''),
    volume_30d: Number(raw.volume ?? raw.volume30d ?? 0),
  };
}

// ============ 路由 ============

// 获取交易者排行榜
leaderboardRouter.get('/', async (req, res) => {
  const { limit = '20', offset = '0' } = req.query as Record<string, string>;
  const lim = parseInt(limit, 10);
  const off = parseInt(offset, 10);

  let traders: TraderStats[] = [];
  const cacheKey = `${lim}-${off}`;

  // 检查缓存
  if (leaderboardCache.key === cacheKey && Date.now() - leaderboardCache.time < 120_000 && leaderboardCache.data.length > 0) {
    traders = leaderboardCache.data;
  } else {
    // 尝试从 Polymarket Data API 获取真实数据
    try {
      const dataRes = await fetch(
        `${DATA_API}/leaderboard?limit=${lim}&offset=${off}`,
        { signal: AbortSignal.timeout(5000) },
      );

      if (dataRes.ok) {
        const raw = await dataRes.json();
        const arr = Array.isArray(raw) ? raw : (raw as Record<string, unknown>).data as unknown[];
        if (Array.isArray(arr) && arr.length > 0) {
          traders = arr.map(r => mapDataApiTrader(r as Record<string, unknown>));
          leaderboardCache = { data: traders, time: Date.now(), key: cacheKey };
        }
      }
    } catch {
      // Data API 不可用，使用 mock
    }
  }

  // Fallback 到 mock 数据
  if (traders.length === 0) {
    const paged = MOCK_TRADERS.slice(off, off + lim);
    traders = paged;
  }

  const response: ApiResponse<PaginatedResponse<TraderStats>> = {
    success: true,
    data: {
      items: traders,
      total: traders.length === lim ? lim * 5 : MOCK_TRADERS.length, // 估算
      limit: lim,
      offset: off,
      has_more: traders.length === lim,
    },
    timestamp: Date.now(),
  };
  res.json(response);
});

// 获取单个交易者详情
leaderboardRouter.get('/trader/:address', async (req, res, next) => {
  try {
    const { address } = req.params;

    // 尝试从 Data API 获取
    try {
      const [profileRes, activityRes] = await Promise.all([
        fetch(`${DATA_API}/profile?address=${address}`, { signal: AbortSignal.timeout(5000) }),
        fetch(`${DATA_API}/activity?address=${address}&limit=1`, { signal: AbortSignal.timeout(5000) }),
      ]);

      if (profileRes.ok) {
        const profile = await profileRes.json() as Record<string, unknown>;
        const activity = activityRes.ok ? await activityRes.json() : [];
        const lastTrade = Array.isArray(activity) && activity.length > 0 ? activity[0] : null;

        const trader: TraderStats = {
          address,
          display_name: (profile.username as string) ?? undefined,
          total_trades: Number(profile.numTrades ?? 0),
          win_rate: Number(profile.winRate ?? 0),
          total_pnl: Number(profile.profit ?? 0),
          roi: Number(profile.roi ?? 0),
          avg_trade_size: Number(profile.avgTradeSize ?? 0),
          active_positions: Number(profile.numPositions ?? 0),
          last_trade_at: (lastTrade as Record<string, unknown>)?.timestamp as string ?? '',
          volume_30d: Number(profile.volume ?? 0),
        };

        return res.json({ success: true, data: trader, timestamp: Date.now() } as ApiResponse<TraderStats>);
      }
    } catch {
      // Data API 不可用
    }

    // Fallback: 在 mock 里找
    const mock = MOCK_TRADERS.find(t => t.address.toLowerCase() === address.toLowerCase());
    if (mock) {
      return res.json({ success: true, data: mock, timestamp: Date.now() } as ApiResponse<TraderStats>);
    }

    res.status(404).json({ success: false, data: null, error: 'Trader not found', timestamp: Date.now() });
  } catch (err) {
    next(err);
  }
});
