import { create } from 'zustand';
import type { NewsItem, ApiResponse, PaginatedResponse } from '@polyhub/types';
import { api } from '@/lib/api-client';

interface NewsState {
  items: NewsItem[];
  loading: boolean;
  error: string | null;
  lastFetch: number;

  fetchNews: (params?: Record<string, string | number | undefined>) => Promise<void>;
  fetchMarketNews: (marketId: string) => Promise<void>;
  addRealtimeNews: (item: NewsItem) => void;
}

export const useNewsStore = create<NewsState>((set) => ({
  items: [],
  loading: false,
  error: null,
  lastFetch: 0,

  fetchNews: async (params) => {
    const state = useNewsStore.getState();
    if (Date.now() - state.lastFetch < 10000 && state.items.length > 0) return;
    if (state.items.length === 0) set({ loading: true });
    set({ error: null });
    try {
      const res = await api.get<ApiResponse<PaginatedResponse<NewsItem>>>('/api/v1/news', params);
      set({ items: res.data.items, loading: false, lastFetch: Date.now() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  fetchMarketNews: async (marketId: string) => {
    set({ loading: true, error: null });
    try {
      const res = await api.get<ApiResponse<NewsItem[]>>(`/api/v1/news/market/${marketId}`);
      set({ items: res.data, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  addRealtimeNews: (item: NewsItem) => {
    set((state) => ({
      items: [item, ...state.items].slice(0, 100),
    }));
  },
}));
