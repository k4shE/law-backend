import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { InspectionsService } from './inspections.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/inspection.dto';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('inspections')
@ApiBearerAuth('access-token')
@Controller('inspections')
export class InspectionsController {
  constructor(private svc: InspectionsService) {}

  @Get()
  @ApiOperation({ summary: 'Хяналт шалгалтын жагсаалт' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  @ApiQuery({ name: 'type', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  findAll(
    @Query('year') year?: string,
    @Query('orgId') orgId?: string,
    @Query('type') type?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.findAll({
      year: year ? Number(year) : undefined,
      orgId,
      type,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Хяналт шалгалтын дэлгэрэнгүй' })
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Post()
  @Roles('admin', 'inspector')
  @ApiOperation({ summary: 'Хяналт шалгалт нэмэх' })
  create(@Body() dto: CreateInspectionDto) {
    return this.svc.create(dto);
  }

  @Patch(':id')
  @Roles('admin', 'inspector')
  @ApiOperation({ summary: 'Хяналт шалгалт засах' })
  update(@Param('id') id: string, @Body() dto: UpdateInspectionDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Хяналт шалгалт устгах' })
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
