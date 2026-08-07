import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { TagModule } from './modules/tag/tag.module';
import { ChecklistModule } from './modules/checklist/checklist.module';
import { CalendarTaskModule } from './modules/calendar-task/calendar-task.module';
import { HolidayModule } from './modules/holiday/holiday.module';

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
  ],
})
export class AppModule {}
