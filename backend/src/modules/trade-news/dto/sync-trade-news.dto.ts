import { IsArray, IsIn, IsOptional, IsString } from 'class-validator';

const SOURCE_CODES = [
  'us-commerce-news',
  'us-ita-tradeology',
  'eu-trade-news',
  'cn-china-briefing',
  'wto-news',
  'cn-cacs',
  'gnews',
] as const;

export class SyncTradeNewsDto {
  @IsOptional()
  @IsArray({ message: 'sources 必须为数组' })
  @IsString({ each: true, message: 'source 必须为字符串' })
  @IsIn([...SOURCE_CODES], {
    each: true,
    message:
      'source 必须为 us-commerce-news / us-ita-tradeology / eu-trade-news / cn-china-briefing / wto-news / cn-cacs / gnews',
  })
  sources?: Array<(typeof SOURCE_CODES)[number]>;
}
