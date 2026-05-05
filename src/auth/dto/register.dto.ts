import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { NormalizeUsername } from '../../common/decorators/normalize-username.decorator';

export class RegisterDto {
  @ApiProperty({ example: 'munkhbat' })
  @IsString()
  @IsNotEmpty()
  @NormalizeUsername()
  username: string;

  @ApiProperty({ example: 'Мөнхбат' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Болд' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'Secret123!' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;
}
