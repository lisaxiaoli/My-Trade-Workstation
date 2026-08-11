/** 节日目录中的单个国家 */
export interface HolidayCountryItem {
  code: string;
  name: string;
  /** 所属分区 */
  region: 'asia' | 'north_america' | 'europe';
  /** 是否属于常用外贸市场快捷组 */
  tradePopular: boolean;
}

export const HOLIDAY_MAX_COUNTRIES = 3;

/** 节日管理页静态国家目录（与设计稿一致） */
export const HOLIDAY_COUNTRY_CATALOG: HolidayCountryItem[] = [
  { code: 'CN', name: '中国', region: 'asia', tradePopular: true },
  { code: 'JP', name: '日本', region: 'asia', tradePopular: true },
  { code: 'KR', name: '韩国', region: 'asia', tradePopular: true },
  { code: 'VN', name: '越南', region: 'asia', tradePopular: true },
  { code: 'IN', name: '印度', region: 'asia', tradePopular: false },
  { code: 'TH', name: '泰国', region: 'asia', tradePopular: false },
  { code: 'MY', name: '马来西亚', region: 'asia', tradePopular: false },
  { code: 'SG', name: '新加坡', region: 'asia', tradePopular: true },
  { code: 'US', name: '美国', region: 'north_america', tradePopular: true },
  { code: 'CA', name: '加拿大', region: 'north_america', tradePopular: false },
  { code: 'MX', name: '墨西哥', region: 'north_america', tradePopular: false },
  { code: 'DE', name: '德国', region: 'europe', tradePopular: true },
  { code: 'GB', name: '英国', region: 'europe', tradePopular: true },
  { code: 'FR', name: '法国', region: 'europe', tradePopular: false },
  { code: 'IT', name: '意大利', region: 'europe', tradePopular: false },
];

export type HolidayRegionFilter = 'trade' | 'asia' | 'eu' | 'all';

/** 欧盟快捷筛选使用的国家码（目录内子集） */
export const EU_COUNTRY_CODES = new Set(['DE', 'FR', 'IT']);

export const HOLIDAY_REGION_LABEL: Record<Exclude<HolidayRegionFilter, 'all'>, string> = {
  trade: '常用外贸市场',
  asia: '亚洲全部',
  eu: '欧盟全部',
};

export function getCountryName(code: string): string {
  return HOLIDAY_COUNTRY_CATALOG.find((item) => item.code === code)?.name ?? code;
}

const HOLIDAY_TYPE_LABEL: Record<string, string> = {
  public: '法定公休',
  bank: '银行假',
  school: '学校假',
  optional: '可选节日',
  observance: '纪念日',
};

export function getHolidayTypeLabel(type: string): string {
  return HOLIDAY_TYPE_LABEL[type] ?? type;
}
