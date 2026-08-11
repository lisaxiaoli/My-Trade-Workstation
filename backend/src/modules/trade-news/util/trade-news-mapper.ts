import { Prisma } from '@prisma/client';
import type {
  TradeNewsListItem,
  TradeNewsSyncLogResponse,
  TradeNewsSyncSummary,
} from '../trade-news.types';

export function toListItem(row: {
  id: string;
  source: string;
  title: string;
  summary: string | null;
  url: string;
  topic: string;
  publishedAt: Date | null;
  fetchedAt: Date;
}): TradeNewsListItem {
  return {
    id: row.id,
    source: row.source,
    title: row.title,
    summary: row.summary,
    url: row.url,
    topic: row.topic,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    fetchedAt: row.fetchedAt.toISOString(),
  };
}

export function toSyncLogResponse(log: {
  id: string;
  trigger: string;
  startedAt: Date;
  finishedAt: Date | null;
  status: string;
  summary: Prisma.JsonValue;
}): TradeNewsSyncLogResponse {
  return {
    id: log.id,
    trigger: log.trigger,
    startedAt: log.startedAt.toISOString(),
    finishedAt: log.finishedAt ? log.finishedAt.toISOString() : null,
    status: log.status,
    summary: (log.summary ?? {}) as unknown as TradeNewsSyncSummary,
  };
}
