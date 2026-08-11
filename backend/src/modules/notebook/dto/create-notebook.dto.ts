import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class CreateNotebookDto {
  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  @MaxLength(200, { message: '标题最多200个字符' })
  title!: string;

  @IsOptional()
  @IsObject({ message: '正文必须为 JSON 对象' })
  content?: Record<string, unknown>;

  @IsOptional()
  @IsArray({ message: '标签必须为数组' })
  @ArrayUnique({ message: '标签不能重复' })
  @IsString({ each: true, message: '标签 ID 必须为字符串' })
  tagIds?: string[];

  @IsOptional()
  @IsBoolean({ message: '置顶标记必须为布尔值' })
  isPinned?: boolean;

  @IsOptional()
  @ValidateIf((_, value: unknown) => value !== null)
  @IsString({ message: '分类 ID 必须为字符串' })
  folderId?: string | null;
}
