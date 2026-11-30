import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { TagModule } from './modules/tag/tag.module';
import { ChecklistModule } from './modules/checklist/checklist.module';
import { CalendarTaskModule } from './modules/calendar-task/calendar-task.module';
import { HolidayModule } from './modules/holiday/holiday.module';
import { UploadModule } from './modules/upload/upload.module';
import { NotebookModule } from './modules/notebook/notebook.module';
import { NotebookFolderModule } from './modules/notebook-folder/notebook-folder.module';
import { TradeNewsModule } from './modules/trade-news/trade-news.module';
import { PromptTemplateModule } from './modules/prompt-template/prompt-template.module';
import { FobLocalCostModule } from './modules/fob-calculator/fob-calculator.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    TagModule,
    ChecklistModule,
    CalendarTaskModule,
    HolidayModule,
    UploadModule,
    NotebookModule,
    NotebookFolderModule,
    TradeNewsModule,
    PromptTemplateModule,
    FobLocalCostModule,
  ],
})
export class AppModule {}
