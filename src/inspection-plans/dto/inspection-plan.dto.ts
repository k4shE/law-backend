import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, IsInt, IsIn, Min, Max,
} from 'class-validator';

export type PlanCategory = 'planned' | 'unplanned' | 'preventive' | 'performance';

export class CreateInspectionPlanDto {
  @ApiProperty({ example: '1.1' })
  @IsString()
  @IsNotEmpty()
  number: string;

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

  @ApiProperty({ example: 2026 })
  @IsInt()
  year: number;

  @ApiProperty({ example: 'org-cuid' })
  @IsString()
  @IsNotEmpty()
  orgId: string;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @Min(0)
  @Max(100)
  @IsOptional()
  completionPct?: number;
}

export class UpdateInspectionPlanDto extends PartialType(CreateInspectionPlanDto) {}
