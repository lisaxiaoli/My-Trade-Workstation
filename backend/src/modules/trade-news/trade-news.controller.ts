import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { QueryTradeNewsDto } from './dto/query-trade-news.dto';
import { SyncTradeNewsDto } from './dto/sync-trade-news.dto';
import { TradeNewsService, type PaginatedTradeNews } from './trade-news.service';
import type {
  TradeNewsListItem,
  TradeNewsMeta,
  TradeNewsSourceCode,
  TradeNewsSyncLogResponse,
} from './trade-news.types';

@Controller('trade-news')
export class TradeNewsController {
  constructor(private readonly tradeNewsService: TradeNewsService) {}

  @Get('meta')
  getMeta(): TradeNewsMeta {
    return this.tradeNewsService.getMeta();
  }

  @Get('sync/latest')
  getLatestSync(): Promise<TradeNewsSyncLogResponse | null> {
    return this.tradeNewsService.getLatestSyncLog();
  }

  @Get()
  findAll(@Query() query: QueryTradeNewsDto): Promise<PaginatedTradeNews> {
    return this.tradeNewsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string): Promise<TradeNewsListItem> {
    return this.tradeNewsService.findOne(id);
  }

  @Post('sync')
  sync(@Body() body: SyncTradeNewsDto): Promise<TradeNewsSyncLogResponse> {
    return this.tradeNewsService.sync(
      'manual',
      body.sources as TradeNewsSourceCode[] | undefined,
    );
  }
}
