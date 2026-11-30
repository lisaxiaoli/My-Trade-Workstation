import type {
  FobCharge,
  FobChargeBasis,
  FobChargeCode,
  FobCitation,
  FobContainerType,
  FobPriceType,
} from '@/types/api';
import {
  allocate,
  ceilUnits,
  codeLabel,
  dedupeWarnings,
  findDuplicateCodes,
  positive,
  quoteCharge,
  resolveSku,
  sum,
  type ChargeContext,
} from '@/lib/fob-calc-math';

export { formatCartonSize } from '@/lib/fob-calc-math';

export const CONTAINER_PRESETS: Record<
  FobContainerType,
  { capacityCbm: number; payloadKg: number }
> = {
  '20GP': { capacityCbm: 28, payloadKg: 21700 },
  '40GP': { capacityCbm: 58, payloadKg: 26600 },
  '40HQ': { capacityCbm: 68, payloadKg: 26500 },
};

export const PROVINCE_OPTIONS = [
  '浙江',
  '江苏',
  '广东',
  '福建',
  '山东',
  '上海',
  '安徽',
  '江西',
  '河北',
  '河南',
  '湖北',
  '湖南',
  '四川',
  '辽宁',
  '天津',
  '北京',
  '广西',
  '重庆',
];

export const PORT_OPTIONS = [
  '宁波',
  '上海',
  '深圳盐田',
  '深圳蛇口',
  '广州南沙',
  '青岛',
  '天津',
  '厦门',
  '大连',
  '连云港',
  '福州',
  '汕头',
];

export const BASIS_OPTIONS: Array<{ value: FobChargeBasis; label: string }> = [
  { value: 'per_container', label: '每柜' },
  { value: 'per_shipment', label: '每票' },
  { value: 'per_cbm', label: '每 CBM' },
  { value: 'per_weight', label: '每千克' },
  { value: 'per_piece', label: '每件' },
];

export const PRICE_TYPE_OPTIONS: Array<{ value: FobPriceType; label: string }> = [
  { value: 'exw', label: 'EXW' },
  { value: 'tax_included', label: '含税出厂价' },
];

export interface FobSkuInput {
  id: string;
  sku: string;
  name: string;
  priceType: FobPriceType;
  factoryPriceRmb: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  supplierCbm: number | null;
  piecesPerCarton: number | null;
  orderQty: number | null;
  grossWeightKg: number | null;
  netWeightKg: number | null;
}

export interface FobSearchSnapshot {
  searchedAt: string;
  locationLabel: string;
  summary: string;
  gaps: string[];
  citations: FobCitation[];
}

export interface FobDraft {
  country: string;
  province: string;
  city: string;
  address: string;
  port: string;
  containerType: FobContainerType;
  exchangeRate: number | null;
  containerCapacityCbm: number | null;
  capacityCustom: boolean;
  containerPayloadKg: number | null;
  payloadCustom: boolean;
  cartonGrossLimitKg: number | null;
  shipmentCount: number;
  skus: FobSkuInput[];
  charges: FobCharge[];
  lastSearch: FobSearchSnapshot | null;
}

export interface FobWarning {
  level: 'error' | 'warning' | 'info';
  message: string;
}

export interface FobSkuResult {
  id: string;
  sku: string;
  name: string;
  priceType: FobPriceType;
  factoryPriceRmb: number | null;
  factoryPriceUsd: number | null;
  cartonSize: string;
  cartonCbm: number | null;
  piecesPerCarton: number | null;
  orderQty: number | null;
  cartonQty: number | null;
  actualPcs: number | null;
  totalCbm: number | null;
  grossWeightKg: number | null;
  netWeightKg: number | null;
  localPerPcs: number | null;
  fobPriceUsd: number | null;
  flags: string[];
}

export interface FobChargeLine {
  id: string;
  totalUsd: number | null;
  reason: string;
}

export interface FobCalcResult {
  skus: FobSkuResult[];
  chargeLines: FobChargeLine[];
  totalCbm: number;
  containerQty: number;
  totalActualPcs: number;
  chargeableWeightKg: number | null;
  truckingUsd: number | null;
  otherLocalUsd: number | null;
  totalLocalUsd: number | null;
  warnings: FobWarning[];
}

export function createLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createEmptySku(): FobSkuInput {
  return {
    id: createLocalId(),
    sku: '',
    name: '',
    priceType: 'exw',
    factoryPriceRmb: null,
    lengthCm: null,
    widthCm: null,
    heightCm: null,
    supplierCbm: null,
    piecesPerCarton: null,
    orderQty: null,
    grossWeightKg: null,
    netWeightKg: null,
  };
}

export function createDefaultDraft(): FobDraft {
  const preset = CONTAINER_PRESETS['40HQ'];
  return {
    country: '中国',
    province: '',
    city: '',
    address: '',
    port: '',
    containerType: '40HQ',
    exchangeRate: null,
    containerCapacityCbm: preset.capacityCbm,
    capacityCustom: false,
    containerPayloadKg: preset.payloadKg,
    payloadCustom: false,
    cartonGrossLimitKg: null,
    shipmentCount: 1,
    skus: [createEmptySku()],
    charges: [],
    lastSearch: null,
  };
}

export function isBlankSku(sku: FobSkuInput): boolean {
  return (
    sku.sku.trim() === '' &&
    sku.name.trim() === '' &&
    sku.factoryPriceRmb == null &&
    sku.lengthCm == null &&
    sku.widthCm == null &&
    sku.heightCm == null &&
    sku.supplierCbm == null &&
    sku.piecesPerCarton == null &&
    sku.orderQty == null &&
    sku.grossWeightKg == null &&
    sku.netWeightKg == null
  );
}

