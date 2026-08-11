/** 标题规范化：小写、去标点、压缩空白 */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function bigrams(text: string): string[] {
  if (text.length < 2) return text ? [text] : [];
  const grams: string[] = [];
  for (let i = 0; i < text.length - 1; i += 1) {
    grams.push(text.slice(i, i + 2));
  }
  return grams;
}

/** Dice 系数（字符 bigram），范围 0~1 */
export function titleSimilarity(a: string, b: string): number {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const lenRatio =
    Math.min(na.length, nb.length) / Math.max(na.length, nb.length);
  if (lenRatio < 0.5) return 0;

  const ga = bigrams(na);
  const gb = bigrams(nb);
  if (ga.length === 0 || gb.length === 0) return 0;

  const counts = new Map<string, number>();
  for (const g of ga) {
    counts.set(g, (counts.get(g) ?? 0) + 1);
  }

  let overlap = 0;
  for (const g of gb) {
    const c = counts.get(g) ?? 0;
    if (c > 0) {
      overlap += 1;
      counts.set(g, c - 1);
    }
  }

  return (2 * overlap) / (ga.length + gb.length);
}

export interface TitleDedupCandidate {
  id: string;
  title: string;
}

/**
 * 内存侧标题去重索引：用于单次同步内「库内近期稿 + 本批已插入」比对
 */
export class TitleDedupIndex {
  private readonly exact = new Map<string, string>();
  private readonly items: TitleDedupCandidate[] = [];
  private readonly threshold: number;

  constructor(threshold: number, seed: TitleDedupCandidate[] = []) {
    this.threshold = Math.min(1, Math.max(0, threshold));
    for (const item of seed) {
      this.register(item);
    }
  }

  /** 若存在相似标题，返回已有 id；否则 null */
  findDuplicate(title: string): string | null {
    const key = normalizeTitle(title);
    if (!key) return null;

    const exactId = this.exact.get(key);
    if (exactId) return exactId;

    for (const item of this.items) {
      if (titleSimilarity(title, item.title) >= this.threshold) {
        return item.id;
      }
    }
    return null;
  }

  register(item: TitleDedupCandidate): void {
    const key = normalizeTitle(item.title);
    if (key && !this.exact.has(key)) {
      this.exact.set(key, item.id);
    }
    this.items.push(item);
  }
}
