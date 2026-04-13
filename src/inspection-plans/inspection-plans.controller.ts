import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { InspectionPlansService } from './inspection-plans.service';
import { CreateInspectionPlanDto, UpdateInspectionPlanDto } from './dto/inspection-plan.dto';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('inspection-plans')
@ApiBearerAuth('access-token')
@Controller('inspection-plans')
export class InspectionPlansController {
  constructor(private svc: InspectionPlansService) {}

  @Get()
  @ApiOperation({ summary: 'Хяналт шалгалтын төлөвлөгөөний жагсаалт' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  findAll(
    @Query('year') year?: string,
    @Query('orgId') orgId?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.findAll({
      year: year ? Number(year) : undefined,
      orgId,
      category,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Төлөвлөгөөний дэлгэрэнгүй' })
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Post()
  @Roles('admin', 'inspector')
  @ApiOperation({ summary: 'Төлөвлөгөө нэмэх' })
  create(@Body() dto: CreateInspectionPlanDto) {
    return this.svc.create(dto);
  }

  @Patch(':id')
  @Roles('admin', 'inspector')
  @ApiOperation({ summary: 'Төлөвлөгөө засах' })
  update(@Param('id') id: string, @Body() dto: UpdateInspectionPlanDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Төлөвлөгөө устгах' })
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
