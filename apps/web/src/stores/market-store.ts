import { create } from 'zustand';
import type { Market, MarketEvent, MarketCategory, PaginatedResponse, ApiResponse } from '@polyhub/types';
import { api } from '@/lib/api-client';

type SortBy = 'volume_24h' | 'volume' | 'liquidity' | 'end_date' | 'created_at';
type ViewMode = 'grid' | 'list' | 'full';

const CACHE_TTL = 60_000; // 与后端缓存对齐

interface MarketState {
  // 事件级数据
  events: MarketEvent[];
  // 兼容旧的单市场详情
  currentMarket: Market | null;
  total: number;
  loading: boolean;
  error: string | null;
  lastFetch: number;

  // 筛选
  category: MarketCategory | null;
  search: string;
  sortBy: SortBy;
  sortOrder: 'asc' | 'desc';
  viewMode: ViewMode;

  // 操作
  fetchEvents: (force?: boolean) => Promise<void>;
  fetchMarket: (id: string) => Promise<void>;
  setCategory: (category: MarketCategory | null) => void;
  setSearch: (search: string) => void;
  setSortBy: (sortBy: SortBy) => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  setViewMode: (mode: ViewMode) => void;
}

export const useMarketStore = create<MarketState>((set, get) => ({
  events: [],
  currentMarket: null,
  total: 0,
  loading: false,
  error: null,
  lastFetch: 0,
  category: null,
  search: '',
  sortBy: 'volume_24h',
  sortOrder: 'desc',
  viewMode: 'grid',

  fetchEvents: async (force = false) => {
    const state = get();
    if (!force && Date.now() - state.lastFetch < CACHE_TTL && state.events.length > 0) {
      return;
    }
    if (state.events.length === 0) set({ loading: true });
    set({ error: null });
    try {
      const { category, search, sortBy, sortOrder } = get();
      const params: Record<string, string | number | undefined> = {
        category: category ?? undefined,
        search: search || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
        limit: 40,
      };
      const res = await api.get<ApiResponse<PaginatedResponse<MarketEvent>>>('/api/v1/markets/events', params);
      set({ events: res.data.items, total: res.data.total, loading: false, lastFetch: Date.now() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  fetchMarket: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.get<ApiResponse<Market>>(`/api/v1/markets/${id}`);
      set({ currentMarket: res.data, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  setCategory: (category) => {
    set({ category });
    get().fetchEvents(true);
  },

  setSearch: (search) => {
    set({ search });
    // 防抖在组件层做
    get().fetchEvents(true);
  },

  setSortBy: (sortBy) => {
    set({ sortBy });
    get().fetchEvents(true);
  },

  setSortOrder: (order) => {
    set({ sortOrder: order });
    get().fetchEvents(true);
  },

  setViewMode: (mode) => {
    set({ viewMode: mode });
  },
}));
