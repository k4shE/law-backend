import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ViolationsService } from './violations.service';
import { CreateViolationDto, UpdateViolationDto } from './dto/violation.dto';
import { RequireAccess } from '../common/decorators/access.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('violations')
@ApiBearerAuth('access-token')
@Controller('violations')
export class ViolationsController {
  constructor(private svc: ViolationsService) {}

  @Get()
  @RequireAccess('violation', 'read')
  @ApiOperation({ summary: 'Зөрчлийн жагсаалт' })
  @ApiQuery({ name: 'year', required: false, type: Number })
  @ApiQuery({ name: 'orgId', required: false })
  @ApiQuery({ name: 'inspectionId', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  findAll(
    @CurrentUser() user: any,
    @Query('year') year?: string,
    @Query('orgId') orgId?: string,
    @Query('inspectionId') inspectionId?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.svc.findAll(user, {
      year: year ? Number(year) : undefined,
      orgId,
      inspectionId,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Get(':id')
  @RequireAccess('violation', 'read')
  @ApiOperation({ summary: 'Зөрчлийн дэлгэрэнгүй' })
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.findOne(user, id);
  }

  @Post()
  @RequireAccess('violation', 'create')
  @ApiOperation({ summary: 'Зөрчил нэмэх' })
  create(@CurrentUser() user: any, @Body() dto: CreateViolationDto) {
    return this.svc.create(user, dto);
  }

  @Patch(':id')
  @RequireAccess('violation', 'update')
  @ApiOperation({ summary: 'Зөрчил засах' })
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateViolationDto) {
    return this.svc.update(user, id, dto);
  }

  @Delete(':id')
  @RequireAccess('violation', 'delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Зөрчил устгах' })
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.remove(user, id);
  }
}
