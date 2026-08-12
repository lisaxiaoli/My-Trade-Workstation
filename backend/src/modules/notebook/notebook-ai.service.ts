import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { callArkResponses } from '../../common/utils/ark-responses';

export interface StructureNotebookTextResult {
  markdown: string;
}

const STRUCTURE_PROMPT = `你是外贸工作笔记排版助手。请将用户给出的纯文本整理为结构清晰的 Markdown：
1. 用 # / ## / ###（必要时可用更深层 ####）标出标题层级，不要凭空增加原文没有的章节
2. 正文用普通段落；条目用 - 或 1. 列表
3. 对「注意事项 / 风险提示 / 建议 / 重要提示 / 备注」等强调段落，用高亮块围栏包裹（类型仅 info/tip/warning/danger/note），格式：
:::warning 可选标题
注意内容（可多行、可含列表）
:::
默认折叠块在首行 variant 后加 collapsed，如 :::warning collapsed 标题
4. 保留原文关键信息，不要编造内容，不要翻译
5. 不要输出除 Markdown 以外的解释，不要用 \`\`\` 代码围栏包裹全文

待整理文本：
`;

@Injectable()
export class NotebookAiService {
  private readonly logger = new Logger(NotebookAiService.name);

  constructor(private readonly configService: ConfigService) {}

  async structureText(text: string): Promise<StructureNotebookTextResult> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new BadRequestException('文本不能为空');
    }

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

    const raw = await callArkResponses({
      apiKey,
      baseUrl,
      model,
      content: [{ type: 'input_text', text: `${STRUCTURE_PROMPT}${trimmed}` }],
      logLabel: 'NotebookAi',
      emptyMessage: '模型未返回排版结果，请重试',
    });

    const markdown = this.stripFence(raw);
    if (!markdown) {
      throw new BadRequestException('模型未返回有效 Markdown');
    }

    this.logger.log(`[NotebookAi] 智能排版完成 → chars=${markdown.length}`);
    return { markdown };
  }

  private stripFence(text: string): string {
    const trimmed = text.trim();
    const fenced = trimmed.match(/^```(?:markdown|md)?\s*([\s\S]*?)```$/i);
    if (fenced) {
      return fenced[1].trim();
    }
    return trimmed;
  }
}
