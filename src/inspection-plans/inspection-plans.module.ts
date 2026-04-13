import { Module } from '@nestjs/common';
import { InspectionPlansService } from './inspection-plans.service';
import { InspectionPlansController } from './inspection-plans.controller';

@Module({
  controllers: [InspectionPlansController],
  providers: [InspectionPlansService],
})
export class InspectionPlansModule {}
