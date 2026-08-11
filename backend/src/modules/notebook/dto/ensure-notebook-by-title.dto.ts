import { IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';

export class EnsureNotebookByTitleDto {
  @IsString({ message: '标题必须是字符串' })
  @MaxLength(200, { message: '标题最长 200 字' })
  title!: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsString({ message: '分类 ID 必须是字符串' })
  folderId?: string | null;
}
