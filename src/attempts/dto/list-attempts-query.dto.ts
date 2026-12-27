import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { AttemptStatus } from '../../common/enums/attempt-status.enum.js';

export class ListAttemptsQueryDto {
  @IsOptional()
  @IsMongoId()
  quizId?: string;

  @IsOptional()
  @IsEnum(AttemptStatus)
  status?: AttemptStatus;
}
