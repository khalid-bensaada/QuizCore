import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional } from 'class-validator';

export class ListQuizzesQueryDto {
  @ApiPropertyOptional({ example: '665f1c2e8a1b2c3d4e5f6a7b' })
  @IsOptional()
  @IsMongoId()
  classId?: string;
}
