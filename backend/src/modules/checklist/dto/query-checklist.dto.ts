import { IsOptional, IsString } from 'class-validator';

export class QueryChecklistDto {
  @IsOptional()
  @IsString()
  tagId?: string;
}
