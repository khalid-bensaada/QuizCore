import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class GradeAnswerDto {
  @ApiProperty({ example: 3, minimum: 0 })
  @IsNumber()
  @Min(0)
  points: number;

  @ApiPropertyOptional({ example: 'Good, but you forgot scope' })
  @IsOptional()
  @IsString()
  comment?: string;
}
