import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class AnswerDto {
  @ApiProperty({ example: '665f1c2e8a1b2c3d4e5f6a7b' })
  @IsMongoId()
  questionId: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['665f1c2e8a1b2c3d4e5f6a7c'],
  })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  selectedChoiceIds?: string[];

  @ApiPropertyOptional({ example: 'A closure keeps access to its scope' })
  @IsOptional()
  @IsString()
  textAnswer?: string;
}

export class SubmitAttemptDto {
  @ApiProperty({ example: '665f1c2e8a1b2c3d4e5f6a7b' })
  @IsMongoId()
  quizId: string;

  @ApiProperty({ type: [AnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];
}
