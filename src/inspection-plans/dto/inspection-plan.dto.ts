import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, IsInt, IsIn, Min, Max,
} from 'class-validator';

export type PlanCategory = 'planned' | 'unplanned' | 'preventive' | 'performance';

export class CreateInspectionPlanDto {
  @ApiPropertyOptional({ example: '1.1', description: 'Auto-generated if omitted.' })
  @IsString()
  @IsOptional()
  number?: string;

  @ApiProperty({ enum: ['planned', 'unplanned', 'preventive', 'performance'] })
  @IsIn(['planned', 'unplanned', 'preventive', 'performance'])
  category: PlanCategory;

  @ApiProperty({ example: 'Санхүүгийн хяналт' })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({ example: 'ЦЕГ-ын санхүүгийн үйл ажиллагаа' })
  @IsString()
  @IsNotEmpty()
  scope: string;

  @ApiProperty({ example: '2026-02-01' })
  @IsString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({ example: '2026-02-28' })
  @IsString()
  @IsNotEmpty()
  endDate: string;

  @ApiProperty({ example: 'Хяналт шалгалтын хэлтэс' })
  @IsString()
  @IsNotEmpty()
  responsibleUnit: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({ example: 2026, description: 'Derived from startDate if omitted.' })
  @IsInt()
  @IsOptional()
  year?: number;

  @ApiPropertyOptional({ example: 'org-cuid', description: 'For org-scoped roles, server overrides with the caller\'s org.' })
  @IsString()
  @IsOptional()
  orgId?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  @IsOptional()
  completionPct?: number;
}

export class UpdateInspectionPlanDto extends PartialType(CreateInspectionPlanDto) {}
