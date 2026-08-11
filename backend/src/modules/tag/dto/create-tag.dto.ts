import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MORANDI_TAG_COLOR_VALUES } from '../../../common/constants/morandi-tag-colors';

export class CreateTagDto {
  @IsString()
  @IsNotEmpty({ message: '标签名称不能为空' })
  @MaxLength(100, { message: '标签名称最多100个字符' })
  name!: string;

  @IsString()
  @IsNotEmpty({ message: '标签类型不能为空' })
  @MaxLength(50, { message: '标签类型最多50个字符' })
  type!: string;

  @IsOptional()
  @IsString({ message: '颜色必须是字符串' })
  @IsIn(MORANDI_TAG_COLOR_VALUES, { message: '请选择有效的马卡龙色' })
  color?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '排序必须为整数' })
  @Min(0, { message: '排序不能小于0' })
  sort?: number;
}
