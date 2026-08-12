import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class PromptTemplateVariableDto {
  @IsString()
  @IsNotEmpty({ message: '变量 key 不能为空' })
  @Matches(/^[a-zA-Z_][a-zA-Z0-9_]*$/, {
    message: '变量 key 须以字母或下划线开头，仅含字母数字下划线',
  })
  @MaxLength(50, { message: '变量 key 最多 50 个字符' })
  key!: string;

  @IsString()
  @IsNotEmpty({ message: '变量名称不能为空' })
  @MaxLength(100, { message: '变量名称最多 100 个字符' })
  label!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200, { message: '示例值最多 200 个字符' })
  sample?: string;
}
