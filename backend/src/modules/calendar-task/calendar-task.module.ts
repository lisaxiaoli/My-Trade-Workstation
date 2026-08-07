import { Module } from '@nestjs/common';
import { CalendarTaskController } from './calendar-task.controller';
import { CalendarTaskService } from './calendar-task.service';

@Module({
  controllers: [CalendarTaskController],
  providers: [CalendarTaskService],
})
export class CalendarTaskModule {}
