import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  callArkResponses,
  type ArkInputPart,
} from '../../common/utils/ark-responses';

export interface ExtractedPromptTemplate {
  titleSuggestion: string;
  sourceText: string;
  templateBody: string;
  variables: Array<{
    key: string;
    label: string;
    sample?: string;
  }>;
}

interface ArkExtractJson {
  titleSuggestion?: unknown;
  sourceText?: unknown;
  templateBody?: unknown;
  variables?: unknown;
}

const EXTRACT_PROMPT = `你是外贸提示词模板助手。请阅读图片中的提示词/文案，完成：
1. 准确提取图片中的完整原文（不要编造图片没有的内容）
2. 将其中身份角色、具体专名、公司名、产品、数量、价格、日期、联系方式等可替换内容替换为 {{key}} 变量
3. “你是一个/一名/一位…”或“请扮演…”中的角色必须使用 {{role}}，label 固定为“身份角色”；其它 key 使用英文蛇形小写（如 customer_name、product、quantity）
4. 给出每个变量的中文 label，以及 sample（取原文中的实际值）
5. 给一个不超过 40 字的中文标题建议

严格只输出一个 JSON 对象，不要 Markdown 代码块，不要其它说明。格式：
{"titleSuggestion":"...","sourceText":"...","templateBody":"...","variables":[{"key":"...","label":"...","sample":"..."}]}`;

const FORMAT_PROMPT = `你是外贸提示词模板助手。请根据用户给出的提示词原文，完成：
1. 保留原意，将身份角色、具体专名、公司名、产品、数量、价格、日期、联系方式等可替换内容替换为 {{key}}
2. “你是一个/一名/一位…”或“请扮演…”中的角色必须使用 {{role}}，label 固定为“身份角色”；其它 key 使用英文蛇形小写
3. 给出变量 label（中文）与 sample（原文中的值）
4. 给一个不超过 40 字的中文标题建议
不要编造原文没有的内容。

严格只输出一个 JSON 对象，不要 Markdown 代码块。格式：
{"titleSuggestion":"...","sourceText":"...","templateBody":"...","variables":[{"key":"...","label":"...","sample":"..."}]}`;

@Injectable()
export class ArkPromptExtractService {
  constructor(private readonly configService: ConfigService) {}

  async extractFromImage(
    file: Express.Multer.File,
  ): Promise<ExtractedPromptTemplate> {
    this.ensureImageFile(file);
    const dataUrl = this.toDataUrl(file);
    const raw = await this.callResponses([
      { type: 'input_image', image_url: dataUrl },
      { type: 'input_text', text: EXTRACT_PROMPT },
    ]);
    return this.parseAndNormalize(raw, undefined);
  }

  async autoFormatFromText(sourceText: string): Promise<ExtractedPromptTemplate> {
    const text = sourceText.trim();
    if (!text) {
      throw new BadRequestException('原始提示词不能为空');
    }
    const raw = await this.callResponses([
      {
        type: 'input_text',
        text: `${FORMAT_PROMPT}\n\n原文：\n${text}`,
      },
    ]);
    return this.parseAndNormalize(raw, text);
  }

  private async callResponses(content: ArkInputPart[]): Promise<string> {
    const apiKey = this.configService.get<string>('ARK_API_KEY')?.trim();
    const baseUrl =
      this.configService.get<string>('ARK_BASE_URL')?.trim() ||
      'https://ark.cn-beijing.volces.com/api/v3';
    const model =
      this.configService.get<string>('ARK_MODEL')?.trim() ||
      'doubao-seed-2-0-lite-260428';

    if (!apiKey) {
      throw new ServiceUnavailableException(
        '未配置 ARK_API_KEY，请在 backend/.env 中填写火山方舟 API Key',
      );
    }

    return callArkResponses({
      apiKey,
      baseUrl,
      model,
      content,
      logLabel: 'ArkPromptExtract',
      emptyMessage: '模型未返回有效内容，请换一张更清晰的图片重试',
    });
  }

  private parseAndNormalize(
    raw: string,
    fallbackSource?: string,
  ): ExtractedPromptTemplate {
    const jsonText = this.stripCodeFence(raw);
    let parsed: ArkExtractJson;
    try {
      parsed = JSON.parse(jsonText) as ArkExtractJson;
    } catch {
      throw new BadRequestException('模型返回不是合法 JSON，请重试');
    }

    const sourceText =
      (typeof parsed.sourceText === 'string' ? parsed.sourceText.trim() : '') ||
      fallbackSource?.trim() ||
      '';
    const templateBody =
      typeof parsed.templateBody === 'string' ? parsed.templateBody.trim() : '';
    const titleSuggestion =
      typeof parsed.titleSuggestion === 'string'
        ? parsed.titleSuggestion.trim().slice(0, 200)
        : '';

    if (!sourceText || !templateBody) {
      throw new BadRequestException('模型未提取到完整提示词，请换图或手动粘贴');
    }

    const variables = this.normalizeVariables(parsed.variables);
    this.ensureVariableConsistency(templateBody, variables);

    return {
      titleSuggestion: titleSuggestion || '未命名模板',
      sourceText,
      templateBody,
      variables,
    };
  }

  private normalizeVariables(
    value: unknown,
  ): ExtractedPromptTemplate['variables'] {
    if (!Array.isArray(value)) {
      return [];
    }
    const result: ExtractedPromptTemplate['variables'] = [];
    const seen = new Set<string>();

    for (const item of value) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const key = typeof record.key === 'string' ? record.key.trim() : '';
      const label = typeof record.label === 'string' ? record.label.trim() : '';
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key) || !label) {
        continue;
      }
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const sample =
        typeof record.sample === 'string' ? record.sample.trim() : undefined;
      result.push({
        key,
        label: label.slice(0, 100),
        ...(sample ? { sample: sample.slice(0, 200) } : {}),
      });
    }
    return result;
  }

  private ensureVariableConsistency(
    templateBody: string,
    variables: ExtractedPromptTemplate['variables'],
  ): void {
    const used = new Set<string>();
    const re = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
    let match: RegExpExecArray | null = re.exec(templateBody);
    while (match) {
      used.add(match[1]);
      match = re.exec(templateBody);
    }

    const declared = new Set(variables.map((item) => item.key));
    for (const key of used) {
      if (!declared.has(key)) {
        variables.push({ key, label: key });
      }
    }
    for (let i = variables.length - 1; i >= 0; i -= 1) {
      if (!used.has(variables[i].key)) {
        variables.splice(i, 1);
      }
    }
  }

  private stripCodeFence(text: string): string {
    const trimmed = text.trim();
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
    if (fenced) {
      return fenced[1].trim();
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return trimmed.slice(firstBrace, lastBrace + 1);
    }
    return trimmed;
  }

  private ensureImageFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('请选择要上传的图片');
    }
    const allowed = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ]);
    if (!allowed.has(file.mimetype)) {
      throw new BadRequestException('仅支持 JPEG、PNG、WebP、GIF 图片');
    }
    const maxSize =
      Number(this.configService.get<string>('UPLOAD_MAX_SIZE')) ||
      5 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new BadRequestException(
        `图片过大，请压缩到 ${Math.floor(maxSize / 1024 / 1024)}MB 以内`,
      );
    }
  }

  private toDataUrl(file: Express.Multer.File): string {
    const base64 = file.buffer.toString('base64');
    return `data:${file.mimetype};base64,${base64}`;
  }
}
