import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ViolationsService } from './violations.service';
import { CreateViolationDto, UpdateViolationDto } from './dto/violation.dto';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('violations')
@ApiBearerAuth('access-token')
@Controller('violations')
export class ViolationsController {
  constructor(private svc: ViolationsService) {}

  @Get()
  @ApiOperation({ summary: 'Зөрчлийн жагсаалт' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  @ApiQuery({ name: 'inspectionId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  findAll(
    @Query('year') year?: string,
    @Query('orgId') orgId?: string,
    @Query('inspectionId') inspectionId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.findAll({
      year: year ? Number(year) : undefined,
      orgId,
      inspectionId,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Зөрчлийн дэлгэрэнгүй' })
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Post()
  @Roles('admin', 'inspector')
  @ApiOperation({ summary: 'Зөрчил нэмэх' })
  create(@Body() dto: CreateViolationDto) {
    return this.svc.create(dto);
  }

  @Patch(':id')
  @Roles('admin', 'inspector')
  @ApiOperation({ summary: 'Зөрчил засах' })
  update(@Param('id') id: string, @Body() dto: UpdateViolationDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Зөрчил устгах' })
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
