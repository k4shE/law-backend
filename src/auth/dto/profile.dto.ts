import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Х.', description: 'Овог / Patronymic initial' })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional({ example: 'Мөнхбат', description: 'Нэр / Given name' })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional({ example: 'munkhbat@example.mn' })
  @IsEmail({}, { message: 'И-мэйл хаяг буруу байна' })
  @IsOptional()
  email?: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword!: string;

  @ApiProperty({ minLength: 6 })
  @IsString()
  @MinLength(6, { message: 'Нууц үг 6-аас доошгүй тэмдэгттэй байх ёстой' })
  newPassword!: string;
}
