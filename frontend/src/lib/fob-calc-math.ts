import type { FobCharge, FobChargeCode } from '@/types/api';
import type {
  FobChargeLine,
  FobSkuInput,
  FobSkuResult,
  FobWarning,
} from '@/lib/fob-calc';

export interface ResolvedSku {
  input: FobSkuInput;
  cartonCbm: number | null;
  piecesPerCarton: number | null;
  orderQty: number | null;
  cartonQty: number | null;
  actualPcs: number | null;
  totalCbm: number | null;
  lineWeightKg: number | null;
  flags: string[];
}

export interface ChargeContext {
  rate: number | null;
  containerQty: number;
  totalCbm: number;
  shipmentCount: number;
  totalActualPcs: number;
  chargeableWeightKg: number | null;
}

export function formatCartonSize(sku: FobSkuInput): string {
  if (
    sku.lengthCm != null &&
    sku.widthCm != null &&
    sku.heightCm != null &&
    sku.lengthCm > 0 &&
    sku.widthCm > 0 &&
    sku.heightCm > 0
  ) {
    return `${trimNumber(sku.lengthCm)}×${trimNumber(sku.widthCm)}×${trimNumber(sku.heightCm)}`;
  }
  return '—';
}

export function resolveSku(sku: FobSkuInput, cartonLimitKg: number | null): ResolvedSku {
  const flags: string[] = [];
  if (!sku.sku.trim()) {
    flags.push('未填 SKU');
  }
  const dimensionCbm = dimensionToCbm(sku.lengthCm, sku.widthCm, sku.heightCm);
  const supplierCbm = positive(sku.supplierCbm);
  let cartonCbm: number | null = null;
  if (dimensionCbm != null) {
    cartonCbm = dimensionCbm;
    if (supplierCbm != null && Math.abs(dimensionCbm - supplierCbm) / dimensionCbm > 0.05) {
      flags.push('尺寸换算 CBM 与供应商单箱 CBM 相差超过 5%，已用尺寸');
    }
  } else if (supplierCbm != null) {
    cartonCbm = supplierCbm;
    flags.push('缺少完整外箱尺寸，已用供应商单箱 CBM');
  } else {
    flags.push('缺少外箱尺寸');
  }

  const piecesPerCarton = positiveInt(sku.piecesPerCarton);
  const orderQty = positiveInt(sku.orderQty);
  if (piecesPerCarton == null) {
    flags.push('缺少每箱装量');
  }
  if (orderQty == null) {
    flags.push('缺少订单数量');
  }
  if (sku.factoryPriceRmb == null || sku.factoryPriceRmb < 0) {
    flags.push('缺少工厂价');
  }

  const cartonQty =
    piecesPerCarton != null && orderQty != null
      ? ceilUnits(orderQty / piecesPerCarton)
      : null;
  const actualPcs =
    cartonQty != null && piecesPerCarton != null ? cartonQty * piecesPerCarton : null;
  if (actualPcs != null && orderQty != null && actualPcs !== orderQty) {
    flags.push(`订单 ${orderQty} 件，向上取整后实装 ${actualPcs} 件`);
  }
  const totalCbm = cartonCbm != null && cartonQty != null ? cartonCbm * cartonQty : null;
  const gross = positive(sku.grossWeightKg);
  const limit = positive(cartonLimitKg);
  if (gross != null && limit != null && gross > limit) {
    flags.push(`单箱毛重超过上限 ${trimNumber(limit)} kg`);
  }
  if (sku.netWeightKg != null && gross != null && sku.netWeightKg > gross) {
    flags.push('单件净重大于单箱毛重，请确认没有填反。计算仍只用毛重');
  } else if (sku.netWeightKg != null && gross == null) {
    flags.push('已填净重但没有毛重，净重不参与计费');
  }

  return {
    input: sku,
    cartonCbm,
    piecesPerCarton,
    orderQty,
    cartonQty,
    actualPcs,
    totalCbm,
    lineWeightKg: gross != null && cartonQty != null ? gross * cartonQty : null,
    flags,
  };
}

