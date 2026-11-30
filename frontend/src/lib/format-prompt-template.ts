export interface PromptTemplateVariableDef {
  key: string;
  label: string;
  sample?: string;
}

export interface FormatPromptResult {
  templateBody: string;
  variables: PromptTemplateVariableDef[];
}

const MIN_LEN = 2;
const MAX_LEN = 80;
const EXISTING_PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
const FILL_PLACEHOLDER_RE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

interface CandidateMatch {
  start: number;
  end: number;
  /** 用于替换进模板的原文片段（含引号等外层） */
  fullText: string;
  /** 变量展示用的内容（去掉外层引号） */
  innerText: string;
  /** 已有 {{key}} 时保留原 key */
  existingKey?: string;
  /** 标准业务变量可指定固定 key */
  keyHint?: string;
  /** 标准业务变量可指定中文名称 */
  labelHint?: string;
}

function isValidLength(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length >= MIN_LEN && trimmed.length <= MAX_LEN;
}

function collectQuotedCandidates(source: string): CandidateMatch[] {
  const patterns: RegExp[] = [
    /「([^」]{2,80})」/g,
    /『([^』]{2,80})』/g,
    /【([^】]{2,80})】/g,
    /"([^"]{2,80})"/g,
    /'([^']{2,80})'/g,
    /\[([^\]\n]{2,80})\]/g,
  ];

  const results: CandidateMatch[] = [];
  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null = pattern.exec(source);
    while (match) {
      const fullText = match[0];
      const innerText = match[1].trim();
      if (isValidLength(innerText) && !/^\d+$/.test(innerText)) {
        results.push({
          start: match.index,
          end: match.index + fullText.length,
          fullText,
          innerText,
        });
      }
      match = pattern.exec(source);
    }
  }
  return results;
}

/** 识别“你是一个/一名/一位…”以及“请扮演…”中的身份角色 */
function collectRoleCandidates(source: string): CandidateMatch[] {
  const patterns: RegExp[] = [
    /你是(?:一个|一名|一位)\s*([^，。；;！!\n]{2,80})/g,
    /请扮演(?:一个|一名|一位)?\s*([^，。；;！!\n]{2,80})/g,
    /角色设定\s*[：:]\s*([^，。；;！!\n]{2,80})/g,
  ];
  const results: CandidateMatch[] = [];

  for (const pattern of patterns) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null = pattern.exec(source);
    while (match) {
      const captured = match[1];
      const innerText = captured.trim();
      if (isValidLength(innerText)) {
        const relativeStart = match[0].indexOf(captured);
        const leadingWhitespace = captured.length - captured.trimStart().length;
        const start = match.index + relativeStart + leadingWhitespace;
        results.push({
          start,
          end: start + innerText.length,
          fullText: innerText,
          innerText,
          keyHint: 'role',
          labelHint: '身份角色',
        });
      }
      match = pattern.exec(source);
    }
  }

  return results;
}

function collectExistingPlaceholders(source: string): CandidateMatch[] {
  const results: CandidateMatch[] = [];
  EXISTING_PLACEHOLDER_RE.lastIndex = 0;
  let match: RegExpExecArray | null = EXISTING_PLACEHOLDER_RE.exec(source);
  while (match) {
    results.push({
      start: match.index,
      end: match.index + match[0].length,
      fullText: match[0],
      innerText: match[1],
      existingKey: match[1],
    });
    match = EXISTING_PLACEHOLDER_RE.exec(source);
  }
  return results;
}

function overlaps(a: CandidateMatch, b: CandidateMatch): boolean {
  return a.start < b.end && b.start < a.end;
}

/** 按优先级去重：已有占位符优先，再按出现位置 */
function pickNonOverlapping(candidates: CandidateMatch[]): CandidateMatch[] {
  const sorted = [...candidates].sort((a, b) => {
    const aPri = a.existingKey ? 0 : a.keyHint ? 1 : 2;
    const bPri = b.existingKey ? 0 : b.keyHint ? 1 : 2;
    if (aPri !== bPri) {
      return aPri - bPri;
    }
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    return b.end - a.end;
  });

  const selected: CandidateMatch[] = [];
  for (const item of sorted) {
    if (selected.some((prev) => overlaps(prev, item))) {
      continue;
    }
    selected.push(item);
  }
  return selected.sort((a, b) => a.start - b.start);
}

function slugifyKey(text: string, index: number): string {
  const ascii = text
    .replace(/[^\w]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(ascii) && ascii.length <= 40) {
    return ascii;
  }
  return `var${index}`;
}

