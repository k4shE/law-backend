import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth('access-token')
@Controller('dashboard')
export class DashboardController {
  constructor(private svc: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Dashboard статистик' })
  @ApiQuery({ name: 'year', required: true, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  getStats(@Query('year') year: string, @Query('orgId') orgId?: string) {
    return this.svc.getStats(Number(year), orgId || undefined);
  }
}
