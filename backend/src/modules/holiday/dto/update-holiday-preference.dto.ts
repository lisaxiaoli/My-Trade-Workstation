import { ArrayMaxSize, IsArray, IsOptional, IsString, Matches, ValidateIf } from 'class-validator';
import { Transform } from 'class-transformer';

function toUpperCodes(value: unknown): unknown {
  if (!Array.isArray(value)) {
    return value;
  }
  return value.map((item) =>
    typeof item === 'string' ? item.trim().toUpperCase() : item,
  );
}

export class UpdateHolidayPreferenceDto {
  @Transform(({ value }: { value: unknown }) => toUpperCodes(value))
  @IsArray({ message: '国家列表必须为数组' })
  @ArrayMaxSize(3, { message: '最多选择 3 个国家' })
  @IsString({ each: true })
  @Matches(/^[A-Z]{2}$/, {
    each: true,
    message: '国家代码须为 2 位字母',
  })
  countries!: string[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    return typeof value === 'string' ? value.trim().toUpperCase() : value;
  })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsString()
  @Matches(/^[A-Z]{2}$/, { message: '当前查看国家代码无效' })
  activeCountry?: string | null;
}