function truncateLabel(text: string, max = 40): string {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 1)}…`;
}

/**
 * 将原文按规则格式化为带 {{key}} 的模板
 */
export function formatPromptToTemplate(sourceText: string): FormatPromptResult {
  const source = sourceText;
  if (!source.trim()) {
    return { templateBody: '', variables: [] };
  }

  const candidates = pickNonOverlapping([
    ...collectExistingPlaceholders(source),
    ...collectRoleCandidates(source),
    ...collectQuotedCandidates(source),
  ]);

  const sampleToKey = new Map<string, string>();
  const variables: PromptTemplateVariableDef[] = [];
  let autoIndex = 1;

  const allocateKey = (candidate: CandidateMatch): string => {
    if (candidate.existingKey) {
      return candidate.existingKey;
    }
    if (candidate.keyHint) {
      return candidate.keyHint;
    }
    const sampleKey = candidate.innerText;
    const reused = sampleToKey.get(sampleKey);
    if (reused) {
      return reused;
    }
    let key = slugifyKey(sampleKey, autoIndex);
    const used = new Set(variables.map((item) => item.key));
    while (used.has(key)) {
      autoIndex += 1;
      key = `var${autoIndex}`;
    }
    sampleToKey.set(sampleKey, key);
    autoIndex += 1;
    return key;
  };

  // 从后往前替换，避免位移
  let templateBody = source;
  const ordered = [...candidates].sort((a, b) => b.start - a.start);
  const keyByRange = new Map<string, string>();

  for (const candidate of ordered) {
    const key = allocateKey(candidate);
    keyByRange.set(`${candidate.start}:${candidate.end}`, key);
    templateBody =
      templateBody.slice(0, candidate.start) +
      `{{${key}}}` +
      templateBody.slice(candidate.end);
  }

  // 按原文出现顺序建立 variables
  for (const candidate of candidates) {
    const key = keyByRange.get(`${candidate.start}:${candidate.end}`);
    if (!key) {
      continue;
    }
    if (variables.some((item) => item.key === key)) {
      continue;
    }
    variables.push({
      key,
      label:
        candidate.labelHint ??
        (key === 'role' ? '身份角色' : truncateLabel(candidate.innerText)),
      sample: candidate.existingKey ? undefined : candidate.innerText,
    });
  }

  return { templateBody, variables };
}

/**
 * 将选中文本标为新变量（若已是完整 {{key}} 则跳过）
 */
export function markSelectionAsVariable(
  templateBody: string,
  selectionStart: number,
  selectionEnd: number,
  variables: PromptTemplateVariableDef[],
  preferredKey?: string,
): FormatPromptResult | null {
  if (selectionStart < 0 || selectionEnd > templateBody.length || selectionStart >= selectionEnd) {
    return null;
  }

  const selected = templateBody.slice(selectionStart, selectionEnd);
  if (!selected.trim() || !isValidLength(selected.trim())) {
    return null;
  }

  // 选区已完全是占位符
  if (/^\{\{\s*[a-zA-Z_][a-zA-Z0-9_]*\s*\}\}$/.test(selected.trim())) {
    return null;
  }

  const used = new Set(variables.map((item) => item.key));
  let key =
    preferredKey && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(preferredKey)
      ? preferredKey
      : slugifyKey(selected.trim(), used.size + 1);
  let suffix = 1;
  const base = key;
  while (used.has(key)) {
    key = `${base}_${suffix}`;
    suffix += 1;
  }

  const nextBody =
    templateBody.slice(0, selectionStart) +
    `{{${key}}}` +
    templateBody.slice(selectionEnd);

  const nextVariables: PromptTemplateVariableDef[] = [
    ...variables,
    {
      key,
      label: truncateLabel(selected.trim()),
      sample: selected.trim(),
    },
  ];

  return { templateBody: nextBody, variables: nextVariables };
}

/**
 * 移除变量：将 {{key}} 还原为 sample 或 label
 */
export function removeVariable(
  templateBody: string,
  variables: PromptTemplateVariableDef[],
  key: string,
): FormatPromptResult {
  const target = variables.find((item) => item.key === key);
  const restore = target?.sample || target?.label || key;
  const nextBody = templateBody.replace(
    new RegExp(`\\{\\{\\s*${escapeRegExp(key)}\\s*\\}\\}`, 'g'),
    restore,
  );
  return {
    templateBody: nextBody,
    variables: variables.filter((item) => item.key !== key),
  };
}

/**
 * 重命名变量 key（同步替换模板正文）
 */
export function renameVariableKey(
  templateBody: string,
  variables: PromptTemplateVariableDef[],
  oldKey: string,
  newKey: string,
): FormatPromptResult | null {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(newKey)) {
    return null;
  }
  if (oldKey === newKey) {
    return { templateBody, variables };
  }
  if (variables.some((item) => item.key === newKey)) {
    return null;
  }

  const nextBody = templateBody.replace(
    new RegExp(`\\{\\{\\s*${escapeRegExp(oldKey)}\\s*\\}\\}`, 'g'),
    `{{${newKey}}}`,
  );
  const nextVariables = variables.map((item) =>
    item.key === oldKey ? { ...item, key: newKey } : item,
  );
  return { templateBody: nextBody, variables: nextVariables };
}

/**
 * 用变量值填充模板
 */
export function renderPromptTemplate(
  templateBody: string,
  values: Record<string, string>,
): string {
  FILL_PLACEHOLDER_RE.lastIndex = 0;
  return templateBody.replace(FILL_PLACEHOLDER_RE, (_full, key: string) => {
    const value = values[key];
    return value !== undefined && value !== '' ? value : `{{${key}}}`;
  });
}

export function extractPlaceholderKeys(templateBody: string): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  FILL_PLACEHOLDER_RE.lastIndex = 0;
  let match: RegExpExecArray | null = FILL_PLACEHOLDER_RE.exec(templateBody);
  while (match) {
    const key = match[1];
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
    match = FILL_PLACEHOLDER_RE.exec(templateBody);
  }
  return keys;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
