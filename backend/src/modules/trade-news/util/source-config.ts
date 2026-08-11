import { ConfigService } from '@nestjs/config';
import type { TradeNewsSourceCode } from '../trade-news.types';

/** 读取各源配置 URL（空字符串表示未启用） */
export function getConfiguredSourceUrl(
  configService: ConfigService,
  source: TradeNewsSourceCode,
): string {
  switch (source) {
    case 'us-commerce-news':
      return configService.get<string>('TRADE_NEWS_RSS_US_COMMERCE', '') ?? '';
    case 'us-ita-tradeology':
      return (
        configService.get<string>(
          'TRADE_NEWS_RSS_US_ITA',
          'https://www.trade.gov/rss.xml',
        ) ?? ''
      );
    case 'eu-trade-news':
      return (
        configService.get<string>(
          'TRADE_NEWS_RSS_EU_TRADE',
          'https://ec.europa.eu/newsroom/trade/feed?item_type_id=1103&lang=en&orderby=item_date',
        ) ?? ''
      );
    case 'cn-china-briefing':
      return (
        configService.get<string>(
          'TRADE_NEWS_RSS_CN_CHINA_BRIEFING',
          'https://www.china-briefing.com/feed/',
        ) ?? ''
      );
    case 'wto-news':
      return (
        configService.get<string>(
          'TRADE_NEWS_RSS_WTO',
          'https://www.wto.org/library/rss/latest_news_e.xml',
        ) ?? ''
      );
    case 'cn-cacs':
      return (
        configService.get<string>(
          'TRADE_NEWS_HTML_CN_CACS',
          'https://cacs.mofcom.gov.cn/cacscms/view/notice/ckys',
        ) ?? ''
      );
    default:
      return '';
  }
}
