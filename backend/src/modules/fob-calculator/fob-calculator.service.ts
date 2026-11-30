import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  callArkResponsesDetailed,
  type ArkWebSearchTool,
} from '../../common/utils/ark-responses';
import { SearchFobLocalCostDto } from './dto/search-fob-local-cost.dto';
import { parseFobSearchPayload } from './fob-charge.parser';
import type { FobLocalCostSearchResult } from './fob-calculator.types';

const SEARCH_PROMPT = `你是中国出口 FOB 本地费用检索员。必须先使用联网搜索，只根据检索到的网页填写金额。
不要凭记忆报价，不要编造价格、链接或日期。海运费、目的港费用、关税不要收录。

只查找起运地 FOB local：
- 工厂到起运港的拖车费
- THC 码头操作费
- 文件费
- 出口报关费
- VGM 过磅费
- 港口安保或港杂
- 封条费
- 其他明确的起运港本地费

规则：
1. 搜索词必须包含用户给出的工厂城市、地址（如果有）、起运港和柜型。
2. 金额必须能在来源页面中对上。对不上就不要放进 charges，改写到 gaps。
3. 区分每柜、每票、每 CBM、每千克、每件。sourceUrl 必须是本次搜索结果中的真实链接。
4. 来源按吨计价时，换算成每千克，并在 note 写明原价。无法可靠换算就不要给金额。
5. 同一费用不要重复。如果某条总价已经包含拖车，就不要再单独列拖车，并在 gaps 说明。
6. 这些都是公开信息估算，不是货代确认报价。
7. 只输出 JSON，不要 Markdown。

JSON 结构：
{
  "summary": "一句话说明覆盖了哪段路线、哪些费用没找到",
  "gaps": ["没找到的费用或无法采用的原因"],
  "charges": [
    {
      "code": "trucking|thc|documentation|customs|vgm|port_security|seal|other",
      "name": "费用名称",
      "amount": 2800,
      "currency": "CNY 或 USD",
      "basis": "per_container|per_shipment|per_cbm|per_weight|per_piece",
      "sourceTitle": "来源标题",
      "sourceUrl": "https://...",
      "sourceDate": "YYYY-MM-DD 或空字符串",
      "note": "报价口径，例如 40HQ、义乌到宁波，公开报价"
    }
  ]
}

用户路线：
`;

@Injectable()
export class FobLocalCostService {
  private readonly logger = new Logger(FobLocalCostService.name);

  constructor(private readonly configService: ConfigService) {}

  async search(dto: SearchFobLocalCostDto): Promise<FobLocalCostSearchResult> {
    const route = this.describeRoute(dto);
    let usedForcedSearch = true;
    let raw;
    try {
      raw = await this.request(dto, route, true);
    } catch (error: unknown) {
      if (!this.isToolChoiceRejected(error)) {
        this.rethrowSearchError(error);
      }
      usedForcedSearch = false;
      this.logger.warn('[FobLocalCost] 指定搜索工具被拒绝，改为自动联网重试');
      try {
        raw = await this.request(dto, route, false);
      } catch (retryError: unknown) {
        this.rethrowSearchError(retryError);
      }
    }

    const parsed = parseFobSearchPayload(raw.text, raw.citations);
    this.logger.log(
      `[FobLocalCost] 搜索 FOB Local → ${route} → ${parsed.charges.length} 条费用，来源 ${parsed.citations.length} 条，forced=${usedForcedSearch}`,
    );

    return {
      searchedAt: new Date().toISOString(),
      locationLabel: route,
      summary: parsed.summary,
      gaps: parsed.gaps,
      charges: parsed.charges,
      citations: parsed.citations,
    };
  }

