import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class DeleteModuleDto {
  @IsString()
  @IsNotEmpty({ message: '模块名不能为空' })
  moduleName!: string;

  @IsOptional()
  @IsString()
  tagId?: string;
}
