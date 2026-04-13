import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, IsInt, IsIn, IsArray, IsNumber,
} from 'class-validator';

export type InspectionType = 'planned' | 'unplanned' | 'preventive' | 'performance';

export class CreateInspectionDto {
  @ApiProperty({ example: 'org-cuid' })
  @IsString()
  @IsNotEmpty()
  orgId: string;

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

  @ApiProperty({ example: ['Г. Наранцэцэг', 'О. Батбаяр'], type: [String] })
  @IsArray()
  members: string[];

  @ApiProperty({ example: 'Т. Мөнхзул' })
  @IsString()
  @IsNotEmpty()
  secretary: string;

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

  @ApiProperty({ example: 2026 })
  @IsInt()
  year: number;
}

export class UpdateInspectionDto extends PartialType(CreateInspectionDto) {}
