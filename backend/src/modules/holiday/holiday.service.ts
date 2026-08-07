import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import Holidays from 'date-holidays';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateHolidayPreferenceDto } from './dto/update-holiday-preference.dto';

/** 影响工作日的节日类型（公休 / 银行假） */
const WORKDAY_TYPES = new Set(['public', 'bank']);
const PREFERENCE_ID = 'default';
const MAX_COUNTRIES = 3;

/** 与 Prisma Holiday 表字段对齐（避免依赖 Client 的模型类型导出） */
interface HolidayRecord {
  id: string;
  country: string;
  date: Date;
  name: string;
  type: string;
  source: string;
}

export interface HolidayResponse {
  id: string;
  country: string;
  date: string;
  name: string;
  type: string;
  source: string;
}

export interface SyncHolidayResult {
  country: string;
  year: number;
  upserted: number;
}

export interface HolidayPreferenceResponse {
  countries: string[];
  activeCountry: string | null;
  updatedAt: string;
}

export interface SaveHolidayPreferenceResult {
  preference: HolidayPreferenceResponse;
  syncResults: SyncHolidayResult[];
}

@Injectable()
export class HolidayService {
  private readonly logger = new Logger(HolidayService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async findByRange(
    countriesRaw: string,
    start: string,
    end: string,
    mode: 'workday' | 'all' = 'workday',
  ): Promise<HolidayResponse[]> {
    const countries = this.parseCountries(countriesRaw);
    if (countries.length === 0) {
      throw new BadRequestException('至少指定一个有效国家代码');
    }

    const startDate = this.toDateOnly(start);
    const endDate = this.toDateOnly(end);
    if (startDate > endDate) {
      throw new BadRequestException('开始日期不能晚于结束日期');
    }

    const list = await this.prisma.holiday.findMany({
      where: {
        country: { in: countries },
        date: { gte: startDate, lte: endDate },
        ...(mode === 'workday' ? { type: { in: [...WORKDAY_TYPES] } } : {}),
      },
      orderBy: [{ date: 'asc' }, { country: 'asc' }, { name: 'asc' }],
    });

    return list.map((item) => this.toResponse(item));
  }

  async getPreference(): Promise<HolidayPreferenceResponse> {
    const existing = await this.prisma.holidayPreference.findUnique({
      where: { id: PREFERENCE_ID },
    });

    if (!existing) {
      return {
        countries: [],
        activeCountry: null,
        updatedAt: new Date().toISOString(),
      };
    }

    return this.toPreferenceResponse(
      existing.countries,
      existing.activeCountry,
      existing.updatedAt,
    );
  }

  /** 保存收藏国家（最多 3 个）；国家列表变化时才同步当年节日 */
  async savePreference(
    dto: UpdateHolidayPreferenceDto,
  ): Promise<SaveHolidayPreferenceResult> {
    const countries = [
      ...new Set(
        dto.countries.map((code) => code.trim().toUpperCase()).filter(Boolean),
      ),
    ];

    if (countries.length > MAX_COUNTRIES) {
      throw new BadRequestException(`最多选择 ${MAX_COUNTRIES} 个国家`);
    }

    let activeCountry: string | null;
    if (dto.activeCountry === undefined) {
      activeCountry = countries[0] ?? null;
    } else if (dto.activeCountry === null || dto.activeCountry === '') {
      activeCountry = countries[0] ?? null;
    } else {
      activeCountry = dto.activeCountry.trim().toUpperCase();
      if (!countries.includes(activeCountry)) {
        throw new BadRequestException('当前查看国家必须属于已选国家列表');
      }
    }

    const existing = await this.prisma.holidayPreference.findUnique({
      where: { id: PREFERENCE_ID },
    });
    const prevCountries = Array.isArray(existing?.countries)
      ? existing.countries.filter((item): item is string => typeof item === 'string')
      : [];
    const countriesChanged =
      prevCountries.length !== countries.length ||
      [...prevCountries].sort().join(',') !== [...countries].sort().join(',');

    const saved = await this.prisma.holidayPreference.upsert({
      where: { id: PREFERENCE_ID },
      create: {
        id: PREFERENCE_ID,
        countries: countries as Prisma.InputJsonValue,
        activeCountry,
      },
      update: {
        countries: countries as Prisma.InputJsonValue,
        activeCountry,
      },
    });

    const syncResults: SyncHolidayResult[] = [];
    if (countriesChanged) {
      const year = new Date().getFullYear();
      for (const country of countries) {
        syncResults.push(await this.syncFromDateHolidays(country, year));
      }
    }

    this.logger.log(
      `[Holiday] 保存偏好 → [${countries.join(',')}] active=${activeCountry ?? '-'}${
        countriesChanged ? '（已同步节日）' : '（仅切换查看国）'
      }`,
    );

    return {
      preference: this.toPreferenceResponse(
        saved.countries,
        saved.activeCountry,
        saved.updatedAt,
      ),
      syncResults,
    };
  }

  async syncFromDateHolidays(
    countryInput?: string,
    yearInput?: number,
  ): Promise<SyncHolidayResult> {
    const defaultCountry =
      this.configService.get<string>('HOLIDAY_DEFAULT_COUNTRY') ?? 'CN';
    const country = (countryInput || defaultCountry).trim().toUpperCase();
    const year = yearInput ?? new Date().getFullYear();

    if (!/^[A-Z]{2}$/.test(country)) {
      throw new BadRequestException('国家代码须为 2 位字母，如 CN');
    }
    if (year < 1970 || year > 2100) {
      throw new BadRequestException('年份无效');
    }

    const hd = new Holidays(country);
    const rawList = hd.getHolidays(year);
    if (!rawList || rawList.length === 0) {
      throw new BadRequestException(
        `未能从 date-holidays 获取 ${country} ${year} 年节日，请确认国家代码是否支持`,
      );
    }

    let upserted = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const item of rawList) {
        const date = this.toDateOnly(String(item.date).slice(0, 10));
        const name = item.name?.trim();
        const type = item.type?.trim() || 'observance';
        if (!name) {
          continue;
        }

        await tx.holiday.upsert({
          where: {
            country_date_name: {
              country,
              date,
              name,
            },
          },
          create: {
            country,
            date,
            name,
            type,
            source: 'date-holidays',
          },
          update: {
            type,
            source: 'date-holidays',
          },
        });
        upserted += 1;
      }
    });

    this.logger.log(
      `[Holiday] 同步完成 → ${country} ${year}，upsert ${upserted} 条`,
    );
    return { country, year, upserted };
  }

  private parseCountries(raw: string): string[] {
    return [
      ...new Set(
        raw
          .split(',')
          .map((item) => item.trim().toUpperCase())
          .filter((item) => /^[A-Z]{2}$/.test(item)),
      ),
    ];
  }

  private toDateOnly(value: string): Date {
    const isoDate = value.slice(0, 10);
    return new Date(`${isoDate}T00:00:00.000Z`);
  }

  private toResponse(item: HolidayRecord): HolidayResponse {
    return {
      id: item.id,
      country: item.country,
      date: item.date.toISOString().slice(0, 10),
      name: item.name,
      type: item.type,
      source: item.source,
    };
  }

  private toPreferenceResponse(
    countriesJson: Prisma.JsonValue,
    activeCountry: string | null,
    updatedAt: Date,
  ): HolidayPreferenceResponse {
    const countries = Array.isArray(countriesJson)
      ? countriesJson.filter((item): item is string => typeof item === 'string')
      : [];

    return {
      countries,
      activeCountry,
      updatedAt: updatedAt.toISOString(),
    };
  }
}
