import { Body, Controller, ForbiddenException, Get, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PermissionsService } from './permissions.service';
import { SetCellDto } from './dto/permissions.dto';
import { getRule } from './role-rules';
import { AuditAction, AuditService } from '../audit/audit.service';

@ApiTags('permissions')
@ApiBearerAuth('access-token')
@Controller('permissions')
export class PermissionsController {
  constructor(
    private svc: PermissionsService,
    private audit: AuditService,
  ) {}

  private assertSysadmin(req: any) {
    const rule = getRule(req.user?.role);
    if (!rule?.canManagePermissions) {
      throw new ForbiddenException('Энэ үйлдэлд системийн админы эрх шаардлагатай');
    }
  }

  @Get('roles')
  @ApiOperation({ summary: 'Эрхийн жагсаалт' })
  listRoles() {
    return this.svc.listRoles();
  }

  @Get('modules')
  @ApiOperation({ summary: 'Модулын жагсаалт' })
  listModules() {
    return this.svc.listModules();
  }

  @Get('matrix')
  @ApiOperation({ summary: 'Эрх–модулийн матриц' })
  async matrix(@Req() req: any) {
    this.assertSysadmin(req);
    return this.svc.listMatrix();
  }

  @Patch('matrix')
  @ApiOperation({ summary: 'Эрх–модулийн матриц шинэчлэх (нэг нүд)' })
  async setCell(@Req() req: any, @Body() dto: SetCellDto) {
    this.assertSysadmin(req);
    const result = await this.svc.setCell(dto.roleCode, dto.moduleCode, dto.granted);
    await this.audit.log(
      req.user,
      AuditAction.PERMISSION_CHANGE,
      'role-module',
      `${dto.roleCode}:${dto.moduleCode}`,
      { roleCode: dto.roleCode, moduleCode: dto.moduleCode, granted: dto.granted },
    );
    return result;
  }

  @Get('me')
  @ApiOperation({ summary: 'Нэвтэрсэн хэрэглэгчийн эрх' })
  me(@Req() req: any) {
    const role = req.user?.role;
    return {
      role,
      modules: this.svc.modulesForRole(role),
      permissions: this.svc.permissionsForRole(role),
      rule: getRule(role) ?? null,
    };
  }
}
