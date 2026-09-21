// 用户
export interface User {
  address: string;
  display_name?: string;
  avatar_url?: string;
  created_at: string;
  last_active_at: string;
}

// 用户设置
export interface UserSettings {
  address: string;
  news_categories: string[];
  notification_enabled: boolean;
  default_slippage: number;
  theme: 'dark' | 'light';
}
