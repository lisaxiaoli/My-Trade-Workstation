import type { RawTradeNewsItem, TradeNewsSourceCode } from '../trade-news.types';
import { truncateSummary, truncateTitle } from '../util/url-normalize';

const FETCH_TIMEOUT_MS = 20000;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export interface HtmlListSourceConfig {
  source: TradeNewsSourceCode;
  listUrl: string;
  /** 匹配文章链接的正则（需含捕获组 1 = 相对或绝对 URL） */
  linkPattern: RegExp;
  origin: string;
  maxItems?: number;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function resolveUrl(origin: string, href: string): string | null {
  try {
    return new URL(href, origin).toString();
  } catch {
    return null;
  }
}

/** 从列表页 HTML 抽取标题与链接（摘要可空） */
export async function fetchHtmlListSource(
  config: HtmlListSourceConfig,
): Promise<RawTradeNewsItem[]> {
  if (!config.listUrl.trim()) {
    throw new Error('HTML 列表 URL 未配置');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(config.listUrl.trim(), {
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const html = await res.text();
    const maxItems = config.maxItems ?? 30;
    const items: RawTradeNewsItem[] = [];
    const seen = new Set<string>();

    const anchorRe =
      /<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null = anchorRe.exec(html);
    while (match && items.length < maxItems) {
      const href = match[1] ?? '';
      if (!config.linkPattern.test(href)) {
        match = anchorRe.exec(html);
        continue;
      }
      config.linkPattern.lastIndex = 0;

      const url = resolveUrl(config.origin, href);
      if (!url || seen.has(url)) {
        match = anchorRe.exec(html);
        continue;
      }

      const title = truncateTitle(stripTags(match[2] ?? ''));
      if (!title || title === 'Untitled') {
        match = anchorRe.exec(html);
        continue;
      }

      seen.add(url);

      // 尝试在锚点附近截取日期
      const aroundStart = Math.max(0, match.index - 80);
      const around = html.slice(aroundStart, match.index + match[0].length + 120);
      const dateMatch = around.match(/(\d{4}-\d{2}-\d{2})/);
      let publishedAt: Date | null = null;
      if (dateMatch?.[1]) {
        const d = new Date(`${dateMatch[1]}T00:00:00+08:00`);
        if (!Number.isNaN(d.getTime())) publishedAt = d;
      }

      items.push({
        source: config.source,
        title,
        url,
        summary: truncateSummary(null),
        publishedAt,
      });
      match = anchorRe.exec(html);
    }

    return items;
  } finally {
    clearTimeout(timer);
  }
}

/** 中国贸易救济信息网 - 出口应诉公告列表 */
export function createCnCacsConfig(listUrl: string): HtmlListSourceConfig {
  return {
    source: 'cn-cacs',
    listUrl,
    origin: 'https://cacs.mofcom.gov.cn',
    linkPattern: /\/cacscms\/article\/ckys\?articleId=\d+/i,
    maxItems: 30,
  };
}
