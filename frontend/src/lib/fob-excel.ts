import * as XLSX from 'xlsx';
import type { FobPriceType } from '@/types/api';
import {
  basisLabel,
  createLocalId,
  priceTypeLabel,
  type FobCalcResult,
  type FobDraft,
  type FobSkuInput,
} from '@/lib/fob-calc';

export const FOB_EXCEL_ACCEPT =
  '.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';

const MAX_ROWS = 200;
const MAX_BYTES = 5 * 1024 * 1024;

const HEADER_FIELDS: Record<string, keyof FobSkuInput | 'priceType'> = {
  sku: 'sku',
  item: 'sku',
  货号: 'sku',
  款号: 'sku',
  品名: 'name',
  产品名称: 'name',
  product: 'name',
  价格类型: 'priceType',
  工厂价: 'factoryPriceRmb',
  工厂价rmb: 'factoryPriceRmb',
  出厂价: 'factoryPriceRmb',
  单价: 'factoryPriceRmb',
  长: 'lengthCm',
  长cm: 'lengthCm',
  外箱长: 'lengthCm',
  宽: 'widthCm',
  宽cm: 'widthCm',
  外箱宽: 'widthCm',
  高: 'heightCm',
  高cm: 'heightCm',
  外箱高: 'heightCm',
  单箱cbm: 'supplierCbm',
  供应商单箱cbm: 'supplierCbm',
  cbm: 'supplierCbm',
  每箱装量: 'piecesPerCarton',
  装箱数: 'piecesPerCarton',
  订单数量: 'orderQty',
  数量: 'orderQty',
  单箱毛重: 'grossWeightKg',
  单箱毛重kg: 'grossWeightKg',
  毛重: 'grossWeightKg',
  单件净重: 'netWeightKg',
  单件净重kg: 'netWeightKg',
  净重: 'netWeightKg',
};

export async function importFobSkus(file: File): Promise<FobSkuInput[]> {
  if (file.size > MAX_BYTES) {
    throw new Error('文件过大，请控制在 5MB 以内');
  }
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Excel 中没有工作表');
  }
  const matrix = XLSX.utils.sheet_to_json<(string | number | null)[]>(workbook.Sheets[sheetName], {
    header: 1,
    raw: false,
    defval: '',
  });
  if (matrix.length < 2) {
    throw new Error('请使用第一行表头，并从第二行开始填写 SKU');
  }
  const columns = mapHeaders(matrix[0] ?? []);
  if (columns.length === 0) {
    throw new Error('没有识别到 SKU 表头，请先下载模板');
  }
  const skus: FobSkuInput[] = [];
  for (const row of matrix.slice(1)) {
    if (skus.length >= MAX_ROWS) {
      break;
    }
    const sku = rowToSku(row, columns);
    if (sku) {
      skus.push(sku);
    }
  }
  if (skus.length === 0) {
    throw new Error('没有读到有效的 SKU 行');
  }
  return skus;
}

export function downloadFobSkuTemplate(): void {
  const headers = [
    'SKU',
    '品名',
    '价格类型',
    '工厂价RMB',
    '长cm',
    '宽cm',
    '高cm',
    '供应商单箱CBM',
    '每箱装量',
    '订单数量',
    '单箱毛重kg',
    '单件净重kg',
  ];
  const note = [
    ['填写说明'],
    ['价格类型填 EXW 或 含税。留空按 EXW。'],
    ['尺寸单位是厘米。长宽高齐全时，按尺寸算单箱 CBM，供应商单箱 CBM 只作对照。'],
    ['每箱装量和订单数量填正整数。箱数会向上取整。'],
    ['单箱毛重是整箱毛重，不要把单件净重填到这一列。'],
  ];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([headers]), 'SKU');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(note), '填写说明');
  XLSX.writeFile(book, 'FOB-SKU导入模板.xlsx');
}

