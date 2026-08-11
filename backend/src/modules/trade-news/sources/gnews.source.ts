import type { RawTradeNewsItem } from '../trade-news.types';
import { truncateSummary, truncateTitle } from '../util/url-normalize';

interface GNewsArticle {
  title?: string;
  description?: string;
  content?: string;
  url?: string;
  publishedAt?: string;
}

interface GNewsResponse {
  articles?: GNewsArticle[];
  errors?: string[];
}

const FETCH_TIMEOUT_MS = 20000;
const DEFAULT_QUERY =
  'tariff OR "trade policy" OR sanctions OR "anti-dumping"';

export async function fetchGnewsSource(
  apiKey: string,
  query: string,
): Promise<RawTradeNewsItem[]> {
  if (!apiKey.trim()) {
    throw new Error('GNEWS_API_KEY 未配置');
  }

  const params = new URLSearchParams({
    q: query.trim() || DEFAULT_QUERY,
    lang: 'en',
    max: '10',
    apikey: apiKey.trim(),
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(
      `https://gnews.io/api/v4/search?${params.toString()}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      },
    );

    const body = (await res.json()) as GNewsResponse;

    if (!res.ok) {
      const msg = body.errors?.join('; ') || `HTTP ${res.status}`;
      throw new Error(msg);
    }

    const items: RawTradeNewsItem[] = [];
    for (const article of body.articles ?? []) {
      const url = (article.url ?? '').trim();
      if (!url) continue;
      let publishedAt: Date | null = null;
      if (article.publishedAt) {
        const d = new Date(article.publishedAt);
        if (!Number.isNaN(d.getTime())) publishedAt = d;
      }
      items.push({
        source: 'gnews',
        title: truncateTitle(article.title ?? ''),
        url,
        summary: truncateSummary(article.description ?? article.content ?? null),
        publishedAt,
      });
    }
    return items;
  } finally {
    clearTimeout(timer);
  }
}
