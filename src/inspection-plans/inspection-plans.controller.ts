import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { InspectionPlansService } from './inspection-plans.service';
import { CreateInspectionPlanDto, UpdateInspectionPlanDto } from './dto/inspection-plan.dto';
import { RequireAccess } from '../common/decorators/access.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('inspection-plans')
@ApiBearerAuth('access-token')
@Controller('inspection-plans')
export class InspectionPlansController {
  constructor(private svc: InspectionPlansService) {}

  @Get()
  @RequireAccess('inspection-plan', 'read')
  @ApiOperation({ summary: 'Хяналт шалгалтын төлөвлөгөөний жагсаалт' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  findAll(
    @CurrentUser() user: any,
    @Query('year') year?: string,
    @Query('orgId') orgId?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.findAll(user, {
      year: year ? Number(year) : undefined,
      orgId,
      category,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  @RequireAccess('inspection-plan', 'read')
  @ApiOperation({ summary: 'Төлөвлөгөөний дэлгэрэнгүй' })
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.findOne(user, id);
  }

  @Post()
  @RequireAccess('inspection-plan', 'create')
  @ApiOperation({ summary: 'Төлөвлөгөө нэмэх' })
  create(@CurrentUser() user: any, @Body() dto: CreateInspectionPlanDto) {
    return this.svc.create(user, dto);
  }

  @Patch(':id')
  @RequireAccess('inspection-plan', 'update')
  @ApiOperation({ summary: 'Төлөвлөгөө засах' })
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateInspectionPlanDto) {
    return this.svc.update(user, id, dto);
  }

  @Delete(':id')
  @RequireAccess('inspection-plan', 'delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Төлөвлөгөө устгах' })
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.remove(user, id);
  }
}
