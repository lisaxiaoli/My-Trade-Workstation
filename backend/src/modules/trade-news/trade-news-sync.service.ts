import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { fetchGnewsSource } from './sources/gnews.source';
import {
  createCnCacsConfig,
  fetchHtmlListSource,
} from './sources/html-list.source';
import { fetchRssSource } from './sources/rss.source';
import {
  TRUSTED_LIST_SOURCES,
  type RawTradeNewsItem,
  type TradeNewsSourceCode,
  type TradeNewsSourceResult,
  type TradeNewsSyncLogResponse,
  type TradeNewsSyncStatus,
  type TradeNewsSyncSummary,
  type TradeNewsSyncTrigger,
} from './trade-news.types';
import {
  assignTopicWithSourceFallback,
  passesB2bFilter,
} from './util/topic-rules';
import {
  hashNormalizedUrl,
  normalizeUrl,
  truncateSummary,
  truncateTitle,
} from './util/url-normalize';
import { toSyncLogResponse } from './util/trade-news-mapper';
import { TitleDedupIndex } from './util/title-similarity';
import { getConfiguredSourceUrl } from './util/source-config';

@Injectable()
export class TradeNewsSyncService {
  private readonly logger = new Logger(TradeNewsSyncService.name);
  private syncing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async sync(
    trigger: TradeNewsSyncTrigger,
    sourceFilter?: TradeNewsSourceCode[],
  ): Promise<TradeNewsSyncLogResponse> {
    if (this.syncing) {
      throw new BadRequestException('已有同步任务进行中，请稍后再试');
    }

    this.syncing = true;
    const startedAt = new Date();
    const log = await this.prisma.tradeNewsSyncLog.create({
      data: {
        trigger,
        startedAt,
        status: 'running',
        summary: {},
      },
    });

    try {
      const targets = this.resolveSources(sourceFilter);
      const titleIndex = await this.buildTitleDedupIndex();
      const summary: TradeNewsSyncSummary = {};

      for (const source of targets) {
        summary[source] = await this.syncOneSource(source, titleIndex);
      }

      const statuses = Object.values(summary);
      const hasError = statuses.some((s) => Boolean(s.error));
      const hasOk = statuses.some((s) => !s.error);
      let status: TradeNewsSyncStatus = 'success';
      if (hasError && hasOk) status = 'partial';
      else if (hasError && !hasOk) status = 'failed';

      const updated = await this.prisma.tradeNewsSyncLog.update({
        where: { id: log.id },
        data: {
          finishedAt: new Date(),
          status,
          summary: summary as unknown as Prisma.InputJsonValue,
        },
      });

      this.logger.log(
        `[trade-news] 同步完成 trigger=${trigger} status=${status} → ${JSON.stringify(summary)}`,
      );
      return toSyncLogResponse(updated);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const updated = await this.prisma.tradeNewsSyncLog.update({
        where: { id: log.id },
        data: {
          finishedAt: new Date(),
          status: 'failed',
          summary: {
            _global: {
              fetched: 0,
              inserted: 0,
              skipped: 0,
              filtered: 0,
              error: message,
            },
          } as Prisma.InputJsonValue,
        },
      });
      this.logger.error(`[trade-news] 同步失败 → ${message}`);
      return toSyncLogResponse(updated);
    } finally {
      this.syncing = false;
    }
  }

  private async buildTitleDedupIndex(): Promise<TitleDedupIndex> {
    const threshold = Number(
      this.configService.get<string>(
        'TRADE_NEWS_TITLE_SIMILARITY_THRESHOLD',
        '0.92',
      ) ?? '0.92',
    );
    const days = Number(
      this.configService.get<string>('TRADE_NEWS_TITLE_DEDUP_DAYS', '30') ??
        '30',
    );
    const lookbackDays = Number.isFinite(days) && days > 0 ? days : 30;
    const since = new Date();
    since.setDate(since.getDate() - lookbackDays);

    const seed = await this.prisma.tradeNews.findMany({
      where: { fetchedAt: { gte: since } },
      select: { id: true, title: true },
      orderBy: { fetchedAt: 'desc' },
      take: 5000,
    });

    const safeThreshold =
      Number.isFinite(threshold) && threshold > 0 && threshold <= 1
        ? threshold
        : 0.92;

    this.logger.log(
      `[trade-news] 标题去重索引 → seed=${seed.length} days=${lookbackDays} threshold=${safeThreshold}`,
    );
    return new TitleDedupIndex(safeThreshold, seed);
  }

