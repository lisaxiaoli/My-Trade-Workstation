import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import { TradeNewsService } from './trade-news.service';

const JOB_NAME = 'trade-news-daily';

@Injectable()
export class TradeNewsScheduler implements OnModuleInit {
  private readonly logger = new Logger(TradeNewsScheduler.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly tradeNewsService: TradeNewsService,
  ) {}

  onModuleInit(): void {
    const enabled =
      this.configService.get<string>('TRADE_NEWS_CRON_ENABLED', 'true') !==
      'false';
    if (!enabled) {
      this.logger.log('[trade-news] 定时同步已关闭（TRADE_NEWS_CRON_ENABLED=false）');
      return;
    }

    const expression =
      this.configService.get<string>('TRADE_NEWS_CRON', '0 10 * * *') ??
      '0 10 * * *';
    const timeZone =
      this.configService.get<string>('TRADE_NEWS_TZ', 'Asia/Shanghai') ??
      'Asia/Shanghai';

    const job = new CronJob(
      expression,
      () => {
        void this.runCron();
      },
      null,
      true,
      timeZone,
    );

    this.schedulerRegistry.addCronJob(JOB_NAME, job);
    this.logger.log(
      `[trade-news] 已注册定时任务 cron="${expression}" tz=${timeZone}`,
    );
  }

  private async runCron(): Promise<void> {
    this.logger.log('[trade-news] 定时同步开始');
    try {
      const result = await this.tradeNewsService.sync('cron');
      this.logger.log(
        `[trade-news] 定时同步结束 status=${result.status}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`[trade-news] 定时同步异常 → ${message}`);
    }
  }
}
