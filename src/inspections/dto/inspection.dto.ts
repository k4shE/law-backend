import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, IsInt, IsIn, IsArray, IsNumber,
} from 'class-validator';

export type InspectionType = 'planned' | 'unplanned' | 'preventive' | 'performance';

export class CreateInspectionDto {
  @ApiPropertyOptional({ example: 'org-cuid', description: 'For org-scoped roles, server overrides with the caller\'s org.' })
  @IsString()
  @IsOptional()
  orgId?: string;

  @ApiProperty({ enum: ['planned', 'unplanned', 'preventive', 'performance'] })
  @IsIn(['planned', 'unplanned', 'preventive', 'performance'])
  type: InspectionType;

  @ApiProperty({ example: 'Санхүүгийн үйл ажиллагааны дотоод хяналт' })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({ example: '2026-02-03' })
  @IsString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({ example: '2026-02-21' })
  @IsString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({ example: 'Б. Цэрэндорж' })
  @IsString()
  @IsNotEmpty()
  teamLeader: string;

  @ApiPropertyOptional({ example: ['Г. Наранцэцэг', 'О. Батбаяр'], type: [String] })
  @IsArray()
  @IsOptional()
  members?: string[];

  @ApiPropertyOptional({ example: 'Т. Мөнхзул' })
  @IsString()
  @IsOptional()
  secretary?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @IsOptional()
  violationCount?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsNumber()
  @IsOptional()
  violationAmount?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  resolution?: string;

  @ApiPropertyOptional({ example: 2026, description: 'Derived from startDate if omitted.' })
  @IsInt()
  @IsOptional()
  year?: number;
}

export class UpdateInspectionDto extends PartialType(CreateInspectionDto) {}
