import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString } from 'class-validator';

export class SetCellDto {
  @ApiProperty({ example: 'org_admin' })
  @IsString()
  roleCode!: string;

  @ApiProperty({ example: 'system-settings' })
  @IsString()
  moduleCode!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  granted!: boolean;
}
