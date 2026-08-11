import Parser from 'rss-parser';
import type { RawTradeNewsItem, TradeNewsSourceCode } from '../trade-news.types';
import { truncateSummary, truncateTitle } from '../util/url-normalize';

const FETCH_TIMEOUT_MS = 20000;
const USER_AGENT =
  'Mozilla/5.0 (compatible; TradeWorkstation/1.0; +https://localhost)';

const parser = new Parser({
  timeout: FETCH_TIMEOUT_MS,
  headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml, */*' },
});

export async function fetchRssSource(
  source: TradeNewsSourceCode,
  feedUrl: string,
): Promise<RawTradeNewsItem[]> {
  if (!feedUrl.trim()) {
    throw new Error('RSS URL 未配置');
  }

  const feed = await parser.parseURL(feedUrl.trim());
  const items: RawTradeNewsItem[] = [];

  for (const entry of feed.items ?? []) {
    const url = (entry.link ?? entry.guid ?? '').trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;

    const title = truncateTitle(entry.title ?? '');
    const summary = truncateSummary(
      entry.contentSnippet ?? entry.content ?? entry.summary ?? null,
    );
    let publishedAt: Date | null = null;
    if (entry.isoDate) {
      const d = new Date(entry.isoDate);
      if (!Number.isNaN(d.getTime())) publishedAt = d;
    } else if (entry.pubDate) {
      const d = new Date(entry.pubDate);
      if (!Number.isNaN(d.getTime())) publishedAt = d;
    }

    items.push({ source, title, url, summary, publishedAt });
  }

  return items;
}
