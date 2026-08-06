import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ChecklistFieldDto {
  @IsString()
  @IsNotEmpty({ message: '字段名不能为空' })
  @MaxLength(100, { message: '字段名最多100个字符' })
  fieldName!: string;

  @IsArray({ message: '检查要点必须为数组' })
  @ArrayMinSize(1, { message: '每个字段至少填写1条检查要点' })
  @IsString({ each: true, message: '检查要点必须为字符串' })
  @IsNotEmpty({ each: true, message: '检查要点不能为空' })
  checkPoints!: string[];
}

export class CreateChecklistDto {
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
  @Type(() => ChecklistFieldDto)
  fields!: ChecklistFieldDto[];
}