  private async request(
    dto: SearchFobLocalCostDto,
    route: string,
    forceSearch: boolean,
  ): Promise<{ text: string; citations: { title: string; url: string; publishTime: string; siteName: string }[] }> {
    const config = this.readArkConfig();
    return callArkResponsesDetailed({
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      model: config.model,
      content: [{ type: 'input_text', text: `${SEARCH_PROMPT}${route}` }],
      tools: [this.buildSearchTool(dto, config.source)],
      toolChoice: forceSearch ? { type: 'web_search' } : 'auto',
      maxToolCalls: 3,
      timeoutMs: 100000,
      logLabel: 'FobLocalCost',
      emptyMessage: '模型未返回费用检索结果，请重试',
    });
  }

  private readArkConfig(): { apiKey: string; baseUrl: string; model: string; source: string } {
    const apiKey = this.configService.get<string>('ARK_API_KEY')?.trim();
    const baseUrl =
      this.configService.get<string>('ARK_BASE_URL')?.trim() ||
      'https://ark.cn-beijing.volces.com/api/v3';
    const model =
      this.configService.get<string>('ARK_SEARCH_MODEL')?.trim() ||
      this.configService.get<string>('ARK_MODEL')?.trim() ||
      'doubao-seed-2-0-lite-260428';
    const source =
      this.configService.get<string>('ARK_WEB_SEARCH_SOURCE')?.trim() || 'plugin';
    if (!apiKey) {
      throw new ServiceUnavailableException(
        '未配置 ARK_API_KEY，请在 backend/.env 中填写火山方舟 API Key',
      );
    }
    return { apiKey, baseUrl, model, source };
  }

  private buildSearchTool(dto: SearchFobLocalCostDto, source: string): ArkWebSearchTool {
    if (source === 'doubao') {
      return { type: 'web_search', sources: ['doubao'] };
    }
    const tool: ArkWebSearchTool = {
      type: 'web_search',
      max_keyword: 3,
      limit: 8,
    };
    if (dto.country || dto.province || dto.city) {
      tool.user_location = {
        type: 'approximate',
        country: dto.country,
        region: dto.province,
        city: dto.city,
      };
    }
    return tool;
  }

  private describeRoute(dto: SearchFobLocalCostDto): string {
    const place = [dto.country, dto.province, dto.city, dto.address]
      .filter((item) => item.length > 0)
      .join(' ');
    return `${place} → ${dto.port}，柜型 ${dto.containerType}`;
  }

  private isToolChoiceRejected(error: unknown): boolean {
    return /tool_choice|tool choice/i.test(this.readErrorMessage(error));
  }

  private rethrowSearchError(error: unknown): never {
    const message = this.readErrorMessage(error);
    if (
      error instanceof BadRequestException ||
      error instanceof ServiceUnavailableException
    ) {
      if (/not activated web search|content_plugin|未开通联网/i.test(message)) {
        throw new BadRequestException(
          '方舟账号还没开通联网搜索，这次没有填入费用。请到火山方舟控制台开通「联网内容插件」，或把 ARK_WEB_SEARCH_SOURCE 改成 doubao 并开通豆包搜索。也可以先手动填写。',
        );
      }
      if (/web_search|tool|plugin|联网/i.test(message)) {
        throw new BadRequestException(
          '联网搜索没有成功，这次没有填入费用。请确认模型支持 web_search，或先手动填写。',
        );
      }
      throw error;
    }
    throw new BadRequestException(`FOB 费用搜索失败：${message || '搜索失败'}`);
  }

  private readErrorMessage(error: unknown): string {
    if (error instanceof BadRequestException || error instanceof ServiceUnavailableException) {
      const response = error.getResponse();
      if (typeof response === 'string') {
        return response;
      }
      if (response && typeof response === 'object' && 'message' in response) {
        const inner = (response as { message: unknown }).message;
        if (typeof inner === 'string') {
          return inner;
        }
        if (Array.isArray(inner)) {
          return inner.filter((item) => typeof item === 'string').join(' ');
        }
      }
      return error.message;
    }
    return error instanceof Error ? error.message : '';
  }
}
