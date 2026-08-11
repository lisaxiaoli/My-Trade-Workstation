import { useCallback, useEffect, useState } from 'react';
import { message } from 'antd';
import { tradeNewsApi } from '@/services/trade-news';
import type {
  TradeNews,
  TradeNewsMeta,
  TradeNewsSyncLog,
} from '@/types/api';

interface UseTradeNewsResult {
  loading: boolean;
  syncing: boolean;
  items: TradeNews[];
  total: number;
  page: number;
  pageSize: number;
  topic: string;
  source: string;
  keyword: string;
  meta: TradeNewsMeta | null;
  latestSync: TradeNewsSyncLog | null;
  setTopic: (value: string) => void;
  setSource: (value: string) => void;
  setKeyword: (value: string) => void;
  setPage: (page: number) => void;
  reload: () => Promise<void>;
  syncNow: () => Promise<void>;
}

function formatSyncToast(log: TradeNewsSyncLog): string {
  const entries = Object.entries(log.summary);
  let inserted = 0;
  const errors: string[] = [];
  for (const [code, result] of entries) {
    inserted += result.inserted;
    if (result.error) errors.push(`${code}: ${result.error}`);
  }
  if (errors.length > 0) {
    return `同步${log.status === 'partial' ? '部分成功' : '失败'}，新增 ${inserted} 条。${errors.join('；')}`;
  }
  return `同步完成，新增 ${inserted} 条`;
}

export function useTradeNews(): UseTradeNewsResult {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [items, setItems] = useState<TradeNews[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [topic, setTopicState] = useState('');
  const [source, setSourceState] = useState('');
  const [keyword, setKeywordState] = useState('');
  const [meta, setMeta] = useState<TradeNewsMeta | null>(null);
  const [latestSync, setLatestSync] = useState<TradeNewsSyncLog | null>(null);

  const loadList = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const data = await tradeNewsApi.list({
        page,
        pageSize,
        topic: topic || undefined,
        source: source || undefined,
        keyword: keyword.trim() || undefined,
      });
      setItems(data.items);
      setTotal(data.total);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载资讯失败';
      message.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, topic, source, keyword]);

  const loadMetaAndSync = useCallback(async (): Promise<void> => {
    try {
      const [metaData, syncData] = await Promise.all([
        tradeNewsApi.getMeta(),
        tradeNewsApi.getLatestSync(),
      ]);
      setMeta(metaData);
      setLatestSync(syncData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '加载元数据失败';
      message.error(msg);
    }
  }, []);

  useEffect(() => {
    void loadMetaAndSync();
  }, [loadMetaAndSync]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const setTopic = (value: string): void => {
    setTopicState(value);
    setPage(1);
  };

  const setSource = (value: string): void => {
    setSourceState(value);
    setPage(1);
  };

  const setKeyword = (value: string): void => {
    setKeywordState(value);
    setPage(1);
  };

  const syncNow = async (): Promise<void> => {
    setSyncing(true);
    try {
      const log = await tradeNewsApi.sync();
      setLatestSync(log);
      if (log.status === 'failed') {
        message.error(formatSyncToast(log));
      } else if (log.status === 'partial') {
        message.warning(formatSyncToast(log));
      } else {
        message.success(formatSyncToast(log));
      }
      await loadList();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '同步失败';
      message.error(msg);
    } finally {
      setSyncing(false);
    }
  };

  return {
    loading,
    syncing,
    items,
    total,
    page,
    pageSize,
    topic,
    source,
    keyword,
    meta,
    latestSync,
    setTopic,
    setSource,
    setKeyword,
    setPage,
    reload: loadList,
    syncNow,
  };
}
