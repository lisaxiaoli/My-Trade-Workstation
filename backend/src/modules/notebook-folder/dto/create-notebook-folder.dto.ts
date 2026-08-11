import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { MORANDI_FOLDER_COLOR_VALUES } from '../../../common/constants/morandi-tag-colors';

export class CreateNotebookFolderDto {
  @IsString()
  @IsNotEmpty({ message: '分类名称不能为空' })
  @MaxLength(100, { message: '分类名称最多100个字符' })
  name!: string;

  @IsOptional()
  @IsString({ message: '颜色必须是字符串' })
  @IsIn(MORANDI_FOLDER_COLOR_VALUES, { message: '请选择有效的莫兰迪色' })
  color?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: '排序必须为整数' })
  @Min(0, { message: '排序不能为负数' })
  sort?: number;
}
