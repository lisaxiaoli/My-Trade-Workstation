export type TradeNewsSourceCode =
  | 'us-commerce-news'
  | 'us-ita-tradeology'
  | 'eu-trade-news'
  | 'gnews'
  | 'cn-china-briefing'
  | 'wto-news'
  | 'cn-cacs';

export type TradeNewsTopic =
  | 'packaging'
  | 'customs'
  | 'inspection'
  | 'tariff'
  | 'sanction'
  | 'trade-remedy'
  | 'logistics'
  | 'policy'
  | 'other';

export type TradeNewsSyncTrigger = 'cron' | 'manual';

export type TradeNewsSyncStatus =
  | 'running'
  | 'success'
  | 'partial'
  | 'failed';

/** 抓取中间态 */
export interface RawTradeNewsItem {
  source: TradeNewsSourceCode;
  title: string;
  url: string;
  summary: string | null;
  publishedAt: Date | null;
}

export interface TradeNewsSourceResult {
  fetched: number;
  inserted: number;
  skipped: number;
  filtered: number;
  error?: string;
}

export type TradeNewsSyncSummary = Record<string, TradeNewsSourceResult>;

export interface TradeNewsListItem {
  id: string;
  source: string;
  title: string;
  summary: string | null;
  url: string;
  topic: string;
  publishedAt: string | null;
  fetchedAt: string;
}

export interface TradeNewsMetaOption {
  value: string;
  label: string;
}

export interface TradeNewsMeta {
  topics: TradeNewsMetaOption[];
  sources: TradeNewsMetaOption[];
}

export interface TradeNewsSyncLogResponse {
  id: string;
  trigger: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  summary: TradeNewsSyncSummary;
}

export const TRADE_NEWS_TOPICS: TradeNewsMetaOption[] = [
  { value: 'packaging', label: '包材与标签新规' },
  { value: 'customs', label: '海关与通关' },
  { value: 'inspection', label: '检测认证与检验检疫' },
  { value: 'tariff', label: '关税与贸易壁垒' },
  { value: 'sanction', label: '制裁与出口管制' },
  { value: 'trade-remedy', label: '贸易救济' },
  { value: 'logistics', label: '货运与供应链' },
  { value: 'policy', label: '贸易政策与协定' },
  { value: 'other', label: '其他外贸相关' },
];

export const TRADE_NEWS_SOURCES: TradeNewsMetaOption[] = [
  { value: 'us-commerce-news', label: '美国商务部新闻' },
  { value: 'us-ita-tradeology', label: '美国贸易资讯 (trade.gov)' },
  { value: 'eu-trade-news', label: '欧盟贸易新闻' },
  { value: 'cn-china-briefing', label: 'China Briefing（中国商务）' },
  { value: 'wto-news', label: 'WTO 新闻' },
  { value: 'cn-cacs', label: '中国贸易救济信息网' },
  { value: 'gnews', label: 'GNews' },
];

/** 可信列表源：未命中黑名单即可入库（含官方 RSS / 国内列表页） */
export const TRUSTED_LIST_SOURCES: TradeNewsSourceCode[] = [
  'us-commerce-news',
  'us-ita-tradeology',
  'eu-trade-news',
  'cn-china-briefing',
  'wto-news',
  'cn-cacs',
];

/** @deprecated 兼容旧名 */
export const OFFICIAL_RSS_SOURCES = TRUSTED_LIST_SOURCES;
