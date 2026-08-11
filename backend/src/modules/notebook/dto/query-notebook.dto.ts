import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class QueryNotebookDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page 必须为整数' })
  @Min(1, { message: 'page 最小为 1' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'pageSize 必须为整数' })
  @Min(1, { message: 'pageSize 最小为 1' })
  @Max(100, { message: 'pageSize 最大为 100' })
  pageSize?: number;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsString()
  tagId?: string;

  /**
   * 分类筛选：
   * - 省略：全部
   * - uncategorized：未分类
   * - 具体 id：该分类
   */
  @IsOptional()
  @IsString()
  folderId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['updatedAt', 'createdAt', 'title'], {
    message: 'sortBy 必须为 updatedAt / createdAt / title',
  })
  sortBy?: 'updatedAt' | 'createdAt' | 'title';

  @IsOptional()
  @IsString()
  @IsIn(['asc', 'desc'], { message: 'sortOrder 必须为 asc 或 desc' })
  sortOrder?: 'asc' | 'desc';
}
