import { marked } from 'marked';
import type { Fragment, Node as ProseMirrorNode } from '@tiptap/pm/model';
import {
  NOTEBOOK_CALLOUT_DEFAULT_VARIANT,
  normalizeCalloutVariant,
  type NotebookCalloutVariant,
} from '@/lib/notebook-callout-extension';

const CALLOUT_FENCE_OPEN = /^:::(info|tip|warning|danger|note)(?:\s+(.*))?$/;
const CALLOUT_FENCE_CLOSE = /^:::\s*$/;

/** GitHub Alerts → 内部 variant */
const GITHUB_ALERT_MAP: Readonly<Record<string, NotebookCalloutVariant>> = {
  NOTE: 'note',
  TIP: 'tip',
  IMPORTANT: 'info',
  WARNING: 'warning',
  CAUTION: 'danger',
};

interface CalloutFenceMeta {
  title: string;
  collapsed: boolean;
}

/** 是否含高亮块 Markdown 语法 */
export function hasCalloutMarkdown(text: string): boolean {
  const sample = text.trim();
  if (/^:::(info|tip|warning|danger|note)(?:\s|$)/m.test(sample)) {
    return true;
  }
  return /^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/im.test(sample);
}

/**
 * 将 :::variant ... ::: 与 GitHub [!TYPE] 引用块预处理为 HTML，
 * 供 Tiptap DOMParser 解析为 callout 节点。
 */
export function preprocessCalloutsToHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  const withGithub = convertGithubAlertsToHtml(normalized);
  return convertCalloutFencesToHtml(withGithub);
}

function convertGithubAlertsToHtml(src: string): string {
  const lines = src.split('\n');
  const out: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const alertMatch = lines[index].match(/^>\s*\[!(\w+)\]\s*$/i);
    if (!alertMatch) {
      out.push(lines[index]);
      index += 1;
      continue;
    }

    const variant = mapGithubAlert(alertMatch[1]);
    const bodyLines: string[] = [];
    index += 1;
    while (index < lines.length && /^>\s?/.test(lines[index])) {
      bodyLines.push(lines[index].replace(/^>\s?/, ''));
      index += 1;
    }

    const rawBody = bodyLines.join('\n');
    const { title, body } = extractBoldTitleLine(rawBody);
    out.push(buildCalloutHtml(variant, body, title, false));
  }

  return out.join('\n');
}

function convertCalloutFencesToHtml(src: string): string {
  const lines = src.split('\n');
  const out: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const openMatch = lines[index].match(CALLOUT_FENCE_OPEN);
    if (!openMatch) {
      out.push(lines[index]);
      index += 1;
      continue;
    }

    const variant = openMatch[1] as NotebookCalloutVariant;
    const meta = parseFenceMeta(openMatch[2] ?? '');
    const bodyLines: string[] = [];
    index += 1;
    while (index < lines.length && !CALLOUT_FENCE_CLOSE.test(lines[index])) {
      bodyLines.push(lines[index]);
      index += 1;
    }
    if (index < lines.length) {
      index += 1;
    }

    out.push(
      buildCalloutHtml(variant, bodyLines.join('\n'), meta.title, meta.collapsed),
    );
  }

  return out.join('\n');
}

function parseFenceMeta(raw: string): CalloutFenceMeta {
  const rest = raw.trim();
  if (!rest) {
    return { title: '', collapsed: false };
  }
  if (rest === 'collapsed') {
    return { title: '', collapsed: true };
  }
  if (rest.startsWith('collapsed ')) {
    return { title: rest.slice('collapsed '.length).trim().slice(0, 100), collapsed: true };
  }
  return { title: rest.slice(0, 100), collapsed: false };
}

function extractBoldTitleLine(body: string): { title: string; body: string } {
  const lines = body.split('\n');
  const first = lines[0]?.trim() ?? '';
  const boldMatch = first.match(/^\*\*(.+)\*\*$/);
  if (boldMatch) {
    return {
      title: boldMatch[1].trim().slice(0, 100),
      body: lines.slice(1).join('\n').trim(),
    };
  }
  return { title: '', body: body.trim() };
}

function mapGithubAlert(raw: string): NotebookCalloutVariant {
  const mapped = GITHUB_ALERT_MAP[raw.toUpperCase()];
  return mapped ?? NOTEBOOK_CALLOUT_DEFAULT_VARIANT;
}