export function inferChargeCode(name: string): FobChargeCode {
  const text = name.toLowerCase();
  if (/拖车|truck|dray/.test(text)) {
    return 'trucking';
  }
  if (/thc|码头/.test(text)) {
    return 'thc';
  }
  if (/文件|单证|doc/.test(text)) {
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
  if (/安保|港杂|港口/.test(text)) {
    return 'port_security';
  }
  return 'other';
}

export function priceTypeLabel(value: FobPriceType): string {
  return value === 'tax_included' ? '含税出厂价' : 'EXW';
}

export function basisLabel(value: FobChargeBasis): string {
  return BASIS_OPTIONS.find((item) => item.value === value)?.label ?? value;
}

export function formatFixed(value: number | null, digits: number): string {
  if (value == null || !Number.isFinite(value)) {
    return '—';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function calculateFob(draft: FobDraft): FobCalcResult {
  const warnings: FobWarning[] = [];
  const activeSkus = draft.skus.filter((sku) => !isBlankSku(sku));
  const resolved = activeSkus.map((sku) => resolveSku(sku, draft.cartonGrossLimitKg));
  const totalCbm = sum(resolved.map((sku) => sku.totalCbm ?? 0));
  const totalActualPcs = sum(resolved.map((sku) => sku.actualPcs ?? 0));
  const packed = resolved.filter((sku) => (sku.cartonQty ?? 0) > 0);
  const weightIncomplete = packed.some((sku) => sku.lineWeightKg == null);
  const chargeableWeightKg = weightIncomplete
    ? null
    : sum(packed.map((sku) => sku.lineWeightKg ?? 0));
  const capacity = positive(draft.containerCapacityCbm);
  const containerQty =
    capacity != null && totalCbm > 0 ? ceilUnits(totalCbm / capacity) : 0;
  const rate = positive(draft.exchangeRate);
  const shipmentCount = Math.max(1, Math.round(draft.shipmentCount || 1));

  const started = activeSkus.length > 0 || draft.charges.some((charge) => charge.amount != null && charge.amount > 0);
  if (started && rate == null) {
    warnings.push({ level: 'error', message: '请填写汇率（1 美元兑多少人民币），否则不能折算美元价格。' });
  }
  if (started && capacity == null) {
    warnings.push({ level: 'error', message: '请填写单柜可装 CBM。' });
  }
  if (activeSkus.length === 0) {
    warnings.push({ level: 'info', message: '加上 SKU 后会计算体积、柜数和 FOB。' });
  } else if (
    resolved.some((sku) =>
      sku.flags.some((flag) =>
        flag.startsWith('缺少工厂价') ||
        flag.startsWith('缺少外箱尺寸') ||
        flag.startsWith('缺少每箱装量') ||
        flag.startsWith('缺少订单数量'),
      ),
    )
  ) {
    warnings.push({
      level: 'warning',
      message: '有 SKU 缺少工厂价、外箱尺寸或装箱量，这些行暂时算不出完整 FOB。',
    });
  }
  if (containerQty > 1) {
    warnings.push({
      level: 'info',
      message: `总体积 ${formatFixed(totalCbm, 3)} CBM，超过单柜 ${formatFixed(capacity, 2)} CBM，预计 ${containerQty} 个柜。`,
    });
  }
  const payload = positive(draft.containerPayloadKg);
  if (!weightIncomplete && payload != null && containerQty > 0 && chargeableWeightKg != null) {
    const limit = payload * containerQty;
    if (chargeableWeightKg > limit) {
      warnings.push({
        level: 'warning',
        message: `总毛重 ${formatFixed(chargeableWeightKg, 1)} kg，超过 ${containerQty} 个柜的限重 ${formatFixed(limit, 0)} kg。`,
      });
    }
  }

  const context: ChargeContext = {
    rate,
    containerQty,
    totalCbm,
    shipmentCount,
    totalActualPcs,
    chargeableWeightKg,
  };
  const chargeLines = draft.charges.map((charge) => quoteCharge(charge, context));
  const blocked = chargeLines.filter((line) => line.reason);
  for (const line of blocked) {
    const charge = draft.charges.find((item) => item.id === line.id);
    warnings.push({
      level: 'warning',
      message: `${charge?.name || '未命名费用'}：${line.reason}`,
    });
  }

  const duplicateCodes = findDuplicateCodes(draft.charges);
  for (const code of duplicateCodes) {
    warnings.push({
      level: 'warning',
      message: `${codeLabel(code)}有多条且都计入了合计，请确认没有把同一笔费用算两次。`,
    });
  }

  const estimateCount = draft.charges.filter(
    (charge) => charge.included && charge.origin === 'ai' && charge.confidence === 'estimated',
  ).length;
  if (estimateCount > 0) {
    warnings.push({
      level: 'info',
      message: `有 ${estimateCount} 条 AI 估算费用仍会计入。核对来源后，可以把单条改成「已确认」。`,
    });
  }

  const money = allocate(resolved, draft.charges, chargeLines, totalCbm, rate);
  warnings.push(...money.warnings);

  return {
    skus: money.skus,
    chargeLines,
    totalCbm,
    containerQty,
    totalActualPcs,
    chargeableWeightKg,
    truckingUsd: money.truckingUsd,
    otherLocalUsd: money.otherLocalUsd,
    totalLocalUsd: money.totalLocalUsd,
    warnings: dedupeWarnings(warnings),
  };
}
