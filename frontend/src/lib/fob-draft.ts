import type {
  FobCharge,
  FobChargeBasis,
  FobChargeCode,
  FobChargeCurrency,
  FobCitation,
  FobContainerType,
  FobPriceType,
} from '@/types/api';
import {
  CONTAINER_PRESETS,
  createDefaultDraft,
  createEmptySku,
  type FobDraft,
  type FobSearchSnapshot,
  type FobSkuInput,
} from '@/lib/fob-calc';

const STORAGE_KEY = 'table-assistant-fob-draft-v1';

const CONTAINER_TYPES: FobContainerType[] = ['20GP', '40GP', '40HQ'];
const PRICE_TYPES: FobPriceType[] = ['exw', 'tax_included'];
const CHARGE_CODES: FobChargeCode[] = [
  'trucking',
  'thc',
  'documentation',
  'customs',
  'vgm',
  'port_security',
  'seal',
  'other',
];
const CHARGE_BASIS: FobChargeBasis[] = [
  'per_container',
  'per_shipment',
  'per_cbm',
  'per_weight',
  'per_piece',
];

export function loadFobDraft(): FobDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultDraft();
    }
    return sanitizeDraft(JSON.parse(raw) as unknown);
  } catch {
    return createDefaultDraft();
  }
}

export function saveFobDraft(draft: FobDraft): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
}

export function clearFobDraft(): void {
  localStorage.removeItem(STORAGE_KEY);
}

function sanitizeDraft(value: unknown): FobDraft {
  const fallback = createDefaultDraft();
  const record = asRecord(value);
  if (!record) {
    return fallback;
  }
  const containerType = oneOf(record.containerType, CONTAINER_TYPES, fallback.containerType);
  const preset = CONTAINER_PRESETS[containerType];
  const skus = Array.isArray(record.skus)
    ? record.skus.map((item) => sanitizeSku(item)).filter((item): item is FobSkuInput => item != null)
    : [];
  const charges = Array.isArray(record.charges)
    ? record.charges.map((item) => sanitizeCharge(item)).filter((item): item is FobCharge => item != null)
    : [];

  return {
    country: text(record.country, 40) || '中国',
    province: text(record.province, 40),
    city: text(record.city, 40),
    address: text(record.address, 200),
    port: text(record.port, 60),
    containerType,
    exchangeRate: numberOrNull(record.exchangeRate),
    containerCapacityCbm: numberOrNull(record.containerCapacityCbm) ?? preset.capacityCbm,
    capacityCustom: record.capacityCustom === true,
    containerPayloadKg: numberOrNull(record.containerPayloadKg),
    payloadCustom: record.payloadCustom === true,
    cartonGrossLimitKg: numberOrNull(record.cartonGrossLimitKg),
    shipmentCount: Math.min(99, Math.max(1, Math.round(numberOrNull(record.shipmentCount) ?? 1))),
    skus: skus.length > 0 ? skus : [createEmptySku()],
    charges,
    lastSearch: sanitizeSearch(record.lastSearch),
  };
}

function sanitizeSku(value: unknown): FobSkuInput | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  return {
    id: text(record.id, 80) || createEmptySku().id,
    sku: text(record.sku, 80),
    name: text(record.name, 120),
    priceType: oneOf(record.priceType, PRICE_TYPES, 'exw'),
    factoryPriceRmb: numberOrNull(record.factoryPriceRmb),
    lengthCm: numberOrNull(record.lengthCm),
    widthCm: numberOrNull(record.widthCm),
    heightCm: numberOrNull(record.heightCm),
    supplierCbm: numberOrNull(record.supplierCbm),
    piecesPerCarton: numberOrNull(record.piecesPerCarton),
    orderQty: numberOrNull(record.orderQty),
    grossWeightKg: numberOrNull(record.grossWeightKg),
    netWeightKg: numberOrNull(record.netWeightKg),
  };
}

function sanitizeCharge(value: unknown): FobCharge | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const currency: FobChargeCurrency = record.currency === 'USD' ? 'USD' : 'CNY';
  return {
    id: text(record.id, 80) || createEmptySku().id,
    code: oneOf(record.code, CHARGE_CODES, 'other'),
    name: text(record.name, 40),
    amount: numberOrNull(record.amount),
    currency,
    basis: oneOf(record.basis, CHARGE_BASIS, 'per_container'),
    confidence: record.confidence === 'confirmed' ? 'confirmed' : 'estimated',
    origin: record.origin === 'manual' ? 'manual' : 'ai',
    included: record.included !== false,
    sourceTitle: text(record.sourceTitle, 120),
    sourceUrl: text(record.sourceUrl, 500),
    sourceDate: text(record.sourceDate, 32),
    note: text(record.note, 160),
  };
}

function sanitizeSearch(value: unknown): FobSearchSnapshot | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const citations = Array.isArray(record.citations)
    ? record.citations.map((item) => sanitizeCitation(item)).filter((item): item is FobCitation => item != null)
    : [];
  return {
    searchedAt: text(record.searchedAt, 40),
    locationLabel: text(record.locationLabel, 240),
    summary: text(record.summary, 300),
    gaps: Array.isArray(record.gaps)
      ? record.gaps.map((item) => text(item, 160)).filter((item) => item.length > 0).slice(0, 8)
      : [],
    citations: citations.slice(0, 8),
  };
}

function sanitizeCitation(value: unknown): FobCitation | null {
  const record = asRecord(value);
  if (!record) {
    return null;
  }
  const url = text(record.url, 500);
  if (!/^https?:\/\//i.test(url)) {
    return null;
  }
  return {
    title: text(record.title, 120),
    url,
    publishTime: text(record.publishTime, 32),
    siteName: text(record.siteName, 80),
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function oneOf<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  return typeof value === 'string' && options.includes(value as T) ? (value as T) : fallback;
}
