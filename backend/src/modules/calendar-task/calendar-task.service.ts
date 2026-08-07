import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CalendarTask } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCalendarTaskDto } from './dto/create-calendar-task.dto';
import { UpdateCalendarTaskDto } from './dto/update-calendar-task.dto';

@Injectable()
export class CalendarTaskService {
  private readonly logger = new Logger(CalendarTaskService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findByRange(start: string, end: string): Promise<CalendarTask[]> {
    const startDate = this.toDateOnly(start);
    const endDate = this.toDateOnly(end);

    return this.prisma.calendarTask.findMany({
      where: {
        taskDate: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: [{ dueAt: 'asc' }, { priority: 'asc' }],
    });
  }

  async create(dto: CreateCalendarTaskDto): Promise<CalendarTask> {
    const created = await this.prisma.calendarTask.create({
      data: {
        title: dto.title.trim(),
        remark: dto.remark?.trim() || null,
        taskDate: this.toDateOnly(dto.taskDate),
        dueAt: new Date(dto.dueAt),
        priority: dto.priority,
        status: 'pending',
      },
    });

    this.logger.log(`[CalendarTask] 创建任务 → ${created.title} (${created.id})`);
    return created;
  }

  async update(id: string, dto: UpdateCalendarTaskDto): Promise<CalendarTask> {
    await this.ensureExists(id);

    const updated = await this.prisma.calendarTask.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.remark !== undefined ? { remark: dto.remark.trim() || null } : {}),
        ...(dto.taskDate !== undefined ? { taskDate: this.toDateOnly(dto.taskDate) } : {}),
        ...(dto.dueAt !== undefined ? { dueAt: new Date(dto.dueAt) } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });

    this.logger.log(`[CalendarTask] 更新任务 → ${updated.title} (${updated.id})`);
    return updated;
  }

  async remove(id: string): Promise<void> {
    const existing = await this.ensureExists(id);
    await this.prisma.calendarTask.delete({ where: { id } });
    this.logger.log(`[CalendarTask] 删除任务 → ${existing.title} (${id})`);
  }

  private async ensureExists(id: string): Promise<CalendarTask> {
    const existing = await this.prisma.calendarTask.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('日历任务不存在');
    }
    return existing;
  }

  /** 将 ISO 字符串规范为当日 UTC 00:00:00，便于 Date 字段查询 */
  private toDateOnly(value: string): Date {
    const isoDate = value.slice(0, 10);
    return new Date(`${isoDate}T00:00:00.000Z`);
  }
}
