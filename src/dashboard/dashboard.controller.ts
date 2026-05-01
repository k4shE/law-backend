import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { RequireAccess } from '../common/decorators/access.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('dashboard')
@ApiBearerAuth('access-token')
@Controller('dashboard')
export class DashboardController {
  constructor(private svc: DashboardService) {}

  @Get('stats')
  @RequireAccess('dashboard', 'read')
  @ApiOperation({ summary: 'Dashboard статистик' })
  @ApiQuery({ name: 'year', required: true, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  getStats(@CurrentUser() user: any, @Query('year') year: string, @Query('orgId') orgId?: string) {
    return this.svc.getStats(user, Number(year), orgId || undefined);
  }
}
