import type { TradeNewsSourceCode, TradeNewsTopic } from '../trade-news.types';
import { TRUSTED_LIST_SOURCES } from '../trade-news.types';

const BLACKLIST = [
  'celebrity',
  'sports',
  'football',
  'recipe',
  'horoscope',
  'gossip',
  '娱乐',
  '八卦',
];

const WHITELIST = [
  'tariff',
  'customs',
  'sanction',
  'export',
  'import',
  'trade',
  'wto',
  'dumping',
  'duty',
  'freight',
  'logistics',
  'supply chain',
  'fta',
  'quota',
  'embargo',
  'packaging',
  'labeling',
  'label',
  'hs code',
  '海关',
  '关税',
  '报关',
  '清关',
  '通关',
  '包材',
  '包装',
  '标签',
  '反倾销',
  '反补贴',
  '检验',
  '检疫',
  '认证',
  'ccc',
];

interface TopicRule {
  topic: Exclude<TradeNewsTopic, 'other'>;
  keywords: string[];
}

/** 按优先级匹配第一个命中的主题 */
const TOPIC_RULES: TopicRule[] = [
  {
    topic: 'packaging',
    keywords: [
      'packaging',
      'labeling',
      'labelling',
      'package material',
      '包材',
      '包装',
      '标签法规',
      '标签要求',
      '包装标识',
      '包装新规',
    ],
  },
  {
    topic: 'customs',
    keywords: [
      'customs clearance',
      'customs announcement',
      'hs code',
      'hscode',
      '海关',
      '报关',
      '清关',
      '通关',
      '海关总署',
      '海关公告',
      '单一窗口',
    ],
  },
  {
    topic: 'inspection',
    keywords: [
      'ccc',
      'certification',
      'inspection',
      'quarantine',
      'conformity',
      '检测',
      '认证',
      '检验检疫',
      '商检',
      '强制认证',
      '认监委',
    ],
  },
  {
    topic: 'tariff',
    keywords: [
      'tariff',
      'customs duty',
      'section 301',
      'duty hike',
      '关税',
      '税率',
      '加征关税',
    ],
  },
  {
    topic: 'sanction',
    keywords: [
      'sanction',
      'embargo',
      'export control',
      'entity list',
      '制裁',
      '出口管制',
      '实体清单',
    ],
  },
  {
    topic: 'trade-remedy',
    keywords: [
      'anti-dumping',
      'antidumping',
      'countervailing',
      'safeguard',
      'trade remedy',
      '反倾销',
      '反补贴',
      '保障措施',
      '贸易救济',
      '双反',
    ],
  },
  {
    topic: 'logistics',
    keywords: [
      'freight',
      'logistics',
      'supply chain',
      'shipping',
      'port congestion',
      '货运',
      '物流',
      '供应链',
      '航运',
      '运费',
    ],
  },
  {
    topic: 'policy',
    keywords: [
      'fta',
      'wto',
      'trade agreement',
      'trade policy',
      'free trade',
      'bilateral',
      '贸易协定',
      '贸易政策',
      '自贸协定',
      '商务部',
    ],
  },
];

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n.toLowerCase()));
}

function isTrustedListSource(source: TradeNewsSourceCode): boolean {
  return TRUSTED_LIST_SOURCES.includes(source);
}

/** 是否通过 B2B 筛选 */
export function passesB2bFilter(
  source: TradeNewsSourceCode,
  title: string,
  summary: string | null,
): boolean {
  const text = `${title} ${summary ?? ''}`.toLowerCase();
  if (includesAny(text, BLACKLIST)) return false;
  if (isTrustedListSource(source)) return true;
  return includesAny(text, WHITELIST);
}

export function assignTopic(
  title: string,
  summary: string | null,
): TradeNewsTopic {
  const text = `${title} ${summary ?? ''}`.toLowerCase();
  for (const rule of TOPIC_RULES) {
    if (includesAny(text, rule.keywords)) return rule.topic;
  }
  // 贸易救济网列表默认归 trade-remedy
  return 'other';
}

/** 按源给默认主题兜底（列表页标题可能不含关键词） */
export function assignTopicWithSourceFallback(
  source: TradeNewsSourceCode,
  title: string,
  summary: string | null,
): TradeNewsTopic {
  const topic = assignTopic(title, summary);
  if (topic !== 'other') return topic;
  if (source === 'cn-cacs') return 'trade-remedy';
  if (source === 'wto-news') return 'policy';
  return 'other';
}
