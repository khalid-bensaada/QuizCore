import { IsString ,IsNotEmpty , IsEmail, MinLength, IsEnum } from 'class-validator'
import { Role } from '../../common/enums/role.enum.js';

export class RegisterDto {

    @IsString()
    @IsNotEmpty()
    name : string;

    @IsEmail()
    email : string;

    @IsString()
    @MinLength(8)
    password : string;

    @IsEnum(Role)
    @IsString()
    role : string;
}