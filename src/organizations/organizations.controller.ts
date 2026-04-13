import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto, UpdateOrganizationDto } from './dto/organization.dto';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('organizations')
@ApiBearerAuth('access-token')
@Controller('organizations')
export class OrganizationsController {
  constructor(private svc: OrganizationsService) {}

  @Get()
  @ApiOperation({ summary: 'Байгууллагын жагсаалт' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'active', required: false, type: Boolean })
  findAll(@Query('search') search?: string, @Query('active') active?: string) {
    const activeBool = active === undefined ? undefined : active === 'true';
    return this.svc.findAll(search, activeBool);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Байгууллагын дэлгэрэнгүй' })
  findOne(@Param('id') id: string) {
    return this.svc.findOne(id);
  }

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Байгууллага нэмэх' })
  create(@Body() dto: CreateOrganizationDto) {
    return this.svc.create(dto);
  }

  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Байгууллага засах' })
  update(@Param('id') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.svc.update(id, dto);
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Байгууллага устгах' })
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
