import { extractBacklinkSnippetParts } from '../../common/utils/tiptap-notebook-links';
import { normalizeTiptapContent } from '../../common/utils/tiptap-plain-text';
import type { NotebookBacklinkItem } from './notebook.types';

const BACKLINK_SNIPPET_LENGTH = 120;

interface BacklinkSourceNote {
  id: string;
  title: string;
  content: unknown;
  plainText: string;
  updatedAt: Date;
}

/**
 * 将边表查询结果转为带上下文高亮的反向链接列表项
 */
export function buildNotebookBacklinkItems(
  targetId: string,
  targetTitle: string,
  sources: BacklinkSourceNote[],
): NotebookBacklinkItem[] {
  return sources.map((source) => {
    let content: Record<string, unknown>;
    try {
      content = normalizeTiptapContent(source.content);
    } catch {
      content = normalizeTiptapContent(null);
    }

    const extracted = extractBacklinkSnippetParts(
      content,
      targetId,
      targetTitle,
      BACKLINK_SNIPPET_LENGTH,
    );
    const fallbackSnippet = truncateText(source.plainText, BACKLINK_SNIPPET_LENGTH);
    const snippet = extracted.snippet || fallbackSnippet;
    const snippetParts =
      extracted.parts.length > 0
        ? extracted.parts
        : snippet
          ? [{ text: snippet, highlight: false }]
          : [];

    return {
      id: source.id,
      title: source.title,
      snippet,
      snippetParts,
      updatedAt: source.updatedAt,
    };
  });
}

function truncateText(plainText: string, maxLength: number): string {
  if (plainText.length <= maxLength) {
    return plainText;
  }
  return `${plainText.slice(0, maxLength)}…`;
}
