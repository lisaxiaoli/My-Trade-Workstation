import { BadRequestException } from '@nestjs/common';
import type { ArkUrlCitation } from '../../common/utils/ark-responses';
import type { FobChargeCode, FobCitation, FobLocalCharge } from './fob-calculator.types';
import {
  asRecord,
  normalizeBasis,
  normalizeCode,
  normalizeCurrency,
  normalizeDate,
  readAmount,
  readStringList,
  readText,
  trimList,
  urlsMatch,
} from './fob-charge.util';

const CODE_LABELS: Record<FobChargeCode, string> = {
  trucking: '工厂到港拖车费',
  thc: 'THC 码头操作费',
  documentation: '文件费',
  customs: '出口报关费',
  vgm: 'VGM 过磅费',
  port_security: '港口安保/港杂费',
  seal: '封条费',
  other: '其他起运港本地费',
};

const AMOUNT_CAP = 10_000_000;
const MAX_CHARGES = 12;
const MAX_GAPS = 8;

export interface ParsedFobSearch {
  summary: string;
  gaps: string[];
  charges: FobLocalCharge[];
  citations: FobCitation[];
}

export function parseFobSearchPayload(
  text: string,
  citations: ArkUrlCitation[],
): ParsedFobSearch {
  const raw = extractJsonObject(text);
  const record = asRecord(raw);
  const gaps = readStringList(record?.gaps);
  const summary = readText(record?.summary, 300);
  const dropped: string[] = [];
  const charges: FobLocalCharge[] = [];

  if (citations.length === 0) {
    return {
      summary:
        summary ||
        '这次没有拿到可核对的网页来源，所以没有填入任何费用。',
      gaps: trimList(
        [
          '没有检索到来源链接。请改手动填写，或确认已开通联网搜索后重试。',
          ...gaps,
        ],
        MAX_GAPS,
      ),
      charges: [],
      citations: [],
    };
  }

  const items = Array.isArray(record?.charges) ? record.charges : [];
  for (const item of items) {
    if (charges.length >= MAX_CHARGES) {
      dropped.push('超出条数的费用已忽略');
      break;
    }
    const accepted = acceptCharge(item, citations, charges, dropped);
    if (accepted) {
      charges.push(accepted);
    }
  }

  return {
    summary: summary || '以下为公开网页上的估算，请对照来源确认后再用于报价。',
    gaps: trimList([...gaps, ...dropped], MAX_GAPS),
    charges,
    citations: citations.slice(0, 8).map((item) => ({
      title: item.title,
      url: item.url,
      publishTime: item.publishTime,
      siteName: item.siteName,
    })),
  };
}

function acceptCharge(
  item: unknown,
  citations: ArkUrlCitation[],
  existing: FobLocalCharge[],
  dropped: string[],
): FobLocalCharge | null {
  const record = asRecord(item);
  if (!record) {
    return null;
  }
  const name = readText(record.name, 40);
  const code = normalizeCode(readText(record.code, 40), name);
  const label = name || CODE_LABELS[code];
  const amount = readAmount(record.amount);
  if (amount == null) {
    dropped.push(`${label}：来源没有给出可用金额，已跳过`);
    return null;
  }
  if (amount > AMOUNT_CAP) {
    dropped.push(`${label}：金额异常，已跳过`);
    return null;
  }
  const currency = normalizeCurrency(record.currency);
  const basis = normalizeBasis(record.basis, label);
  if (!currency || !basis) {
    dropped.push(`${label}：币种或计费方式无法识别，已跳过`);
    return null;
  }
  const sourceUrl = readText(record.sourceUrl, 500);
  const citation = citations.find((entry) => urlsMatch(sourceUrl, entry.url));
  if (!citation) {
    dropped.push(`${label}：链接不在本次搜索结果里，已跳过`);
    return null;
  }
  const similar = existing.find(
    (entry) =>
      entry.code === code &&
      entry.basis === basis &&
      entry.currency === currency &&
      Math.abs(entry.amount - amount) / amount <= 0.03,
  );
  if (similar) {
    dropped.push(`已合并重复的${label}`);
    return null;
  }

  return {
    id: crypto.randomUUID(),
    code,
    name: label,
    amount,
    currency,
    basis,
    confidence: 'estimated',
    origin: 'ai',
    included: true,
    sourceTitle: readText(record.sourceTitle, 120) || citation.title || citation.siteName,
    sourceUrl: citation.url,
    sourceDate: normalizeDate(readText(record.sourceDate, 32) || citation.publishTime),
    note: readText(record.note, 160),
  };
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced?.[1] ?? trimmed).trim();
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start < 0 || end <= start) {
    throw new BadRequestException('模型未返回费用数据，请重试');
  }
  try {
    return JSON.parse(body.slice(start, end + 1)) as unknown;
  } catch {
    throw new BadRequestException('模型返回的费用格式无法解析，请重试');
  }
}
