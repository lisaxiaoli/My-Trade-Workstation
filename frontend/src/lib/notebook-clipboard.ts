import {
  looksLikeMarkdown,
  markdownToHtml,
} from '@/lib/notebook-markdown';
import {
  looksLikeStructuredPlainText,
  plainTextToStructuredMarkdown,
} from '@/lib/notebook-plain-structure';

const BLOCK_TAGS = new Set([
  'p',
  'div',
  'section',
  'article',
  'header',
  'footer',
  'li',
  'ul',
  'ol',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'h7',
  'h8',
  'h9',
  'tr',
  'blockquote',
  'pre',
  'table',
  'thead',
  'tbody',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
]);

const NUMBER_MARKER = /^(\d{1,3})([.、．)])\s*/;
const CN_ENUM_MARKER = /^([一二三四五六七八九十]{1,3})、\s*/;

export function normalizeClipboardNewlines(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\u2028|\u2029/g, '\n')
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '');
}

function unwrapClipboardHtml(html: string): string {
  const start = html.indexOf('<!--StartFragment-->');
  const end = html.indexOf('<!--EndFragment-->');
  if (start >= 0 && end > start) {
    return html.slice(start + '<!--StartFragment-->'.length, end);
  }
  return html;
}

function isBlockTag(tag: string): boolean {
  return BLOCK_TAGS.has(tag);
}

function serializeNodeText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.nodeValue ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'script' || tag === 'style' || tag === 'noscript') {
    return '';
  }
  if (tag === 'br' || tag === 'hr') {
    return '\n';
  }
  if (el.classList.contains('Apple-interchange-newline')) {
    return '\n';
  }

  let out = '';
  for (const child of Array.from(el.childNodes)) {
    out += serializeNodeText(child);
  }
  if (isBlockTag(tag) && !out.endsWith('\n')) {
    out += '\n';
  }
  return out;
}

/** 从 HTML 抽出纯文本，块级标签与 br 转为换行，并保留文本节点里的 \n */
export function htmlToPlainWithBreaks(html: string): string {
  if (!html.trim()) {
    return '';
  }
  const doc = new DOMParser().parseFromString(unwrapClipboardHtml(html), 'text/html');
  return serializeNodeText(doc.body).replace(/\n{3,}/g, '\n\n').trim();
}

function countLines(text: string): number {
  if (!text.trim()) {
    return 0;
  }
  return text.split('\n').filter((line) => line.trim().length > 0).length;
}

function countHtmlBlockBreaks(html: string): number {
  const source = unwrapClipboardHtml(html);
  const blocks = source.match(/<(p|div|li|h[1-9]|blockquote|tr|br)\b/gi);
  return blocks?.length ?? 0;
}

function htmlHasNewlinesInText(html: string): boolean {
  const doc = new DOMParser().parseFromString(unwrapClipboardHtml(html), 'text/html');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const value = walker.currentNode.nodeValue ?? '';
    if ((value.match(/\n/g) ?? []).length >= 1 && value.trim().length > 0) {
      return true;
    }
  }
  return false;
}

function hasProperRichHtml(html: string): boolean {
  if (/<(table|thead|tbody)\b/i.test(html)) {
    return true;
  }
  const listItems = html.match(/<li\b/gi);
  return /<(ol|ul)\b/i.test(html) && (listItems?.length ?? 0) >= 2;
}

function isSequential(nums: number[]): boolean {
  if (nums.length < 2) {
    return false;
  }
  for (let i = 1; i < nums.length; i += 1) {
    if (nums[i] !== nums[i - 1] + 1) {
      return false;
    }
  }
  return nums[0] <= 2;
}

function splitCollapsedMarkersInLine(line: string): string {
  const arabic = [...line.matchAll(/(?:^|\s+)(\d{1,2})([.、．)])\s+(?=\S)/g)];
  if (arabic.length >= 2) {
    const nums = arabic.map((item) => Number(item[1]));
    const valid = arabic.every((item) => {
      const after = line.slice((item.index ?? 0) + item[0].length);
      return after.length >= 1 && !/^\d/.test(after);
    });
    if (valid && isSequential(nums)) {
      const parts: string[] = [];
      let lastStart = 0;
      arabic.forEach((item, index) => {
        const start = item.index ?? 0;
        if (index === 0) {
          const prefix = line.slice(0, start).trim();
          if (prefix) {
            parts.push(prefix);
          }
        } else {
          parts.push(line.slice(lastStart, start).trim());
        }
        lastStart = start;
      });
      parts.push(line.slice(lastStart).trim());
      return parts.filter((part) => part.length > 0).join('\n');
    }
  }

  return line.replace(/(?<=\S)\s+(?=[一二三四五六七八九十]{1,3}、\S)/g, '\n');
}

