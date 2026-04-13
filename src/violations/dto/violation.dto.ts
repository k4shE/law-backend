import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsString, IsNotEmpty, IsOptional, IsInt, IsNumber,
} from 'class-validator';

export class CreateViolationDto {
  @ApiProperty({ example: 'org-cuid' })
  @IsString()
  @IsNotEmpty()
  orgId: string;

  @ApiPropertyOptional({ example: 'inspection-cuid' })
  @IsString()
  @IsOptional()
  inspectionId?: string;

  @ApiProperty({ example: 'Дарга' })
  @IsString()
  @IsNotEmpty()
  offenderPosition: string;

  @ApiProperty({ example: 'Д. Болдбаатар' })
  @IsString()
  @IsNotEmpty()
  offenderName: string;

  @ApiProperty({ example: 'Тендер шалгаруулалтыг журмын дагуу явуулаагүй' })
  @IsString()
  @IsNotEmpty()
  summary: string;

  @ApiPropertyOptional({ example: 12500000 })
  @IsNumber()
  @IsOptional()
  amount?: number;

  @ApiProperty({ example: 'Төрийн болон орон нутгийн өмчийн хөрөнгөөр бараа, ажил, үйлчилгээ худалдан авах тухай хууль' })
  @IsString()
  @IsNotEmpty()
  violatedLaw: string;

  @ApiProperty({ example: 'Зүйл 45, хэсэг 3' })
  @IsString()
  @IsNotEmpty()
  article: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  orgComment?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  proposedAction?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  teamComment?: string;

  @ApiProperty({ example: 2026 })
  @IsInt()
  year: number;
}

export class UpdateViolationDto extends PartialType(CreateViolationDto) {}
