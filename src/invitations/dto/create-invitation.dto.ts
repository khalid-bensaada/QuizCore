import { IsEmail, IsMongoId } from 'class-validator';

export class CreateInvitationDto {
  @IsMongoId()
  classId: string;

  @IsEmail()
  email: string;
}