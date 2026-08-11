/** 笔记本标签马卡龙色板（10 色，索引贴） */
export const MORANDI_TAG_COLORS = [
  { key: 'macaron-pink', label: '马卡龙粉', value: '#F8C8DC' },
  { key: 'macaron-peach', label: '蜜桃杏', value: '#FFCCB6' },
  { key: 'macaron-lemon', label: '柠檬霜', value: '#FFF1A8' },
  { key: 'macaron-mint', label: '薄荷绿', value: '#B8E0D2' },
  { key: 'macaron-sky', label: '天空蓝', value: '#A8D8EA' },
  { key: 'macaron-lilac', label: '香芋紫', value: '#D4C1EC' },
  { key: 'macaron-coral', label: '珊瑚橘', value: '#FFADAD' },
  { key: 'macaron-matcha', label: '抹茶绿', value: '#CDEAC0' },
  { key: 'macaron-blueberry', label: '蓝莓紫', value: '#B5B9FF' },
  { key: 'macaron-cream', label: '奶油黄', value: '#FFE5B4' },
] as const;

/** 笔记分类莫兰迪色板（10 色） */
export const MORANDI_FOLDER_COLORS = [
  { key: 'sage', label: '鼠尾草绿', value: '#A8B5A2' },
  { key: 'dusty-rose', label: '豆沙粉', value: '#C9ADA7' },
  { key: 'mist-blue', label: '雾霾蓝', value: '#9AAAB8' },
  { key: 'warm-sand', label: '暖沙色', value: '#D4C4B0' },
  { key: 'lilac', label: '淡紫灰', value: '#B8A9C9' },
  { key: 'olive', label: '橄榄灰', value: '#B5B89A' },
  { key: 'clay', label: '陶土色', value: '#C4A484' },
  { key: 'sea-fog', label: '海雾青', value: '#A3B5B0' },
  { key: 'stone', label: '岩石灰', value: '#B0AFA8' },
  { key: 'blush', label: '腮红杏', value: '#D2B8A8' },
] as const;

/** 旧标签莫兰迪色 → 马卡龙色（兼容已存标签） */
const LEGACY_TAG_MORANDI_TO_MACARON: Record<string, string> = {
  '#A8B5A2': '#B8E0D2',
  '#C9ADA7': '#F8C8DC',
  '#9AAAB8': '#A8D8EA',
  '#D4C4B0': '#FFE5B4',
  '#B8A9C9': '#D4C1EC',
  '#B5B89A': '#CDEAC0',
  '#C4A484': '#FFCCB6',
  '#A3B5B0': '#B8E0D2',
  '#B0AFA8': '#FFE5B4',
  '#D2B8A8': '#FFADAD',
};

/** 曾用于分类的马卡龙色 → 莫兰迪色（兼容过渡数据） */
const LEGACY_FOLDER_MACARON_TO_MORANDI: Record<string, string> = {
  '#F8C8DC': '#C9ADA7',
  '#FFCCB6': '#D2B8A8',
  '#FFF1A8': '#D4C4B0',
  '#B8E0D2': '#A3B5B0',
  '#A8D8EA': '#9AAAB8',
  '#D4C1EC': '#B8A9C9',
  '#FFADAD': '#C4A484',
  '#CDEAC0': '#A8B5A2',
  '#B5B9FF': '#B8A9C9',
  '#FFE5B4': '#D4C4B0',
};

export type MorandiTagColorValue = (typeof MORANDI_TAG_COLORS)[number]['value'];
export type MorandiFolderColorValue = (typeof MORANDI_FOLDER_COLORS)[number]['value'];

export const MORANDI_TAG_COLOR_VALUES: string[] = MORANDI_TAG_COLORS.map(
  (item) => item.value,
);

export const MORANDI_FOLDER_COLOR_VALUES: string[] = MORANDI_FOLDER_COLORS.map(
  (item) => item.value,
);

export const DEFAULT_MORANDI_TAG_COLOR: MorandiTagColorValue =
  MORANDI_TAG_COLORS[0].value;

export const DEFAULT_MORANDI_FOLDER_COLOR: MorandiFolderColorValue =
  MORANDI_FOLDER_COLORS[0].value;

export const NOTEBOOK_MAX_TAGS = 4;

export const UNCATEGORIZED_FOLDER_COLOR = '#94a3b8';

export function isMorandiTagColor(color: string): boolean {
  return MORANDI_TAG_COLOR_VALUES.includes(color);
}

export function isMorandiFolderColor(color: string): boolean {
  return MORANDI_FOLDER_COLOR_VALUES.includes(color);
}

export function resolveTagColor(color: string | null | undefined): string {
  if (!color) {
    return DEFAULT_MORANDI_TAG_COLOR;
  }
  if (isMorandiTagColor(color)) {
    return color;
  }
  const mapped = LEGACY_TAG_MORANDI_TO_MACARON[color];
  if (mapped) {
    return mapped;
  }
  return DEFAULT_MORANDI_TAG_COLOR;
}

export function resolveFolderColor(color: string | null | undefined): string {
  if (!color) {
    return UNCATEGORIZED_FOLDER_COLOR;
  }
  if (isMorandiFolderColor(color)) {
    return color;
  }
  const mapped = LEGACY_FOLDER_MACARON_TO_MORANDI[color];
  if (mapped) {
    return mapped;
  }
  return UNCATEGORIZED_FOLDER_COLOR;
}
