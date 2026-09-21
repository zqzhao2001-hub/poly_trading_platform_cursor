// API 响应包装
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  timestamp: number;
}

// 分页响应
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

// WebSocket 消息
export interface WsMessage<T = unknown> {
  event: string;
  data: T;
  timestamp: number;
}