  private resolveSources(
    sourceFilter?: TradeNewsSourceCode[],
  ): TradeNewsSourceCode[] {
    if (sourceFilter && sourceFilter.length > 0) return sourceFilter;

    const sources: TradeNewsSourceCode[] = [];
    for (const code of TRUSTED_LIST_SOURCES) {
      if (getConfiguredSourceUrl(this.configService, code).trim()) {
        sources.push(code);
      }
    }
    if (this.isGnewsEnabled()) sources.push('gnews');
    return sources;
  }

  private isGnewsEnabled(): boolean {
    const flag =
      this.configService.get<string>('TRADE_NEWS_GNEWS_ENABLED', 'false') ===
      'true';
    const key = this.configService.get<string>('GNEWS_API_KEY', '')?.trim();
    return flag && Boolean(key);
  }

  private async syncOneSource(
    source: TradeNewsSourceCode,
    titleIndex: TitleDedupIndex,
  ): Promise<TradeNewsSourceResult> {
    const result: TradeNewsSourceResult = {
      fetched: 0,
      inserted: 0,
      skipped: 0,
      filtered: 0,
    };

    try {
      const rawItems = await this.fetchSource(source);
      result.fetched = rawItems.length;
      for (const item of rawItems) {
        const outcome = await this.persistItem(item, titleIndex);
        if (outcome === 'inserted') result.inserted += 1;
        else if (outcome === 'skipped') result.skipped += 1;
        else result.filtered += 1;
      }
    } catch (err) {
      result.error = err instanceof Error ? err.message : String(err);
      this.logger.warn(`[trade-news] 源 ${source} 失败 → ${result.error}`);
    }

    return result;
  }

  private async fetchSource(
    source: TradeNewsSourceCode,
  ): Promise<RawTradeNewsItem[]> {
    switch (source) {
      case 'us-commerce-news':
      case 'us-ita-tradeology':
      case 'eu-trade-news':
      case 'cn-china-briefing':
      case 'wto-news':
        return fetchRssSource(
          source,
          getConfiguredSourceUrl(this.configService, source),
        );
      case 'cn-cacs':
        return fetchHtmlListSource(
          createCnCacsConfig(
            getConfiguredSourceUrl(this.configService, source),
          ),
        );
      case 'gnews': {
        const key = this.configService.get<string>('GNEWS_API_KEY', '') ?? '';
        const q =
          this.configService.get<string>('TRADE_NEWS_GNEWS_QUERY', '') ?? '';
        return fetchGnewsSource(key, q);
      }
      default:
        throw new Error(`未知数据源: ${source}`);
    }
  }

  private async persistItem(
    item: RawTradeNewsItem,
    titleIndex: TitleDedupIndex,
  ): Promise<'inserted' | 'skipped' | 'filtered'> {
    if (!passesB2bFilter(item.source, item.title, item.summary)) {
      return 'filtered';
    }

    let normalized: string;
    try {
      normalized = normalizeUrl(item.url);
    } catch {
      return 'filtered';
    }

    const title = truncateTitle(item.title);
    const urlHash = hashNormalizedUrl(normalized);
    const existing = await this.prisma.tradeNews.findUnique({
      where: { urlHash },
      select: { id: true },
    });
    if (existing) return 'skipped';

    if (titleIndex.findDuplicate(title)) {
      return 'skipped';
    }

    try {
      const created = await this.prisma.tradeNews.create({
        data: {
          source: item.source,
          title,
          summary: truncateSummary(item.summary),
          url: normalized,
          urlHash,
          topic: assignTopicWithSourceFallback(
            item.source,
            item.title,
            item.summary,
          ),
          publishedAt: item.publishedAt,
          fetchedAt: new Date(),
        },
      });
      titleIndex.register({ id: created.id, title: created.title });
      return 'inserted';
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        return 'skipped';
      }
      throw err;
    }
  }
}
