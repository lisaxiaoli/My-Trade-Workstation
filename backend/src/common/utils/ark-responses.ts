import { BadRequestException, Logger } from '@nestjs/common';

export type ArkInputPart =
  | { type: 'input_image'; image_url: string }
  | { type: 'input_text'; text: string };

export interface ArkWebSearchTool {
  type: 'web_search';
  max_keyword?: number;
  limit?: number;
  sources?: string[];
  user_location?: {
    type: 'approximate';
    country?: string;
    region?: string;
    city?: string;
  };
}

export type ArkToolChoice = 'auto' | 'none' | 'required' | { type: 'web_search' };

export interface ArkUrlCitation {
  title: string;
  url: string;
  publishTime: string;
  siteName: string;
}

export interface CallArkResponsesOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  content: ArkInputPart[];
  /** 日志前缀，如 ArkPromptExtract */
  logLabel?: string;
  emptyMessage?: string;
  tools?: ArkWebSearchTool[];
  toolChoice?: ArkToolChoice;
  maxToolCalls?: number;
  /** 不传则不主动超时，与原有调用一致 */
  timeoutMs?: number;
}

export interface ArkResponsesResult {
  text: string;
  citations: ArkUrlCitation[];
}

const logger = new Logger('ArkResponses');

export async function callArkResponses(
  options: CallArkResponsesOptions,
): Promise<string> {
  const result = await callArkResponsesDetailed(options);
  return result.text;
}

export async function callArkResponsesDetailed(
  options: CallArkResponsesOptions,
): Promise<ArkResponsesResult> {
  const label = options.logLabel ?? 'ArkResponses';
  const baseUrl = options.baseUrl.replace(/\/$/, '');
  const url = `${baseUrl}/responses`;
  const body: Record<string, unknown> = {
    model: options.model,
    input: [
      {
        role: 'user',
        content: options.content,
      },
    ],
  };
  if (options.tools && options.tools.length > 0) {
    body.tools = options.tools;
  }
  if (options.toolChoice) {
    body.tool_choice = options.toolChoice;
  }
  if (options.maxToolCalls) {
    body.max_tool_calls = options.maxToolCalls;
  }

  const controller = new AbortController();
  const timer =
    options.timeoutMs && options.timeoutMs > 0
      ? setTimeout(() => controller.abort(), options.timeoutMs)
      : null;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error: unknown) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    const msg = aborted
      ? '请求超时'
      : error instanceof Error
        ? error.message
        : '网络错误';
    logger.error(`[${label}] 请求失败 → ${msg}`);
    throw new BadRequestException(`豆包调用失败：${msg}`);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }

  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const errMsg = readArkErrorMessage(payload) || `HTTP ${response.status}`;
    logger.error(`[${label}] 接口错误 → ${errMsg}`);
    throw new BadRequestException(`豆包调用失败：${errMsg}`);
  }

  const text = extractArkOutputText(payload);
  if (!text.trim()) {
    throw new BadRequestException(
      options.emptyMessage ?? '模型未返回有效内容，请重试',
    );
  }
  const citations = extractUrlCitations(payload);
  logger.log(
    `[${label}] 调用成功 → model=${options.model} citations=${citations.length}`,
  );
  return { text, citations };
}

function readArkErrorMessage(payload: Record<string, unknown>): string {
  const error = payload.error;
  if (error && typeof error === 'object' && !Array.isArray(error)) {
    const message = (error as Record<string, unknown>).message;
    if (typeof message === 'string') {
      return message;
    }
  }
  if (typeof payload.message === 'string') {
    return payload.message;
  }
  return '';
}

function extractUrlCitations(value: unknown): ArkUrlCitation[] {
  const found: ArkUrlCitation[] = [];
  walkCitations(value, found, 0);
  const seen = new Set<string>();
  const unique: ArkUrlCitation[] = [];
  for (const item of found) {
    if (seen.has(item.url)) {
      continue;
    }
    seen.add(item.url);
    unique.push(item);
  }
  return unique;
}

function walkCitations(
  value: unknown,
  found: ArkUrlCitation[],
  depth: number,
): void {
  if (depth > 8 || value == null) {
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      walkCitations(item, found, depth + 1);
    }
    return;
  }
  if (typeof value !== 'object') {
    return;
  }
  const record = value as Record<string, unknown>;
  if (
    record.type === 'url_citation' &&
    typeof record.url === 'string' &&
    /^https?:\/\//i.test(record.url)
  ) {
    found.push({
      title: typeof record.title === 'string' ? record.title.trim() : '',
      url: record.url.trim(),
      publishTime:
        typeof record.publish_time === 'string' ? record.publish_time.trim() : '',
      siteName:
        typeof record.site_name === 'string' ? record.site_name.trim() : '',
    });
  }
  for (const child of Object.values(record)) {
    if (child && typeof child === 'object') {
      walkCitations(child, found, depth + 1);
    }
  }
}

function extractArkOutputText(response: Record<string, unknown>): string {
  if (typeof response.output_text === 'string' && response.output_text.trim()) {
    return response.output_text;
  }

  const chunks: string[] = [];
  const output = response.output;
  if (Array.isArray(output)) {
    for (const item of output) {
      if (!item || typeof item !== 'object') {
        continue;
      }
      const content = (item as Record<string, unknown>).content;
      if (!Array.isArray(content)) {
        continue;
      }
      for (const part of content) {
        if (!part || typeof part !== 'object') {
          continue;
        }
        const partRecord = part as Record<string, unknown>;
        if (
          (partRecord.type === 'output_text' || partRecord.type === 'text') &&
          typeof partRecord.text === 'string'
        ) {
          chunks.push(partRecord.text);
        }
      }
    }
  }
  return chunks.join('\n').trim();
}
