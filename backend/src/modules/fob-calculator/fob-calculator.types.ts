export const FOB_CHARGE_CODES = [
  'trucking',
  'thc',
  'documentation',
  'customs',
  'vgm',
  'port_security',
  'seal',
  'other',
] as const;

export type FobChargeCode = (typeof FOB_CHARGE_CODES)[number];

export const FOB_CHARGE_BASIS = [
  'per_container',
  'per_shipment',
  'per_cbm',
  'per_weight',
  'per_piece',
] as const;

export type FobChargeBasis = (typeof FOB_CHARGE_BASIS)[number];

export type FobChargeCurrency = 'CNY' | 'USD';

export interface FobLocalCharge {
  id: string;
  code: FobChargeCode;
  name: string;
  amount: number;
  currency: FobChargeCurrency;
  basis: FobChargeBasis;
  /** AI 搜索结果一律是估算；用户事后可在前端改成已确认 */
  confidence: 'estimated';
  origin: 'ai';
  included: boolean;
  sourceTitle: string;
  sourceUrl: string;
  sourceDate: string;
  note: string;
}

export interface FobCitation {
  title: string;
  url: string;
  publishTime: string;
  siteName: string;
}

export interface FobLocalCostSearchResult {
  searchedAt: string;
  locationLabel: string;
  summary: string;
  gaps: string[];
  charges: FobLocalCharge[];
  citations: FobCitation[];
}
