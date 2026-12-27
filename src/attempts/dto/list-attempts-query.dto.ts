import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { AttemptStatus } from '../../common/enums/attempt-status.enum.js';

export class ListAttemptsQueryDto {
  @ApiPropertyOptional({ example: '665f1c2e8a1b2c3d4e5f6a7b' })
  @IsOptional()
  @IsMongoId()
  quizId?: string;

  @ApiPropertyOptional({ enum: AttemptStatus })
  @IsOptional()
  @IsEnum(AttemptStatus)
  status?: AttemptStatus;
}
