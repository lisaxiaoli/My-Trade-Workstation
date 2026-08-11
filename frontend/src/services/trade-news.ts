import apiClient from '@/lib/api-client';
import type {
  PaginatedResult,
  SyncTradeNewsDto,
  TradeNews,
  TradeNewsMeta,
  TradeNewsQuery,
  TradeNewsSyncLog,
} from '@/types/api';

export const tradeNewsApi = {
  list(params: TradeNewsQuery = {}): Promise<PaginatedResult<TradeNews>> {
    return apiClient
      .get<PaginatedResult<TradeNews>>('/trade-news', { params })
      .then((res) => res.data);
  },

  getMeta(): Promise<TradeNewsMeta> {
    return apiClient
      .get<TradeNewsMeta>('/trade-news/meta')
      .then((res) => res.data);
  },

  sync(data: SyncTradeNewsDto = {}): Promise<TradeNewsSyncLog> {
    return apiClient
      .post<TradeNewsSyncLog>('/trade-news/sync', data)
      .then((res) => res.data);
  },

  getLatestSync(): Promise<TradeNewsSyncLog | null> {
    return apiClient
      .get<TradeNewsSyncLog | null>('/trade-news/sync/latest')
      .then((res) => res.data);
  },
};
