import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';
import { QuestionType } from '../../common/enums/question-type.enum.js';
import { ChoiceDto } from './choice.dto.js';

export class QuestionDto {
  @IsEnum(QuestionType)
  type: QuestionType;

  @IsString()
  @IsNotEmpty()
  statement: string;

  @IsNumber()
  @IsPositive()
  points: number;

  @IsOptional()
  @IsBoolean()
  singleChoice?: boolean;

  @IsOptional()
  @IsString()
  correctionGuidelines?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChoiceDto)
  choices?: ChoiceDto[];
}
