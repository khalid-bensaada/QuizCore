import { IsMongoId, IsOptional } from 'class-validator';

export class ListQuizzesQueryDto {
  @IsOptional()
  @IsMongoId()
  classId?: string;
}