/** 把挤在一行的「1. / 1、 / 一、」拆成多行 */
export function splitCollapsedListMarkers(text: string): string {
  return normalizeClipboardNewlines(text)
    .split('\n')
    .map((line) => splitCollapsedMarkersInLine(line))
    .join('\n');
}

/** 行首中文序号转为 Markdown 有序列表 / 无序列表 */
export function normalizeOrderedListMarkers(text: string): string {
  return text
    .split('\n')
    .map((line) => {
      const trimmed = line.trimEnd();
      const indent = line.match(/^\s*/)?.[0] ?? '';
      const body = trimmed.trimStart();
      const numbered = body.match(NUMBER_MARKER);
      if (numbered && !/^\d/.test(body.slice(numbered[0].length))) {
        return `${indent}${numbered[1]}. ${body.slice(numbered[0].length)}`;
      }
      if (CN_ENUM_MARKER.test(body)) {
        return `${indent}- ${body}`;
      }
      const bullet = body.match(/^[•·●▪►◆]\s+/);
      if (bullet) {
        return `${indent}- ${body.slice(bullet[0].length)}`;
      }
      return `${indent}${body}`;
    })
    .join('\n');
}

export function recoverPastedPlainText(plain: string, html: string): string {
  const fromPlain = normalizeClipboardNewlines(plain).trim();
  const fromHtml = htmlToPlainWithBreaks(html);
  const richer = countLines(fromHtml) > countLines(fromPlain) ? fromHtml : fromPlain;
  const split = splitCollapsedListMarkers(richer || fromPlain || fromHtml);
  return normalizeOrderedListMarkers(split).trim();
}

export function shouldUseRecoveredPaste(
  plain: string,
  html: string,
  recovered: string,
): boolean {
  if (!recovered) {
    return false;
  }
  if (html.includes('data-notebook-link')) {
    return false;
  }
  if (hasProperRichHtml(html) && !htmlHasNewlinesInText(html) && countHtmlBlockBreaks(html) >= 2) {
    return false;
  }

  const recoveredLines = countLines(recovered);
  const plainLines = countLines(normalizeClipboardNewlines(plain));
  const htmlBlocks = countHtmlBlockBreaks(html);
  const collapsedSplit = recoveredLines > Math.max(plainLines, 1);

  if (looksLikeMarkdown(recovered) || looksLikeStructuredPlainText(recovered)) {
    return true;
  }
  if (plainLines >= 2 && htmlBlocks <= 1) {
    return true;
  }
  if (htmlHasNewlinesInText(html) && htmlBlocks <= 1) {
    return true;
  }
  if (collapsedSplit && recoveredLines >= 2) {
    return true;
  }
  if (!html && recoveredLines >= 2) {
    return true;
  }
  return false;
}

export function recoveredTextToHtml(text: string): string {
  if (!text.trim()) {
    return '';
  }
  const source = looksLikeStructuredPlainText(text) && !looksLikeMarkdown(text)
    ? plainTextToStructuredMarkdown(text)
    : text;
  return markdownToHtml(source, { breaks: true });
}

/** 默认 HTML 粘贴前：把文本节点里的换行变成 <br>，避免被折叠成空格 */
export function preserveClipboardHtmlBreaks(html: string): string {
  if (!html.trim()) {
    return html;
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode as Text);
  }
  for (const node of nodes) {
    const value = node.nodeValue;
    if (!value || !value.includes('\n')) {
      continue;
    }
    if (node.parentElement?.closest('pre, code')) {
      continue;
    }
    const parts = value.split('\n');
    const fragment = doc.createDocumentFragment();
    parts.forEach((part, index) => {
      if (index > 0) {
        fragment.appendChild(doc.createElement('br'));
      }
      if (part) {
        fragment.appendChild(doc.createTextNode(part));
      }
    });
    node.parentNode?.replaceChild(fragment, node);
  }
  return doc.body.innerHTML;
}
