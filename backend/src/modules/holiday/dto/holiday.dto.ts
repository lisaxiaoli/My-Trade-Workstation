import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class QueryHolidayDto {
  /**
   * 逗号分隔的国家代码，第一期建议传单个，如 CN
   */
  @IsString()
  @IsNotEmpty({ message: '国家代码不能为空' })
  countries!: string;

  @IsDateString({}, { message: '开始日期格式无效' })
  @IsNotEmpty({ message: '开始日期不能为空' })
  start!: string;

  @IsDateString({}, { message: '结束日期格式无效' })
  @IsNotEmpty({ message: '结束日期不能为空' })
  end!: string;

  /** workday=公休/银行假（默认）；all=全部类型 */
  @IsOptional()
  @IsString()
  @IsIn(['workday', 'all'], { message: 'mode 必须为 workday 或 all' })
  mode?: 'workday' | 'all';
}

export class SyncHolidayDto {
  @IsOptional()
  @IsString()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  country?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '年份必须为整数' })
  @Min(1970)
  @Max(2100)
  year?: number;
}
