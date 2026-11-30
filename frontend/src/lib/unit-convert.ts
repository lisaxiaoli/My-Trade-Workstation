/** 1 inch = 2.54 cm（国际英寸定义，精确值） */
export const CM_PER_INCH = 2.54;

/** 1 lb = 0.45359237 kg（常衡磅定义，精确值） */
export const KG_PER_LB = 0.45359237;

/** 1 ft² = 0.09290304 m²（1 ft = 0.3048 m） */
export const SQM_PER_SQFT = 0.09290304;

export function cmToInch(cm: number): number {
  return cm / CM_PER_INCH;
}

export function inchToCm(inch: number): number {
  return inch * CM_PER_INCH;
}

export function kgToLb(kg: number): number {
  return kg / KG_PER_LB;
}

export function lbToKg(lb: number): number {
  return lb * KG_PER_LB;
}

export function sqmToSqft(sqm: number): number {
  return sqm / SQM_PER_SQFT;
}

export function sqftToSqm(sqft: number): number {
  return sqft * SQM_PER_SQFT;
}

/** 解析换算输入：允许千分位逗号，中间态如 `1.` 视为 1 */
export function parseConvertInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, '');
  if (
    trimmed === '' ||
    trimmed === '-' ||
    trimmed === '.' ||
    trimmed === '-.'
  ) {
    return null;
  }
  if (!/^-?\d*\.?\d+$/.test(trimmed) && !/^-?\d+\.$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return null;
  }
  return value;
}

/** 展示用格式：去掉多余尾零，避免 2.5400 */
export function formatConvertNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return '';
  }
  if (value === 0) {
    return '0';
  }
  const abs = Math.abs(value);
  const decimals = abs >= 0.01 ? 4 : 8;
  return value.toFixed(decimals).replace(/\.?0+$/, '');
}

export type UnitPairId = 'length' | 'weight' | 'area';

export interface UnitPairDef {
  id: UnitPairId;
  title: string;
  leftUnit: string;
  rightUnit: string;
  leftName: string;
  rightName: string;
  formula: string;
  leftToRight: (value: number) => number;
  rightToLeft: (value: number) => number;
}

export const UNIT_PAIRS: UnitPairDef[] = [
  {
    id: 'length',
    title: '长度',
    leftUnit: 'cm',
    rightUnit: 'inch',
    leftName: '厘米',
    rightName: '英寸',
    formula: '1 inch = 2.54 cm',
    leftToRight: cmToInch,
    rightToLeft: inchToCm,
  },
  {
    id: 'weight',
    title: '重量',
    leftUnit: 'kg',
    rightUnit: 'lb',
    leftName: '千克',
    rightName: '磅',
    formula: '1 lb = 0.45359237 kg',
    leftToRight: kgToLb,
    rightToLeft: lbToKg,
  },
  {
    id: 'area',
    title: '面积',
    leftUnit: 'm²',
    rightUnit: 'ft²',
    leftName: '平方米',
    rightName: '平方英尺',
    formula: '1 ft² = 0.09290304 m²',
    leftToRight: sqmToSqft,
    rightToLeft: sqftToSqm,
  },
];
