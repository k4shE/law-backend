import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'admin@mojha.gov.mn' })
  @IsEmail({}, { message: 'И-мэйл хаяг буруу байна' })
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token!: string;

  @ApiProperty({ minLength: 6 })
  @IsString()
  @MinLength(6, { message: 'Нууц үг 6-аас доошгүй тэмдэгттэй байх ёстой' })
  password!: string;
}
