import { create } from 'zustand';
import type {
  TraderStats,
  CopyTradeConfig,
  CopyTradeExecution,
  CopyTradePnL,
  ApiResponse,
  PaginatedResponse,
} from '@polyhub/types';
import { api } from '@/lib/api-client';

interface CopyTradeState {
  // 排行榜
  leaderboard: TraderStats[];
  leaderboardLoading: boolean;
  leaderboardLastFetch: number;

  // 我的跟单
  configs: CopyTradeConfig[];
  executions: CopyTradeExecution[];
  pnl: CopyTradePnL[];

  // 操作
  fetchLeaderboard: () => Promise<void>;
  fetchConfigs: () => Promise<void>;
  fetchExecutions: () => Promise<void>;
  fetchPnL: () => Promise<void>;
  createConfig: (config: Partial<CopyTradeConfig>) => Promise<void>;
  updateConfig: (id: string, updates: Partial<CopyTradeConfig>) => Promise<void>;
}

export const useCopyTradeStore = create<CopyTradeState>((set, get) => ({
  leaderboard: [],
  leaderboardLoading: false,
  leaderboardLastFetch: 0,
  configs: [],
  executions: [],
  pnl: [],

  fetchLeaderboard: async (force = false) => {
    const state = get();
    if (!force && Date.now() - state.leaderboardLastFetch < 120_000 && state.leaderboard.length > 0) {
      return;
    }
    if (state.leaderboard.length === 0) set({ leaderboardLoading: true });
    try {
      const res = await api.get<ApiResponse<PaginatedResponse<TraderStats>>>('/api/v1/leaderboard');
      set({ leaderboard: res.data.items, leaderboardLoading: false, leaderboardLastFetch: Date.now() });
    } catch {
      set({ leaderboardLoading: false });
    }
  },

  fetchConfigs: async () => {
    try {
      const res = await api.get<ApiResponse<CopyTradeConfig[]>>('/api/v1/copy-trade/configs');
      set({ configs: res.data });
    } catch {
      // ignore
    }
  },

  fetchExecutions: async () => {
    try {
      const res = await api.get<ApiResponse<CopyTradeExecution[]>>('/api/v1/copy-trade/executions');
      set({ executions: res.data });
    } catch {
      // ignore
    }
  },

  fetchPnL: async () => {
    try {
      const res = await api.get<ApiResponse<CopyTradePnL[]>>('/api/v1/copy-trade/pnl');
      set({ pnl: res.data });
    } catch {
      // ignore
    }
  },

  createConfig: async (config) => {
    await api.post('/api/v1/copy-trade/config', config);
  },

  updateConfig: async (id, updates) => {
    await api.patch(`/api/v1/copy-trade/config/${id}`, updates);
  },
}));
