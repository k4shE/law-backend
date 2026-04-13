import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, IsBoolean, IsOptional } from 'class-validator';

export class CreateOrganizationDto {
  @ApiProperty({ example: 'Цагдаагийн ерөнхий газар' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'ЦЕГ' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'Агентлаг' })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiPropertyOptional({ example: 'info@police.gov.mn' })
  @IsEmail()
  @IsOptional()
  contactEmail?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  active?: boolean;
}

export class UpdateOrganizationDto extends PartialType(CreateOrganizationDto) {}
