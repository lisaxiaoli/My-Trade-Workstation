import { IsOptional, IsString } from 'class-validator';

export class QueryTagDto {
  @IsOptional()
  @IsString()
  type?: string;
}
