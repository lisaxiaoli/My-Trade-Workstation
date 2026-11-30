export interface NotebookLinkTarget {
  notebookId: string;
  title: string;
  headingId?: string;
  headingTitle?: string;
}

export interface NotebookSnippetPart {
  text: string;
  highlight: boolean;
}

interface TiptapNode {
  type?: string;
  text?: string;
  attrs?: {
    notebookId?: unknown;
    title?: unknown;
    headingId?: unknown;
    headingTitle?: unknown;
    broken?: unknown;
    brokenHeading?: unknown;
    pending?: unknown;
  };
  content?: TiptapNode[];
}

/**
 * 从 Tiptap JSON 抽取 notebookLink 节点目标（按 notebookId 去重，保留首次标题）
 */
export function extractNotebookLinkTargets(doc: unknown): NotebookLinkTarget[] {
  const byId = new Map<string, string>();
  collectTargets(doc, byId);
  return [...byId.entries()].map(([notebookId, title]) => ({ notebookId, title }));
}

/**
 * 抽取未创建（pending / 无 notebookId）链接的标题
 */
export function extractPendingLinkTitles(doc: unknown): string[] {
  const titles = new Set<string>();
  collectPendingTitles(doc, titles);
  return [...titles];
}

/**
 * 按存活笔记校正链接标题；pending 按标题匹配绑定；失效目标标记 broken
 */
export function resolveNotebookLinkNodes(
  doc: Record<string, unknown>,
  liveTitles: Map<string, string>,
  liveHeadingTitlesByNotebookId: Map<string, Map<string, string>> = new Map(),
  titleToId: Map<string, string> = new Map(),
): { content: Record<string, unknown>; changed: boolean } {
  const clone = structuredClone(doc) as TiptapNode;
  const changed = applyResolve(
    clone,
    liveTitles,
    liveHeadingTitlesByNotebookId,
    titleToId,
  );
  return { content: clone as Record<string, unknown>, changed };
}

/**
 * 将指向某笔记的 notebookLink 展示标题批量改为 newTitle
 */
export function updateNotebookLinkTitlesInDoc(
  doc: Record<string, unknown>,
  targetNotebookId: string,
  newTitle: string,
): { content: Record<string, unknown>; changed: boolean } {
  const clone = structuredClone(doc) as TiptapNode;
  const changed = applyTitleUpdate(clone, targetNotebookId, newTitle);
  return { content: clone as Record<string, unknown>, changed };
}

/**
 * 从正文中抽取指向 target 的上下文片段（含高亮段）
 */
export function extractBacklinkSnippetParts(
  doc: unknown,
  targetNotebookId: string,
  displayTitle: string,
  maxLength = 120,
): { snippet: string; parts: NotebookSnippetPart[] } {
  const blockParts = findFirstContextParts(doc, targetNotebookId, displayTitle);
  if (!blockParts || blockParts.length === 0) {
    return { snippet: '', parts: [] };
  }
  const parts = trimSnippetParts(blockParts, maxLength);
  return {
    snippet: parts.map((part) => part.text).join(''),
    parts,
  };
}

function collectTargets(node: unknown, byId: Map<string, string>): void {
  if (!node || typeof node !== 'object') {
    return;
  }
  const current = node as TiptapNode;
  if (current.type === 'notebookLink') {
    const notebookId =
      typeof current.attrs?.notebookId === 'string' ? current.attrs.notebookId.trim() : '';
    if (notebookId && !byId.has(notebookId)) {
      const title =
        typeof current.attrs?.title === 'string' ? current.attrs.title.trim() : '';
      byId.set(notebookId, title);
    }
    return;
  }
  if (!Array.isArray(current.content)) {
    return;
  }
  for (const child of current.content) {
    collectTargets(child, byId);
  }
}

function collectPendingTitles(node: unknown, titles: Set<string>): void {
  if (!node || typeof node !== 'object') {
    return;
  }
  const current = node as TiptapNode;
  if (current.type === 'notebookLink') {
    const notebookId =
      typeof current.attrs?.notebookId === 'string' ? current.attrs.notebookId.trim() : '';
    const pending = current.attrs?.pending === true || !notebookId;
    const title =
      typeof current.attrs?.title === 'string' ? current.attrs.title.trim() : '';
    if (pending && title) {
      titles.add(title);
    }
    return;
  }
  if (!Array.isArray(current.content)) {
    return;
  }
  for (const child of current.content) {
    collectPendingTitles(child, titles);
  }
}

