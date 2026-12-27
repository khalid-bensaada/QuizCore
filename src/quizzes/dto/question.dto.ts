import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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
  @ApiProperty({ enum: QuestionType, example: QuestionType.MCQ })
  @IsEnum(QuestionType)
  type: QuestionType;

  @ApiProperty({ example: '2 + 2 = ?' })
  @IsString()
  @IsNotEmpty()
  statement: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @IsPositive()
  points: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  singleChoice?: boolean;

  @ApiPropertyOptional({ example: 'Must mention scope' })
  @IsOptional()
  @IsString()
  correctionGuidelines?: string;

  @ApiPropertyOptional({ type: [ChoiceDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChoiceDto)
  choices?: ChoiceDto[];
}
