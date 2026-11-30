import type { FobChargeBasis, FobChargeCode, FobChargeCurrency } from './fob-calculator.types';

export function normalizeCode(code: string, name: string): FobChargeCode {
  const text = `${code} ${name}`.toLowerCase();
  if (/拖车|truck|dray/.test(text)) {
    return 'trucking';
  }
  if (/thc|码头操作|or[fc]|码头费/.test(text)) {
    return 'thc';
  }
  if (/文件|doc fee|documentation|单证/.test(text)) {
    return 'documentation';
  }
  if (/报关|customs/.test(text)) {
    return 'customs';
  }
  if (/vgm|过磅|称重/.test(text)) {
    return 'vgm';
  }
  if (/封条|铅封|seal/.test(text)) {
    return 'seal';
  }
  if (/安保|港杂|港口费|security|port charge/.test(text)) {
    return 'port_security';
  }
  return 'other';
}

export function normalizeBasis(value: unknown, name: string): FobChargeBasis | null {
  const token = readText(value, 40).toLowerCase();
  if (
    token === 'per_piece' ||
    token === 'per_weight' ||
    token === 'per_cbm' ||
    token === 'per_shipment' ||
    token === 'per_container'
  ) {
    return token;
  }
  const text = `${token} ${name}`.toLowerCase();
  if (/每件|每只|每pcs|\/pcs|每片/.test(text)) {
    return 'per_piece';
  }
  if (/每千克|每公斤|\/kg|每吨|按重量|毛重/.test(text)) {
    return 'per_weight';
  }
  if (/每立方|\/cbm|每cbm/.test(text)) {
    return 'per_cbm';
  }
  if (/每票|每单|\/票|提单|b\/l|per bl/.test(text)) {
    return 'per_shipment';
  }
  if (/每柜|\/柜|集装箱|per container/.test(text)) {
    return 'per_container';
  }
  return null;
}

export function normalizeCurrency(value: unknown): FobChargeCurrency | null {
  const text = readText(value, 16).toUpperCase();
  if (text === 'USD' || text === 'US$' || text.includes('美金') || text.includes('美元')) {
    return 'USD';
  }
  if (
    text === 'CNY' ||
    text === 'RMB' ||
    text === '¥' ||
    text.includes('人民币') ||
    text.includes('元')
  ) {
    return 'CNY';
  }
  return null;
}

export function urlsMatch(chargeUrl: string, citationUrl: string): boolean {
  const left = normalizeUrl(chargeUrl);
  const right = normalizeUrl(citationUrl);
  if (!left || !right) {
    return false;
  }
  if (left === right) {
    return true;
  }
  try {
    const a = new URL(left);
    const b = new URL(right);
    return a.host === b.host && trimSlash(a.pathname) === trimSlash(b.pathname);
  } catch {
    return false;
  }
}

export function normalizeUrl(value: string): string {
  if (!/^https?:\/\//i.test(value)) {
    return '';
  }
  try {
    const url = new URL(value);
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

export function trimSlash(value: string): string {
  return value.replace(/\/$/, '');
}

export function normalizeDate(value: string): string {
  const matched = value.match(/\d{4}-\d{2}-\d{2}/);
  return matched ? matched[0] : value.slice(0, 32);
}

export function readAmount(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value.replace(/,/g, '').trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

export function readText(value: unknown, max: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/\s+/g, ' ').trim().slice(0, max);
}

export function readStringList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => readText(item, 160))
    .filter((item) => item.length > 0);
}

export function trimList(items: string[], max: number): string[] {
  const unique: string[] = [];
  for (const item of items) {
    if (!unique.includes(item)) {
      unique.push(item);
    }
    if (unique.length >= max) {
      break;
    }
  }
  return unique;
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}
