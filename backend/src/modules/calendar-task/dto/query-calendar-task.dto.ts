import { IsDateString, IsNotEmpty } from 'class-validator';

export class QueryCalendarTaskDto {
  @IsDateString({}, { message: '开始日期格式无效' })
  @IsNotEmpty({ message: '开始日期不能为空' })
  start!: string;

  @IsDateString({}, { message: '结束日期格式无效' })
  @IsNotEmpty({ message: '结束日期不能为空' })
  end!: string;
}
