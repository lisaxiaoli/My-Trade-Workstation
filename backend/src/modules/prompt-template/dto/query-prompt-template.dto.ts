import { IsOptional, IsString } from 'class-validator';

export class QueryPromptTemplateDto {
  @IsOptional()
  @IsString()
  tagId?: string;
}
