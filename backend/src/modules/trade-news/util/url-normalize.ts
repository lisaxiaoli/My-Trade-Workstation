import { createHash } from 'crypto';

const TRACKING_PARAMS = new Set([
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
]);

/** 规范化 URL：小写 host、去 hash、去常见追踪参数 */
export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  const parsed = new URL(trimmed);
  parsed.hash = '';
  parsed.hostname = parsed.hostname.toLowerCase();

  const keys = [...parsed.searchParams.keys()];
  for (const key of keys) {
    const lower = key.toLowerCase();
    if (lower.startsWith('utm_') || TRACKING_PARAMS.has(lower)) {
      parsed.searchParams.delete(key);
    }
  }

  return parsed.toString();
}

export function hashNormalizedUrl(normalizedUrl: string): string {
  return createHash('sha256').update(normalizedUrl).digest('hex');
}

/** 摘要截断 */
export function truncateSummary(
  text: string | null | undefined,
  maxLen = 2000,
): string | null {
  if (!text) return null;
  const plain = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return null;
  return plain.length > maxLen ? `${plain.slice(0, maxLen)}…` : plain;
}

export function truncateTitle(title: string, maxLen = 500): string {
  const t = title.replace(/\s+/g, ' ').trim();
  if (!t) return 'Untitled';
  return t.length > maxLen ? `${t.slice(0, maxLen - 1)}…` : t;
}
