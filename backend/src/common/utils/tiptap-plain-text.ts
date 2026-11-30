const BLOCK_NODE_TYPES: ReadonlySet<string> = new Set([
  'paragraph',
  'heading',
  'blockquote',
  'codeBlock',
  'listItem',
  'bulletList',
  'orderedList',
  'taskList',
  'taskItem',
  'hardBreak',
  'table',
  'tableRow',
  'callout',
]);

/** 默认空 Tiptap 文档 */
export const EMPTY_TIPTAP_DOC: { type: 'doc'; content: Array<{ type: 'paragraph' }> } = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

const MAX_CONTENT_JSON_BYTES = 1024 * 1024;

/**
 * 从 Tiptap JSON 抽取纯文本（跳过图片等非文本节点）
 */
export function extractPlainTextFromTiptap(doc: unknown): string {
  const chunks: string[] = [];
  collectText(doc, chunks);
  return chunks
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 校验并规范化 Tiptap 文档；超限或结构非法时抛出 Error（message 为中文）
 */
export function normalizeTiptapContent(content: unknown): Record<string, unknown> {
  if (content === undefined || content === null) {
    return {
      type: 'doc',
      content: [{ type: 'paragraph' }],
    };
  }

  if (typeof content !== 'object' || Array.isArray(content)) {
    throw new Error('正文必须为 Tiptap JSON 对象');
  }

  const doc = content as Record<string, unknown>;
  if (doc.type !== 'doc') {
    throw new Error('正文根节点 type 必须为 doc');
  }

  const serialized = JSON.stringify(doc);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_CONTENT_JSON_BYTES) {
    throw new Error('正文内容过大，请精简后再保存');
  }

  return doc;
}

function collectText(node: unknown, chunks: string[]): void {
  if (!node || typeof node !== 'object') {
    return;
  }

  const current = node as {
    type?: string;
    text?: string;
    attrs?: { title?: unknown; headingTitle?: unknown };
    content?: unknown[];
  };

  if (current.type === 'text' && typeof current.text === 'string') {
    chunks.push(current.text);
    return;
  }

  if (current.type === 'hardBreak') {
    chunks.push('\n');
    return;
  }

  if (current.type === 'notebookLink') {
    const title =
      typeof current.attrs?.title === 'string' ? current.attrs.title.trim() : '';
    const headingTitle =
      typeof current.attrs?.headingTitle === 'string'
        ? current.attrs.headingTitle.trim()
        : '';
    if (title && headingTitle) {
      chunks.push(`${title} / ${headingTitle}`);
    } else if (title) {
      chunks.push(title);
    } else if (headingTitle) {
      chunks.push(headingTitle);
    }
    return;
  }

  if (!Array.isArray(current.content)) {
    return;
  }

  for (const child of current.content) {
    collectText(child, chunks);
    if (
      current.type === 'tableRow' &&
      (child as { type?: string }).type &&
      ((child as { type?: string }).type === 'tableCell' ||
        (child as { type?: string }).type === 'tableHeader')
    ) {
      chunks.push('\t');
    }
  }

  if (current.type && BLOCK_NODE_TYPES.has(current.type)) {
    chunks.push('\n');
  }
}
