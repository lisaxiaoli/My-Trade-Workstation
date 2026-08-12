import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class StructureNotebookTextDto {
  @IsString()
  @IsNotEmpty({ message: '文本不能为空' })
  @MaxLength(50000, { message: '文本过长，请分段处理（最多约 5 万字）' })
  text!: string;
}
