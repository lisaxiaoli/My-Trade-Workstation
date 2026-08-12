import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PromptTemplateVariableDto } from './prompt-template-variable.dto';

export class UpdatePromptTemplateDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  @MaxLength(200, { message: '标题最多 200 个字符' })
  title?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '原始提示词不能为空' })
  sourceText?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '模板正文不能为空' })
  templateBody?: string;

  @IsOptional()
  @IsArray({ message: '变量列表格式无效' })
  @ArrayMaxSize(50, { message: '变量最多 50 个' })
  @ValidateNested({ each: true })
  @Type(() => PromptTemplateVariableDto)
  variables?: PromptTemplateVariableDto[];

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: '分类标签不能为空' })
  tagId?: string;
}