export function exportFobQuote(draft: FobDraft, result: FobCalcResult): void {
  const quoteRows = result.skus.map((sku) => ({
    SKU: sku.sku,
    品名: sku.name,
    价格类型: priceTypeLabel(sku.priceType),
    '工厂价 RMB/PCS': sku.factoryPriceRmb,
    '工厂价 USD/PCS': round(sku.factoryPriceUsd, 4),
    '外箱尺寸 cm': sku.cartonSize,
    单箱CBM: round(sku.cartonCbm, 4),
    每箱装量: sku.piecesPerCarton,
    订单数量: sku.orderQty,
    箱数: sku.cartonQty,
    实装件数: sku.actualPcs,
    '总体积 CBM': round(sku.totalCbm, 4),
    '单箱毛重 kg': sku.grossWeightKg,
    'FOB Local USD/PCS': round(sku.localPerPcs, 4),
    'FOB Price USD/PCS': round(sku.fobPriceUsd, 4),
    提示: sku.flags.join('；'),
  }));
  const chargeRows = draft.charges.map((charge) => {
    const line = result.chargeLines.find((item) => item.id === charge.id);
    return {
      费用: charge.name,
      金额: charge.amount,
      币种: charge.currency,
      计费方式: basisLabel(charge.basis),
      性质: charge.confidence === 'confirmed' ? '已确认' : '估算',
      来源方式: charge.origin === 'ai' ? 'AI 搜索' : '手填',
      是否计入: charge.included ? '是' : '否',
      '本票合计 USD': round(line?.totalUsd ?? null, 2),
      未计入原因: line?.reason ?? '',
      来源标题: charge.sourceTitle,
      来源链接: charge.sourceUrl,
      来源日期: charge.sourceDate,
      备注: charge.note,
    };
  });
  const summary = [
    ['工厂', [draft.country, draft.province, draft.city, draft.address].filter(Boolean).join(' ')],
    ['起运港', draft.port],
    ['柜型', draft.containerType],
    ['汇率 RMB/USD', draft.exchangeRate],
    ['单柜容量 CBM', draft.containerCapacityCbm],
    ['单柜限重 kg', draft.containerPayloadKg],
    ['票数', draft.shipmentCount],
    ['总 CBM', round(result.totalCbm, 4)],
    ['预计柜数', result.containerQty],
    ['总毛重 kg', round(result.chargeableWeightKg, 2)],
    ['拖车费合计 USD', round(result.truckingUsd, 2)],
    ['港杂及其他 USD', round(result.otherLocalUsd, 2)],
    ['FOB Local 合计 USD', round(result.totalLocalUsd, 2)],
    ['搜索时间', draft.lastSearch?.searchedAt ?? ''],
    ['搜索说明', draft.lastSearch?.summary ?? ''],
    ['计算说明', 'FOB 不含海运费。本地费用按体积占比分摊，件数用向上取整后的实装数量。AI 费用是估算。'],
  ];

  const book = XLSX.utils.book_new();
  const quoteSheet = XLSX.utils.json_to_sheet(quoteRows);
  quoteSheet['!cols'] = [{ wch: 16 }, { wch: 18 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(book, quoteSheet, '报价明细');
  XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(chargeRows), '费用来源');
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(summary), '汇总');
  const port = draft.port.replace(/[\\/:*?"<>|]/g, '').trim() || '报价';
  XLSX.writeFile(book, `FOB报价_${port}_${today()}.xlsx`);
}

function mapHeaders(headerRow: Array<string | number | null>): Array<keyof FobSkuInput | 'priceType' | null> {
  return headerRow.map((cell) => {
    const key = normalizeHeader(String(cell ?? ''));
    return HEADER_FIELDS[key] ?? null;
  });
}

function rowToSku(
  row: Array<string | number | null>,
  columns: Array<keyof FobSkuInput | 'priceType' | null>,
): FobSkuInput | null {
  const sku = emptyImportedSku();
  let hasValue = false;
  columns.forEach((field, index) => {
    if (!field) {
      return;
    }
    const raw = String(row[index] ?? '').trim();
    if (!raw) {
      return;
    }
    hasValue = true;
    assignSkuCell(sku, field, raw);
  });
  return hasValue ? sku : null;
}

function assignSkuCell(sku: FobSkuInput, field: keyof FobSkuInput | 'priceType', raw: string): void {
  switch (field) {
    case 'sku':
    case 'name':
      sku[field] = raw.slice(0, 120);
      return;
    case 'priceType':
      sku.priceType = parsePriceType(raw);
      return;
    case 'factoryPriceRmb':
    case 'lengthCm':
    case 'widthCm':
    case 'heightCm':
    case 'supplierCbm':
    case 'piecesPerCarton':
    case 'orderQty':
    case 'grossWeightKg':
    case 'netWeightKg':
      sku[field] = parseNumber(raw);
      return;
    default:
      return;
  }
}

function emptyImportedSku(): FobSkuInput {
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

function parsePriceType(value: string): FobPriceType {
  return /含税|tax/i.test(value) ? 'tax_included' : 'exw';
}

function parseNumber(value: string): number | null {
  const parsed = Number(value.replace(/,/g, '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '').replace(/[()（）]/g, '');
}

function round(value: number | null, digits: number): number | string {
  if (value == null || !Number.isFinite(value)) {
    return '';
  }
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function today(): string {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}${month}${day}`;
}
