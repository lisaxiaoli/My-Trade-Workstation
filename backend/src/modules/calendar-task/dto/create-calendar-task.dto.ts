import { IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCalendarTaskDto {
  @IsString()
  @IsNotEmpty({ message: '任务标题不能为空' })
  @MaxLength(200, { message: '任务标题最多200个字符' })
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: '备注最多500个字符' })
  remark?: string;

  @IsDateString({}, { message: '日历日期格式无效' })
  taskDate!: string;

  @IsDateString({}, { message: '截止时间格式无效' })
  dueAt!: string;

  @IsString()
  @IsIn(['p0', 'p1', 'p2', 'p3'], { message: '优先级必须为 p0 / p1 / p2 / p3' })
  priority!: string;
}
