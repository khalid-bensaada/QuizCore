import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsMongoId } from 'class-validator';

export class CreateInvitationDto {
  @ApiProperty({ example: '665f1c2e8a1b2c3d4e5f6a7b' })
  @IsMongoId()
  classId: string;

  @ApiProperty({ example: 'learner@test.com' })
  @IsEmail()
  email: string;
}
