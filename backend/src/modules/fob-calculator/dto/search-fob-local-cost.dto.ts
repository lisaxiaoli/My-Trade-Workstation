import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export const FOB_CONTAINER_TYPES = ['20GP', '40GP', '40HQ'] as const;

export type FobContainerType = (typeof FOB_CONTAINER_TYPES)[number];

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

export class SearchFobLocalCostDto {
  @Transform(({ value }) => trimString(value))
  @IsString({ message: '工厂国家必须为文本' })
  @IsNotEmpty({ message: '请填写工厂国家' })
  @MaxLength(40, { message: '工厂国家过长' })
  country!: string;

  @Transform(({ value }) => trimString(value))
  @IsString({ message: '工厂省份必须为文本' })
  @MaxLength(40, { message: '工厂省份过长' })
  province!: string;

  @Transform(({ value }) => trimString(value))
  @IsString({ message: '工厂城市必须为文本' })
  @IsNotEmpty({ message: '请填写工厂城市' })
  @MaxLength(40, { message: '工厂城市过长' })
  city!: string;

  @Transform(({ value }) => trimString(value))
  @IsString({ message: '工厂地址必须为文本' })
  @MaxLength(200, { message: '工厂地址过长' })
  address!: string;

  @Transform(({ value }) => trimString(value))
  @IsString({ message: '起运港必须为文本' })
  @IsNotEmpty({ message: '请填写起运港' })
  @MaxLength(60, { message: '起运港过长' })
  port!: string;

  @IsIn([...FOB_CONTAINER_TYPES], { message: '柜型必须为 20GP / 40GP / 40HQ' })
  containerType!: FobContainerType;
}
