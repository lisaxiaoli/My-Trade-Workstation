import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
  type ValidationArguments,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export const MAX_IMPORTANT_CHECK_POINTS = 2;

export class ChecklistCheckPointDto {
  @IsString()
  @IsNotEmpty({ message: '检查要点不能为空' })
  @MaxLength(500, { message: '检查要点最多500个字符' })
  text!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true)
  @IsBoolean({ message: 'important 必须为布尔值' })
  important?: boolean;
}

@ValidatorConstraint({ name: 'maxImportantCheckPoints', async: false })
export class MaxImportantCheckPointsConstraint implements ValidatorConstraintInterface {
  validate(checkPoints: ChecklistCheckPointDto[]): boolean {
    if (!Array.isArray(checkPoints)) {
      return false;
    }
    const importantCount = checkPoints.filter((point) => point?.important === true).length;
    return importantCount <= MAX_IMPORTANT_CHECK_POINTS;
  }

  defaultMessage(_args: ValidationArguments): string {
    return `每个字段最多标记${MAX_IMPORTANT_CHECK_POINTS}条重要要点`;
  }
}

export class ChecklistFieldDto {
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
