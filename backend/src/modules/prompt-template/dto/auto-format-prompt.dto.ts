import { IsNotEmpty, IsString } from 'class-validator';

export class AutoFormatPromptDto {
  @IsString()
  @IsNotEmpty({ message: '原始提示词不能为空' })
  sourceText!: string;
}
