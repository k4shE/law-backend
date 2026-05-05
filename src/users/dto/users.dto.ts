import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsEmail } from 'class-validator';
import { NormalizeUsername } from '../../common/decorators/normalize-username.decorator';

export class CreateUserDto {
    @ApiProperty({ example: 'munkhbat' })
    @IsString()
    @IsNotEmpty()
    @NormalizeUsername()
    username: string;

    @ApiPropertyOptional({ example: 'Х.', description: 'Овог / Patronymic initial' })
    @IsString()
    @IsOptional()
    lastName?: string;

    @ApiPropertyOptional({ example: 'Мөнхбат', description: 'Нэр / Given name' })
    @IsString()
    @IsOptional()
    firstName?: string;

    @ApiPropertyOptional({ example: 'Х. Мөнхбат', description: 'Optional override; auto-built from first/last when omitted' })
    @IsString()
    @IsOptional()
    fullName?: string;

    @ApiPropertyOptional({ example: 'munkhbat@example.mn' })
    @IsEmail({}, { message: 'И-мэйл хаяг буруу байна' })
    @IsOptional()
    email?: string;

    @ApiProperty({ example: '12345678' })
    @IsString()
    @IsNotEmpty()
    password: string;

    @ApiPropertyOptional({ example: 'admin' })
    @IsString()
    @IsOptional()
    role?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    organizationId?: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}
