import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Query, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto, UpdateOrganizationDto } from './dto/organization.dto';
import { RequireAccess } from '../common/decorators/access.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('organizations')
@ApiBearerAuth('access-token')
@Controller('organizations')
export class OrganizationsController {
  constructor(private svc: OrganizationsService) {}

  @Get()
  @RequireAccess('organization', 'read')
  @ApiOperation({ summary: 'Байгууллагын жагсаалт' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'active', required: false, type: Boolean })
  findAll(
    @CurrentUser() user: any,
    @Query('search') search?: string,
    @Query('active') active?: string,
  ) {
    const activeBool = active === undefined ? undefined : active === 'true';
    return this.svc.findAll(user, search, activeBool);
  }

  @Get(':id')
  @RequireAccess('organization', 'read')
  @ApiOperation({ summary: 'Байгууллагын дэлгэрэнгүй' })
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.findOne(user, id);
  }

  @Post()
  @RequireAccess('organization', 'create')
  @ApiOperation({ summary: 'Байгууллага нэмэх (зөвхөн системийн админ)' })
  create(@CurrentUser() user: any, @Body() dto: CreateOrganizationDto) {
    return this.svc.create(user, dto);
  }

  @Patch(':id')
  @RequireAccess('organization', 'update')
  @ApiOperation({ summary: 'Байгууллага засах (зөвхөн системийн админ)' })
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateOrganizationDto) {
    return this.svc.update(user, id, dto);
  }

  @Delete(':id')
  @RequireAccess('organization', 'delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Байгууллага устгах (зөвхөн системийн админ)' })
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.svc.remove(user, id);
  }
}