function titleKey(title: string): string {
  return title.trim().toLowerCase();
}

function applyResolve(
  node: TiptapNode,
  liveTitles: Map<string, string>,
  liveHeadingTitlesByNotebookId: Map<string, Map<string, string>>,
  titleToId: Map<string, string>,
): boolean {
  let changed = false;
  if (node.type === 'notebookLink') {
    const attrs = { ...(node.attrs ?? {}) };
    let notebookId =
      typeof attrs.notebookId === 'string' ? attrs.notebookId.trim() : '';
    const cachedTitle = typeof attrs.title === 'string' ? attrs.title.trim() : '';
    const headingId =
      typeof attrs.headingId === 'string' ? attrs.headingId.trim() : '';
    const isPending = attrs.pending === true || !notebookId;

    if (isPending && cachedTitle) {
      const matchedId = titleToId.get(titleKey(cachedTitle));
      if (matchedId) {
        notebookId = matchedId;
        attrs.notebookId = matchedId;
        attrs.pending = false;
        changed = true;
      } else {
        if (attrs.pending !== true) {
          attrs.pending = true;
          changed = true;
        }
        if (attrs.notebookId) {
          attrs.notebookId = null;
          changed = true;
        }
        if (attrs.broken === true) {
          attrs.broken = false;
          changed = true;
        }
        if (attrs.brokenHeading === true) {
          attrs.brokenHeading = false;
          changed = true;
        }
        node.attrs = attrs;
        return changed;
      }
    }

    if (!notebookId) {
      if (attrs.pending !== true) {
        attrs.pending = true;
        changed = true;
      }
      node.attrs = attrs;
      return changed;
    }

    const liveTitle = liveTitles.get(notebookId);
    if (liveTitle !== undefined) {
      if (attrs.title !== liveTitle) {
        attrs.title = liveTitle;
        changed = true;
      }
      if (attrs.broken === true) {
        attrs.broken = false;
        changed = true;
      }
      if (attrs.pending === true) {
        attrs.pending = false;
        changed = true;
      }

      const headingTitles = liveHeadingTitlesByNotebookId.get(notebookId);
      if (headingId) {
        const liveHeadingTitle = headingTitles?.get(headingId);
        if (liveHeadingTitle) {
          if (attrs.headingTitle !== liveHeadingTitle) {
            attrs.headingTitle = liveHeadingTitle;
            changed = true;
          }
          if (attrs.brokenHeading === true) {
            attrs.brokenHeading = false;
            changed = true;
          }
        } else if (attrs.brokenHeading !== true) {
          attrs.brokenHeading = true;
          changed = true;
        }
      } else if (attrs.brokenHeading === true) {
        attrs.brokenHeading = false;
        changed = true;
      }
    } else {
      if (attrs.broken !== true) {
        attrs.broken = true;
        changed = true;
      }
      if (attrs.brokenHeading === true) {
        attrs.brokenHeading = false;
        changed = true;
      }
      if (attrs.pending === true) {
        attrs.pending = false;
        changed = true;
      }
    }
    node.attrs = attrs;
    return changed;
  }
  if (!Array.isArray(node.content)) {
    return false;
  }
  for (const child of node.content) {
    if (applyResolve(child, liveTitles, liveHeadingTitlesByNotebookId, titleToId)) {
      changed = true;
    }
  }
  return changed;
}

function applyTitleUpdate(
  node: TiptapNode,
  targetNotebookId: string,
  newTitle: string,
): boolean {
  let changed = false;
  if (node.type === 'notebookLink') {
    const notebookId =
      typeof node.attrs?.notebookId === 'string' ? node.attrs.notebookId.trim() : '';
    if (notebookId !== targetNotebookId) {
      return false;
    }
    const attrs = { ...(node.attrs ?? {}) };
    if (attrs.title !== newTitle) {
      attrs.title = newTitle;
      changed = true;
    }
    if (attrs.broken === true) {
      attrs.broken = false;
      changed = true;
    }
    node.attrs = attrs;
    return changed;
  }
  if (!Array.isArray(node.content)) {
    return false;
  }
  for (const child of node.content) {
    if (applyTitleUpdate(child, targetNotebookId, newTitle)) {
      changed = true;
    }
  }
  return changed;
}