function buildCalloutHtml(
  variant: NotebookCalloutVariant,
  bodyMarkdown: string,
  title: string,
  collapsed: boolean,
): string {
  const body = bodyMarkdown.trim();
  const innerHtml =
    body.length > 0
      ? (marked.parse(body, { async: false, gfm: true, breaks: false }) as string)
      : '<p></p>';
  const trimmedInner = typeof innerHtml === 'string' ? innerHtml.trim() : '<p></p>';
  const titleAttr = title ? ` data-title="${escapeHtmlAttr(title)}"` : '';
  const collapsedAttr = collapsed ? ' data-collapsed="true"' : ' data-collapsed="false"';
  return `<div data-callout="true" data-variant="${variant}" class="notebook-callout"${titleAttr}${collapsedAttr}>${trimmedInner}</div>`;
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function serializeFenceMeta(title: string, collapsed: boolean): string {
  const trimmedTitle = title.trim();
  if (collapsed && trimmedTitle) {
    return `collapsed ${trimmedTitle}`;
  }
  if (collapsed) {
    return 'collapsed';
  }
  return trimmedTitle;
}

/** 将选区 Fragment 序列化为 Markdown（高亮块用 ::: 围栏） */
export function fragmentToMarkdown(fragment: Fragment): string {
  const parts: string[] = [];
  fragment.forEach((node) => {
    parts.push(nodeToMarkdown(node));
  });
  return parts.join('\n\n').trim();
}

function nodeToMarkdown(node: ProseMirrorNode): string {
  const name = node.type.name;

  if (name === 'callout') {
    const variant = normalizeCalloutVariant(node.attrs.variant);
    const title = typeof node.attrs.title === 'string' ? node.attrs.title.trim() : '';
    const collapsed = node.attrs.collapsed === true;
    const meta = serializeFenceMeta(title, collapsed);
    const openLine = meta ? `:::${variant} ${meta}` : `:::${variant}`;
    const inner = serializeBlockChildren(node);
    return `${openLine}\n${inner}\n:::`;
  }

  if (name === 'paragraph') {
    return inlineContentToMarkdown(node);
  }

  if (name === 'heading') {
    const level = typeof node.attrs.level === 'number' ? node.attrs.level : 1;
    const hashes = '#'.repeat(Math.min(Math.max(level, 1), 9));
    return `${hashes} ${inlineContentToMarkdown(node)}`;
  }

  if (name === 'bulletList') {
    return serializeListItems(node, '-');
  }

  if (name === 'orderedList') {
    return serializeOrderedListItems(node);
  }

  if (name === 'taskList') {
    return serializeTaskListItems(node);
  }

  if (name === 'blockquote') {
    return node.content.content
      .map((child) => `> ${nodeToMarkdown(child).replace(/\n/g, '\n> ')}`)
      .join('\n');
  }

  if (name === 'codeBlock') {
    const lang =
      typeof node.attrs.language === 'string' && node.attrs.language
        ? node.attrs.language
        : '';
    return `\`\`\`${lang}\n${node.textContent}\n\`\`\``;
  }

  if (name === 'horizontalRule') {
    return '---';
  }

  if (node.isBlock && node.content.size > 0) {
    return serializeBlockChildren(node);
  }

  return node.textContent;
}

function serializeBlockChildren(node: ProseMirrorNode): string {
  return node.content.content.map((child) => nodeToMarkdown(child)).join('\n\n');
}

function serializeListItems(node: ProseMirrorNode, bullet: string): string {
  return node.content.content
    .map((item) => {
      const lines = item.content.content.map((child) => nodeToMarkdown(child));
      return `${bullet} ${lines.join('\n').replace(/\n/g, `\n${bullet} `)}`;
    })
    .join('\n');
}

function serializeOrderedListItems(node: ProseMirrorNode): string {
  return node.content.content
    .map((item, index) => {
      const lines = item.content.content.map((child) => nodeToMarkdown(child));
      const prefix = `${index + 1}. `;
      return `${prefix}${lines.join('\n').replace(/\n/g, `\n${' '.repeat(prefix.length)}`)}`;
    })
    .join('\n');
}

function serializeTaskListItems(node: ProseMirrorNode): string {
  return node.content.content
    .map((item) => {
      const checked = item.attrs.checked === true;
      const marker = checked ? '- [x]' : '- [ ]';
      const lines = item.content.content.map((child) => nodeToMarkdown(child));
      return `${marker} ${lines.join('\n').replace(/\n/g, `\n${' '.repeat(marker.length + 1)}`)}`;
    })
    .join('\n');
}

function inlineContentToMarkdown(node: ProseMirrorNode): string {
  const chunks: string[] = [];
  node.content.forEach((child) => {
    if (child.isText) {
      let text = child.text ?? '';
      const marks = child.marks;
      for (const mark of marks) {
        if (mark.type.name === 'bold') {
          text = `**${text}**`;
        } else if (mark.type.name === 'italic') {
          text = `*${text}*`;
        } else if (mark.type.name === 'underline') {
          text = `<u>${text}</u>`;
        } else if (mark.type.name === 'strike') {
          text = `~~${text}~~`;
        } else if (mark.type.name === 'code') {
          text = `\`${text}\``;
        } else if (mark.type.name === 'link') {
          const href = typeof mark.attrs.href === 'string' ? mark.attrs.href : '';
          text = `[${text}](${href})`;
        }
      }
      chunks.push(text);
      return;
    }
    if (child.type.name === 'hardBreak') {
      chunks.push('\n');
      return;
    }
    if (child.type.name === 'notebookLink') {
      const linkTitle =
        typeof child.attrs.title === 'string' ? child.attrs.title.trim() : '';
      const headingTitle =
        typeof child.attrs.headingTitle === 'string'
          ? child.attrs.headingTitle.trim()
          : '';
      if (linkTitle) {
        chunks.push(
          headingTitle ? `[[${linkTitle}#${headingTitle}]]` : `[[${linkTitle}]]`,
        );
      }
    }
  });
  return chunks.join('');
}
