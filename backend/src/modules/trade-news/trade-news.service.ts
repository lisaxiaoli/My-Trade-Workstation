import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { QueryTradeNewsDto } from './dto/query-trade-news.dto';
import { TradeNewsSyncService } from './trade-news-sync.service';
import {
  TRADE_NEWS_SOURCES,
  TRADE_NEWS_TOPICS,
  type TradeNewsListItem,
  type TradeNewsMeta,
  type TradeNewsSourceCode,
  type TradeNewsSyncLogResponse,
  type TradeNewsSyncTrigger,
} from './trade-news.types';
import { toListItem, toSyncLogResponse } from './util/trade-news-mapper';

export interface PaginatedTradeNews {
  items: TradeNewsListItem[];
  total: number;
  page: number;
  pageSize: number;
}

@Injectable()
export class TradeNewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly syncService: TradeNewsSyncService,
  ) {}

  getMeta(): TradeNewsMeta {
    return {
      topics: TRADE_NEWS_TOPICS,
      sources: TRADE_NEWS_SOURCES,
    };
  }

  async findAll(query: QueryTradeNewsDto): Promise<PaginatedTradeNews> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const sortBy = query.sortBy ?? 'publishedAt';
    const sortOrder = query.sortOrder ?? 'desc';

    const where: Prisma.TradeNewsWhereInput = {};
    if (query.topic?.trim()) where.topic = query.topic.trim();
    if (query.source?.trim()) where.source = query.source.trim();

    const keyword = query.keyword?.trim();
    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { summary: { contains: keyword } },
      ];
    }

    if (query.start || query.end) {
      where.publishedAt = {};
      if (query.start) {
        const start = new Date(query.start);
        if (Number.isNaN(start.getTime())) {
          throw new BadRequestException('start 不是有效日期');
        }
        where.publishedAt.gte = start;
      }
      if (query.end) {
        const end = new Date(query.end);
        if (Number.isNaN(end.getTime())) {
          throw new BadRequestException('end 不是有效日期');
        }
        where.publishedAt.lte = end;
      }
    }

    const orderBy: Prisma.TradeNewsOrderByWithRelationInput[] =
      sortBy === 'fetchedAt'
        ? [{ fetchedAt: sortOrder }]
        : [{ publishedAt: sortOrder }, { fetchedAt: sortOrder }];

    const [rows, total] = await Promise.all([
      this.prisma.tradeNews.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.tradeNews.count({ where }),
    ]);

    return {
      items: rows.map((row) => toListItem(row)),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: string): Promise<TradeNewsListItem> {
    const row = await this.prisma.tradeNews.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('资讯不存在');
    return toListItem(row);
  }

  async getLatestSyncLog(): Promise<TradeNewsSyncLogResponse | null> {
    const log = await this.prisma.tradeNewsSyncLog.findFirst({
      orderBy: { startedAt: 'desc' },
    });
    if (!log) return null;
    return toSyncLogResponse(log);
  }

  sync(
    trigger: TradeNewsSyncTrigger,
    sourceFilter?: TradeNewsSourceCode[],
  ): Promise<TradeNewsSyncLogResponse> {
    return this.syncService.sync(trigger, sourceFilter);
  }
}
