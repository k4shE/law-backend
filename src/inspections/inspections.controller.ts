import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { InspectionsService } from './inspections.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/inspection.dto';
import { RequireAccess } from '../common/decorators/access.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('inspections')
@ApiBearerAuth('access-token')
@Controller('inspections')
export class InspectionsController {
  constructor(private svc: InspectionsService) {}

  @Get()
  @RequireAccess('inspection', 'read')
  @ApiOperation({ summary: 'Хяналт шалгалтын жагсаалт' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  findAll(
    @CurrentUser() user: any,
    @Query('year') year?: string,
    @Query('orgId') orgId?: string,
    @Query('type') type?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.findAll(user, {
      year: year ? Number(year) : undefined,
      orgId,
      type,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  @RequireAccess('inspection', 'read')
  @ApiOperation({ summary: 'Хяналт шалгалтын дэлгэрэнгүй' })
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.findOne(user, id);
  }

  @Post()
  @RequireAccess('inspection', 'create')
  @ApiOperation({ summary: 'Хяналт шалгалт нэмэх' })
  create(@CurrentUser() user: any, @Body() dto: CreateInspectionDto) {
    return this.svc.create(user, dto);
  }

  @Patch(':id')
  @RequireAccess('inspection', 'update')
  @ApiOperation({ summary: 'Хяналт шалгалт засах' })
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateInspectionDto) {
    return this.svc.update(user, id, dto);
  }

  @Delete(':id')
  @RequireAccess('inspection', 'delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Хяналт шалгалт устгах' })
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.remove(user, id);
  }
}
