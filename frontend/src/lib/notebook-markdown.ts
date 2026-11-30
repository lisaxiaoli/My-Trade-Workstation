import { marked, type Tokens } from 'marked';
import {
  hasCalloutMarkdown,
  preprocessCalloutsToHtml,
} from '@/lib/notebook-callout-markdown';

/** 是否像 Markdown（避免普通纯文本被误结构化） */
export function looksLikeMarkdown(text: string): boolean {
  const sample = text.trim();
  if (sample.length < 2) {
    return false;
  }

  let score = 0;
  if (/^#{1,9}\s+\S/m.test(sample)) {
    score += 3;
  }
  if (/^\s{0,3}([-*+]|\d+[.,、．)])\s+\S/m.test(sample)) {
    score += 2;
  }
  if (/^\s{0,3}[-*+]\s+\[[ xX]\]\s+\S/m.test(sample)) {
    score += 2;
  }
  if (/^```[\s\S]*?```/m.test(sample)) {
    score += 2;
  }
  if (/\*\*[^*\n]+\*\*|__[^_\n]+__/.test(sample)) {
    score += 1;
  }
  if (/^\s{0,3}>\s+\S/m.test(sample)) {
    score += 1;
  }
  if (/\[[^\]]+\]\([^)]+\)/.test(sample)) {
    score += 1;
  }
  if (/^\s{0,3}(-{3,}|\*{3,}|_{3,})\s*$/m.test(sample)) {
    score += 1;
  }
  if (hasCalloutMarkdown(sample)) {
    score += 3;
  }

  return score >= 2;
}

export interface MarkdownToHtmlOptions {
  /** 单换行转为 <br>，用于豆包等来源恢复行结构 */
  breaks?: boolean;
}

/**
 * 将 Markdown 转为可供 Tiptap insertContent 的 HTML。
 * 支持 H1–H9、列表、待办框列表、引用、代码块、粗斜体、链接等。
 */
export function markdownToHtml(
  markdown: string,
  options: MarkdownToHtmlOptions = {},
): string {
  const normalized = markdown.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return '';
  }

  const withCallouts = preprocessCalloutsToHtml(normalized);
  const withDeepHeadings = preprocessDeepHeadings(withCallouts);

  const html = marked.parse(withDeepHeadings, {
    async: false,
    gfm: true,
    breaks: options.breaks === true,
  });

  return typeof html === 'string' ? html.trim() : '';
}

/**
 * marked 默认只吃到 H6；预先把 H7–H9 转成 HTML，避免被吃成普通段落。
 */
function preprocessDeepHeadings(src: string): string {
  return src.replace(/^(#{7,9})\s+(.+)$/gm, (_full, hashes: string, text: string) => {
    const level = hashes.length;
    const inline = marked.parseInline(text.trim(), { async: false });
    const inlineHtml = typeof inline === 'string' ? inline : text.trim();
    return `<h${level}>${inlineHtml}</h${level}>`;
  });
}

/** 配置 marked：限制标题最大层级展示语义（1–6 走标准 renderer） */
marked.use({
  renderer: {
    heading({ tokens, depth }: Tokens.Heading): string {
      const level = Math.min(Math.max(depth, 1), 6);
      const text = this.parser.parseInline(tokens);
      return `<h${level}>${text}</h${level}>\n`;
    },
  },
});
