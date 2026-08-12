import { BadRequestException, Logger } from '@nestjs/common';

export type ArkInputPart =
  | { type: 'input_image'; image_url: string }
  | { type: 'input_text'; text: string };

export interface CallArkResponsesOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  content: ArkInputPart[];
  /** 日志前缀，如 ArkPromptExtract */
  logLabel?: string;
  emptyMessage?: string;
}

const logger = new Logger('ArkResponses');

export async function callArkResponses(
  options: CallArkResponsesOptions,
): Promise<string> {
  const label = options.logLabel ?? 'ArkResponses';
  const baseUrl = options.baseUrl.replace(/\/$/, '');
  const url = `${baseUrl}/responses`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${options.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model,
        input: [
          {
            role: 'user',
            content: options.content,
          },
        ],
      }),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : '网络错误';
    logger.error(`[${label}] 请求失败 → ${msg}`);
    throw new BadRequestException(`豆包调用失败：${msg}`);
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
  logger.log(`[${label}] 调用成功 → model=${options.model}`);
  return text;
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
