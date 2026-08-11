import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TradeNewsController } from './trade-news.controller';
import { TradeNewsScheduler } from './trade-news.scheduler';
import { TradeNewsService } from './trade-news.service';
import { TradeNewsSyncService } from './trade-news-sync.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [TradeNewsController],
  providers: [TradeNewsService, TradeNewsSyncService, TradeNewsScheduler],
})
export class TradeNewsModule {}
