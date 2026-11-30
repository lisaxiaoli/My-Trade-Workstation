/**
 * 将「有轮廓的纯文本」（无 Markdown 标记）启发式转为 Markdown，
 * 再交给 markdownToHtml → Tiptap。
 */

const CN_CHAPTER = /^第[一二三四五六七八九十百千零〇两\d]+[章节编部分回]\s*/;
const CN_ENUM = /^[（(]?[一二三四五六七八九十]+[、.．)）]\s*/;
const CN_PAREN_ENUM = /^[（(][一二三四五六七八九十]+[)）]\s*/;
const NUM_SECTION = /^\d+(?:\.\d+){0,3}[、.．)]\s+\S/;
const BULLET = /^[•·●▪►◆]\s+\S|^[-*+]\s+\S/;
const ORDERED_ITEM = /^\d+[、.．)]\s+\S/;

export function looksLikeStructuredPlainText(text: string): boolean {
  const sample = text.replace(/\r\n?/g, '\n').trim();
  if (sample.length < 20) {
    return false;
  }

  const lines = sample
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return false;
  }

  let score = 0;
  let titleLike = 0;
  let orderedCount = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (CN_CHAPTER.test(line) || CN_ENUM.test(line) || CN_PAREN_ENUM.test(line)) {
      score += 2;
      titleLike += 1;
      continue;
    }
    if (ORDERED_ITEM.test(line)) {
      score += 1;
      orderedCount += 1;
      continue;
    }
    if (BULLET.test(line)) {
      score += 1;
      continue;
    }
    if (NUM_SECTION.test(line) && line.length <= 48) {
      score += 1;
      titleLike += 1;
      continue;
    }
    if (isShortTitleLine(line)) {
      const next = lines[i + 1];
      if (next && next.length >= 40) {
        score += 1;
        titleLike += 1;
      }
    }
  }

  if (orderedCount >= 2) {
    return true;
  }
  return score >= 3 && titleLike >= 1;
}

/** 纯文本 → 带标题/列表的 Markdown */
export function plainTextToStructuredMarkdown(text: string): string {
  const normalized = text.replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return '';
  }

  const rawLines = normalized.split('\n');
  const out: string[] = [];

  for (const raw of rawLines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      out.push('');
      continue;
    }

    if (CN_CHAPTER.test(trimmed)) {
      out.push(`# ${trimmed}`);
      continue;
    }

    if (CN_PAREN_ENUM.test(trimmed) && trimmed.length <= 48) {
      out.push(`### ${trimmed}`);
      continue;
    }

    if (CN_ENUM.test(trimmed) && trimmed.length <= 48) {
      out.push(`## ${trimmed}`);
      continue;
    }

    if (BULLET.test(trimmed)) {
      const body = trimmed.replace(/^[•·●▪►◆]\s+/, '').replace(/^[-*+]\s+/, '');
      out.push(`- ${body}`);
      continue;
    }

    if (NUM_SECTION.test(trimmed) && trimmed.length <= 48 && !isLongSentence(trimmed)) {
      const depth = (trimmed.match(/\./g) ?? []).length;
      const hashes = '#'.repeat(Math.min(2 + depth, 4));
      out.push(`${hashes} ${trimmed}`);
      continue;
    }

    if (ORDERED_ITEM.test(trimmed)) {
      const match = trimmed.match(/^(\d+)[、.．)]\s+(.*)$/);
      if (match && (isLongSentence(trimmed) || trimmed.length > 48)) {
        out.push(`${match[1]}. ${match[2]}`);
        continue;
      }
      if (match && trimmed.length <= 48) {
        out.push(`## ${trimmed}`);
        continue;
      }
    }

    if (isAllCapsTitle(trimmed)) {
      out.push(`# ${trimmed}`);
      continue;
    }

    // 仅带冒号的短行视为小标题，避免把普通短句误升为标题
    if (isShortTitleLine(trimmed) && /[:：]$/.test(trimmed)) {
      out.push(`## ${trimmed}`);
      continue;
    }

    out.push(trimmed);
  }

  return collapseBlankLines(out.join('\n'));
}

function isShortTitleLine(line: string): boolean {
  if (line.length === 0 || line.length > 36) {
    return false;
  }
  if (isLongSentence(line)) {
    return false;
  }
  if (/[:：]$/.test(line)) {
    return true;
  }
  return !/[.。！？;；,，]$/.test(line);
}

function isLongSentence(line: string): boolean {
  return /[.。！？;；]/.test(line) || line.length > 60;
}

function isAllCapsTitle(line: string): boolean {
  if (line.length < 3 || line.length > 40) {
    return false;
  }
  if (!/[A-Za-z]/.test(line)) {
    return false;
  }
  const letters = line.replace(/[^A-Za-z]/g, '');
  return letters.length >= 3 && letters === letters.toUpperCase();
}

function collapseBlankLines(src: string): string {
  return src.replace(/\n{3,}/g, '\n\n').trim();
}