export function quoteCharge(charge: FobCharge, context: ChargeContext): FobChargeLine {
  if (!charge.included) {
    return { id: charge.id, totalUsd: null, reason: '' };
  }
  if ((charge.amount == null || charge.amount <= 0) && charge.name.trim() === '') {
    return { id: charge.id, totalUsd: null, reason: '' };
  }
  if (charge.amount == null || charge.amount <= 0) {
    return { id: charge.id, totalUsd: null, reason: '未填金额，未计入' };
  }
  const unitUsd = toUsd(charge.amount, charge.currency, context.rate);
  if (unitUsd == null) {
    return { id: charge.id, totalUsd: null, reason: '缺少汇率，未计入' };
  }
  if (charge.basis === 'per_container') {
    if (context.containerQty <= 0) {
      return { id: charge.id, totalUsd: null, reason: '还没有体积，无法按柜计算' };
    }
    return { id: charge.id, totalUsd: unitUsd * context.containerQty, reason: '' };
  }
  if (charge.basis === 'per_shipment') {
    return { id: charge.id, totalUsd: unitUsd * context.shipmentCount, reason: '' };
  }
  if (charge.basis === 'per_cbm') {
    if (context.totalCbm <= 0) {
      return { id: charge.id, totalUsd: null, reason: '还没有体积，无法按 CBM 计算' };
    }
    return { id: charge.id, totalUsd: unitUsd * context.totalCbm, reason: '' };
  }
  if (charge.basis === 'per_weight') {
    if (context.chargeableWeightKg == null || context.chargeableWeightKg <= 0) {
      return { id: charge.id, totalUsd: null, reason: '缺少单箱毛重，未计入' };
    }
    return { id: charge.id, totalUsd: unitUsd * context.chargeableWeightKg, reason: '' };
  }
  if (context.totalActualPcs <= 0) {
    return { id: charge.id, totalUsd: null, reason: '没有实装件数，未计入' };
  }
  return { id: charge.id, totalUsd: unitUsd * context.totalActualPcs, reason: '' };
}

