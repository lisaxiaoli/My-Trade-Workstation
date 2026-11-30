import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';

export interface NotebookHeadingCopyLinkOptions {
  getNotebookId: () => string;
  getNotebookTitle: () => string;
  onCopied?: () => void;
  onCopyFailed?: (message: string) => void;
}

const headingCopyLinkKey = new PluginKey<DecorationSet>(
  'notebookHeadingCopyLink',
);

function readHeadingId(node: ProseMirrorNode): string {
  const value = node.attrs.headingId as unknown;
  return typeof value === 'string' ? value.trim() : '';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildWikiText(notebookTitle: string, headingTitle: string): string {
  return `[[${notebookTitle}#${headingTitle}]]`;
}

function buildLinkHtml(
  notebookId: string,
  notebookTitle: string,
  headingId: string,
  headingTitle: string,
): string {
  const label = `${notebookTitle} / ${headingTitle}`;
  return `<span data-notebook-link="" data-notebook-id="${escapeHtml(notebookId)}" data-title="${escapeHtml(notebookTitle)}" data-heading-id="${escapeHtml(headingId)}" data-heading-title="${escapeHtml(headingTitle)}" data-pending="false" data-broken="false" data-broken-heading="false" class="notebook-wiki-link">${escapeHtml(label)}</span>`;
}

async function writeHeadingLinkClipboard(
  wikiText: string,
  html: string,
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
    await navigator.clipboard.write([
      new ClipboardItem({
        'text/plain': new Blob([wikiText], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      }),
    ]);
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(wikiText);
    return;
  }
  throw new Error('当前浏览器不支持复制到剪贴板');
}

function ensureHeadingId(
  view: EditorView,
  headingPos: number,
  node: ProseMirrorNode,
): string {
  const existing = readHeadingId(node);
  if (existing) {
    return existing;
  }
  const headingId = `heading-${crypto.randomUUID()}`;
  view.dispatch(
    view.state.tr.setNodeMarkup(headingPos, undefined, {
      ...node.attrs,
      headingId,
    }),
  );
  return headingId;
}

function createCopyButton(
  view: EditorView,
  headingPos: number,
  options: NotebookHeadingCopyLinkOptions,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'notebook-heading-copy-link-button';
  button.contentEditable = 'false';
  button.setAttribute('aria-label', '复制标题链接');
  button.setAttribute('title', '复制标题链接');
  button.innerHTML =
    '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M6.3 9.7a.75.75 0 0 1 0-1.06l2.4-2.4a2.5 2.5 0 1 1 3.54 3.54l-1.2 1.2a.75.75 0 0 1-1.06-1.06l1.2-1.2a1 1 0 1 0-1.42-1.42L7.36 8.64a.75.75 0 0 1-1.06 0Zm3.4-3.4a.75.75 0 0 1 0 1.06l-2.4 2.4a2.5 2.5 0 1 1-3.54-3.54l1.2-1.2A.75.75 0 0 1 6.02 6.3l-1.2 1.2a1 1 0 1 0 1.42 1.42l2.4-2.4a.75.75 0 0 1 1.06 0Z"/></svg>';

  button.addEventListener('mousedown', (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    void copyHeadingLink(view, headingPos, options);
  });

  return button;
}

async function copyHeadingLink(
  view: EditorView,
  headingPos: number,
  options: NotebookHeadingCopyLinkOptions,
): Promise<void> {
  const node = view.state.doc.nodeAt(headingPos);
  if (!node || node.type.name !== 'heading') {
    options.onCopyFailed?.('未找到标题');
    return;
  }

  const headingTitle = node.textContent.trim();
  const notebookTitle = options.getNotebookTitle().trim();
  const notebookId = options.getNotebookId().trim();
  if (!headingTitle) {
    options.onCopyFailed?.('标题为空，无法复制链接');
    return;
  }
  if (!notebookTitle || !notebookId) {
    options.onCopyFailed?.('当前笔记信息不完整，无法复制链接');
    return;
  }

  const headingId = ensureHeadingId(view, headingPos, node);
  try {
    await writeHeadingLinkClipboard(
      buildWikiText(notebookTitle, headingTitle),
      buildLinkHtml(notebookId, notebookTitle, headingId, headingTitle),
    );
    options.onCopied?.();
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : '复制失败';
    options.onCopyFailed?.(msg);
  }
}

function buildDecorations(
  doc: ProseMirrorNode,
  options: NotebookHeadingCopyLinkOptions,
): DecorationSet {
  const decorations: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name !== 'heading') {
      return;
    }
    decorations.push(
      Decoration.widget(
        pos + node.nodeSize - 1,
        (view) => createCopyButton(view, pos, options),
        {
          key: `heading-copy-link-${pos}`,
          side: 1,
        },
      ),
    );
  });
  return DecorationSet.create(doc, decorations);
}

export const NotebookHeadingCopyLink = Extension.create<NotebookHeadingCopyLinkOptions>({
  name: 'notebookHeadingCopyLink',

  addOptions() {
    return {
      getNotebookId: () => '',
      getNotebookTitle: () => '',
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;
    return [
      new Plugin<DecorationSet>({
        key: headingCopyLinkKey,
        state: {
          init: (_, state) => buildDecorations(state.doc, options),
          apply: (tr, previous) => {
            if (!tr.docChanged) {
              return previous;
            }
            return buildDecorations(tr.doc, options);
          },
        },
        props: {
          decorations: (state) =>
            headingCopyLinkKey.getState(state) ?? DecorationSet.empty,
        },
      }),
    ];
  },
});
