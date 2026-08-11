import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ChecklistCheckPointDto,
  MaxImportantCheckPointsConstraint,
} from './create-checklist.dto';

export class UpdateChecklistFieldDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  @IsNotEmpty({ message: '字段名不能为空' })
  @MaxLength(100, { message: '字段名最多100个字符' })
  fieldName!: string;

  @IsArray({ message: '检查要点必须为数组' })
  @ArrayMinSize(1, { message: '每个字段至少填写1条检查要点' })
  @ValidateNested({ each: true })
  @Type(() => ChecklistCheckPointDto)
  @Validate(MaxImportantCheckPointsConstraint)
  checkPoints!: ChecklistCheckPointDto[];
}

export class UpdateChecklistModuleDto {
  @IsString()
  @IsNotEmpty({ message: '原标签不能为空' })
  originalTagId!: string;

  @IsString()
  @IsNotEmpty({ message: '原模块名不能为空' })
  @MaxLength(100, { message: '模块名最多100个字符' })
  originalModuleName!: string;

  @IsString()
  @IsNotEmpty({ message: '标签不能为空' })
  tagId!: string;

  @IsString()
  @IsNotEmpty({ message: '模块名不能为空' })
  @MaxLength(100, { message: '模块名最多100个字符' })
  moduleName!: string;

  @IsArray({ message: '字段列表必须为数组' })
  @ArrayMinSize(1, { message: '至少添加1个字段' })
  @ValidateNested({ each: true })
  @Type(() => UpdateChecklistFieldDto)
  fields!: UpdateChecklistFieldDto[];
}