export function allocate(
  resolved: ResolvedSku[],
  charges: FobCharge[],
  lines: FobChargeLine[],
  totalCbm: number,
  rate: number | null,
): {
  skus: FobSkuResult[];
  truckingUsd: number | null;
  otherLocalUsd: number | null;
  totalLocalUsd: number | null;
  warnings: FobWarning[];
} {
  const warnings: FobWarning[] = [];
  const usable = lines.filter((line) => line.totalUsd != null && line.totalUsd > 0);
  const perPieceUsd = sum(
    usable
      .filter((line) => charges.find((charge) => charge.id === line.id)?.basis === 'per_piece')
      .map((line) => line.totalUsd ?? 0),
  );
  const perPieceUnit = resolved.reduce((total, sku) => total + (sku.actualPcs ?? 0), 0);
  const perPieceEach = perPieceUnit > 0 ? perPieceUsd / perPieceUnit : 0;
  // 按件费用直接加到每件上。其余费用先合成一笔，再按各 SKU 体积占比分摊。
  const poolUsd = sum(
    usable
      .filter((line) => charges.find((charge) => charge.id === line.id)?.basis !== 'per_piece')
      .map((line) => line.totalUsd ?? 0),
  );
  const hasUsable = usable.length > 0;
  if (!hasUsable && charges.some((charge) => charge.included)) {
    warnings.push({ level: 'warning', message: '本地费用还不能分摊，FOB 价格先留空。' });
  } else if (!charges.some((charge) => charge.included && charge.amount != null && charge.amount > 0)) {
    warnings.push({
      level: 'info',
      message: '还没有计入本地费用。工厂价可以先看，FOB 价格会在费用确认后出现。',
    });
  }
  if (hasUsable && poolUsd > 0 && totalCbm <= 0) {
    warnings.push({ level: 'warning', message: '没有可分摊的体积，按体积计的本地费用还不能摊到 SKU。' });
  }

  const includedTotals = usable.map((line) => ({
    code: charges.find((charge) => charge.id === line.id)?.code,
    totalUsd: line.totalUsd ?? 0,
  }));
  const hasPricedCharge = includedTotals.length > 0;
  const truckingUsd = hasPricedCharge
    ? sum(includedTotals.filter((item) => item.code === 'trucking').map((item) => item.totalUsd))
    : null;
  const totalLocalUsd = hasPricedCharge ? sum(includedTotals.map((item) => item.totalUsd)) : null;
  const otherLocalUsd =
    truckingUsd != null && totalLocalUsd != null ? totalLocalUsd - truckingUsd : null;

  const skus = resolved.map((sku) => {
    const factoryPriceUsd =
      sku.input.factoryPriceRmb != null && sku.input.factoryPriceRmb >= 0 && rate != null
        ? sku.input.factoryPriceRmb / rate
        : null;
    let localPerPcs: number | null = null;
    if (hasUsable && sku.actualPcs != null && sku.actualPcs > 0) {
      const share = totalCbm > 0 && sku.totalCbm != null ? sku.totalCbm / totalCbm : 0;
      if (poolUsd > 0 && sku.totalCbm == null) {
        localPerPcs = null;
      } else {
        localPerPcs = (poolUsd * share) / sku.actualPcs + perPieceEach;
      }
    }
    return {
      id: sku.input.id,
      sku: sku.input.sku.trim() || '—',
      name: sku.input.name.trim(),
      priceType: sku.input.priceType,
      factoryPriceRmb: sku.input.factoryPriceRmb,
      factoryPriceUsd,
      cartonSize: formatCartonSize(sku.input),
      cartonCbm: sku.cartonCbm,
      piecesPerCarton: sku.piecesPerCarton,
      orderQty: sku.orderQty,
      cartonQty: sku.cartonQty,
      actualPcs: sku.actualPcs,
      totalCbm: sku.totalCbm,
      grossWeightKg: sku.input.grossWeightKg,
      netWeightKg: sku.input.netWeightKg,
      localPerPcs,
      fobPriceUsd:
        factoryPriceUsd != null && localPerPcs != null ? factoryPriceUsd + localPerPcs : null,
      flags: sku.flags,
    };
  });

  return { skus, truckingUsd, otherLocalUsd, totalLocalUsd, warnings };
}

export function findDuplicateCodes(charges: FobCharge[]): FobChargeCode[] {
  const counts = new Map<FobChargeCode, number>();
  for (const charge of charges) {
    if (!charge.included || charge.code === 'other') {
      continue;
    }
    counts.set(charge.code, (counts.get(charge.code) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, count]) => count > 1).map(([code]) => code);
}

export function codeLabel(code: FobChargeCode): string {
  const labels: Record<FobChargeCode, string> = {
    trucking: '拖车费',
    thc: 'THC',
    documentation: '文件费',
    customs: '报关费',
    vgm: 'VGM',
    port_security: '港杂费',
    seal: '封条费',
    other: '其他费用',
  };
  return labels[code];
}

export function positive(value: number | null): number | null {
  if (value == null || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

export function ceilUnits(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.ceil(value - 1e-9);
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function dedupeWarnings(warnings: FobWarning[]): FobWarning[] {
  const seen = new Set<string>();
  return warnings.filter((item) => {
    if (seen.has(item.message)) {
      return false;
    }
    seen.add(item.message);
    return true;
  });
}

function dimensionToCbm(
  lengthCm: number | null,
  widthCm: number | null,
  heightCm: number | null,
): number | null {
  if (
    lengthCm == null ||
    widthCm == null ||
    heightCm == null ||
    lengthCm <= 0 ||
    widthCm <= 0 ||
    heightCm <= 0
  ) {
    return null;
  }
  return (lengthCm * widthCm * heightCm) / 1_000_000;
}

function toUsd(amount: number, currency: 'CNY' | 'USD', rate: number | null): number | null {
  if (currency === 'USD') {
    return amount;
  }
  if (rate == null) {
    return null;
  }
  return amount / rate;
}

function positiveInt(value: number | null): number | null {
  const number = positive(value);
  if (number == null) {
    return null;
  }
  return Math.round(number);
}

function trimNumber(value: number): string {
  return String(Number(value.toFixed(4)));
}