function findFirstContextParts(
  node: unknown,
  targetNotebookId: string,
  displayTitle: string,
): NotebookSnippetPart[] | null {
  if (!node || typeof node !== 'object') {
    return null;
  }
  const current = node as TiptapNode;
  if (Array.isArray(current.content) && isBlockWithInlines(current.type)) {
    const parts = inlineNodesToParts(current.content, targetNotebookId, displayTitle);
    if (parts.some((part) => part.highlight)) {
      return parts;
    }
  }
  if (!Array.isArray(current.content)) {
    return null;
  }
  for (const child of current.content) {
    const found = findFirstContextParts(child, targetNotebookId, displayTitle);
    if (found) {
      return found;
    }
  }
  return null;
}

function isBlockWithInlines(type: string | undefined): boolean {
  return (
    type === 'paragraph' ||
    type === 'heading' ||
    type === 'listItem' ||
    type === 'blockquote'
  );
}

function inlineNodesToParts(
  nodes: TiptapNode[],
  targetNotebookId: string,
  displayTitle: string,
): NotebookSnippetPart[] {
  const parts: NotebookSnippetPart[] = [];
  for (const node of nodes) {
    if (node.type === 'text' && typeof node.text === 'string') {
      if (node.text) {
        parts.push({ text: node.text, highlight: false });
      }
      continue;
    }
    if (node.type === 'hardBreak') {
      parts.push({ text: ' ', highlight: false });
      continue;
    }
    if (node.type === 'notebookLink') {
      const notebookId =
        typeof node.attrs?.notebookId === 'string' ? node.attrs.notebookId.trim() : '';
      const cachedTitle =
        typeof node.attrs?.title === 'string' ? node.attrs.title.trim() : '';
      const cachedHeadingTitle =
        typeof node.attrs?.headingTitle === 'string'
          ? node.attrs.headingTitle.trim()
          : '';
      const label =
        notebookId === targetNotebookId
          ? displayTitle.trim() || cachedTitle || '未命名'
          : cachedTitle || '未命名';
      parts.push({
        text: cachedHeadingTitle ? `${label} / ${cachedHeadingTitle}` : label,
        highlight: notebookId === targetNotebookId,
      });
      continue;
    }
    if (Array.isArray(node.content)) {
      parts.push(...inlineNodesToParts(node.content, targetNotebookId, displayTitle));
    }
  }
  return mergeAdjacentParts(parts);
}

function mergeAdjacentParts(parts: NotebookSnippetPart[]): NotebookSnippetPart[] {
  const merged: NotebookSnippetPart[] = [];
  for (const part of parts) {
    const last = merged[merged.length - 1];
    if (last && last.highlight === part.highlight) {
      last.text += part.text;
    } else {
      merged.push({ ...part });
    }
  }
  return merged;
}

function trimSnippetParts(
  parts: NotebookSnippetPart[],
  maxLength: number,
): NotebookSnippetPart[] {
  const full = parts.map((part) => part.text).join('');
  if (full.length <= maxLength) {
    return parts;
  }

  const highlightIndex = parts.findIndex((part) => part.highlight);
  if (highlightIndex < 0) {
    return [{ text: `${full.slice(0, maxLength)}…`, highlight: false }];
  }

  const before = parts
    .slice(0, highlightIndex)
    .map((part) => part.text)
    .join('');
  const match = parts[highlightIndex]?.text ?? '';
  const after = parts
    .slice(highlightIndex + 1)
    .map((part) => part.text)
    .join('');

  if (match.length >= maxLength) {
    return [{ text: `${match.slice(0, maxLength)}…`, highlight: true }];
  }

  const budget = maxLength - match.length;
  let leftTake = Math.min(before.length, Math.floor(budget / 2));
  let rightTake = Math.min(after.length, budget - leftTake);
  if (leftTake + rightTake < budget) {
    leftTake = Math.min(before.length, budget - rightTake);
  }

  const beforeText =
    leftTake < before.length ? `…${before.slice(before.length - leftTake)}` : before.slice(-leftTake);
  const afterText = rightTake < after.length ? `${after.slice(0, rightTake)}…` : after.slice(0, rightTake);

  const result: NotebookSnippetPart[] = [];
  if (beforeText) {
    result.push({ text: beforeText, highlight: false });
  }
  result.push({ text: match, highlight: true });
  if (afterText) {
    result.push({ text: afterText, highlight: false });
  }
  return result;
}
