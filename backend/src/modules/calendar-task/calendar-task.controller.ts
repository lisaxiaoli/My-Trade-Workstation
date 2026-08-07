import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CalendarTask } from '@prisma/client';
import { CalendarTaskService } from './calendar-task.service';
import { CreateCalendarTaskDto } from './dto/create-calendar-task.dto';
import { UpdateCalendarTaskDto } from './dto/update-calendar-task.dto';
import { QueryCalendarTaskDto } from './dto/query-calendar-task.dto';

@Controller('calendar-tasks')
export class CalendarTaskController {
  constructor(private readonly calendarTaskService: CalendarTaskService) {}

  @Get()
  findByRange(@Query() query: QueryCalendarTaskDto): Promise<CalendarTask[]> {
    return this.calendarTaskService.findByRange(query.start, query.end);
  }

  @Post()
  create(@Body() dto: CreateCalendarTaskDto): Promise<CalendarTask> {
    return this.calendarTaskService.create(dto);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCalendarTaskDto,
  ): Promise<CalendarTask> {
    return this.calendarTaskService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<{ success: true }> {
    await this.calendarTaskService.remove(id);
    return { success: true };
  }
}
