import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class GradeAnswerDto {
  @IsNumber()
  @Min(0)
  points: number;

  @IsOptional()
  @IsString()
  comment?: string;
}
