import { normalizeTiptapContent } from '../../common/utils/tiptap-plain-text';

export interface NotebookHeadingSummary {
  id: string;
  title: string;
  level: number;
}

interface TiptapNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
}

interface EnsureHeadingIdsResult {
  content: Record<string, unknown>;
  changed: boolean;
  headings: NotebookHeadingSummary[];
}

/**
 * 为所有标题补齐稳定 headingId，并返回标题目录。
 */
export function ensureNotebookHeadingIds(content: unknown): EnsureHeadingIdsResult {
  const doc = structuredClone(normalizeTiptapContent(content)) as TiptapNode;
  const usedIds = new Set<string>();
  const headings: NotebookHeadingSummary[] = [];
  const changed = visitHeadingNodes(doc, usedIds, headings);
  return {
    content: doc as Record<string, unknown>,
    changed,
    headings,
  };
}

/**
 * 仅提取标题目录；若正文里缺少 headingId，会按当前结构即时补齐后返回。
 */
export function extractNotebookHeadings(content: unknown): NotebookHeadingSummary[] {
  return ensureNotebookHeadingIds(content).headings;
}

function visitHeadingNodes(
  node: TiptapNode,
  usedIds: Set<string>,
  headings: NotebookHeadingSummary[],
): boolean {
  let changed = false;

  if (node.type === 'heading') {
    const attrs = { ...(node.attrs ?? {}) };
    const rawLevel = attrs.level;
    const level = typeof rawLevel === 'number' ? rawLevel : Number(rawLevel);
    const title = getNodeText(node).trim();
    let headingId =
      typeof attrs.headingId === 'string' ? attrs.headingId.trim() : '';

    if (!headingId || usedIds.has(headingId)) {
      headingId = `heading-${crypto.randomUUID()}`;
      attrs.headingId = headingId;
      node.attrs = attrs;
      changed = true;
    }
    usedIds.add(headingId);

    headings.push({
      id: headingId,
      title: title || '未命名标题',
      level:
        Number.isInteger(level) && level >= 1 && level <= 9 ? level : 1,
    });
  }

  if (!Array.isArray(node.content)) {
    return changed;
  }

  for (const child of node.content) {
    if (visitHeadingNodes(child, usedIds, headings)) {
      changed = true;
    }
  }

  return changed;
}

function getNodeText(node: TiptapNode): string {
  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text;
  }

  if (node.type === 'hardBreak') {
    return ' ';
  }

  if (node.type === 'notebookLink') {
    const title =
      typeof node.attrs?.title === 'string' ? node.attrs.title.trim() : '';
    const headingTitle =
      typeof node.attrs?.headingTitle === 'string'
        ? node.attrs.headingTitle.trim()
        : '';
    if (title && headingTitle) {
      return `${title} / ${headingTitle}`;
    }
    return title || headingTitle;
  }

  if (!Array.isArray(node.content)) {
    return '';
  }

  return node.content.map((child) => getNodeText(child)).join('');
}
