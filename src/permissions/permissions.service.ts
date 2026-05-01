import { Injectable, OnModuleInit, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Action, getRule } from './role-rules';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  organizationId: string | null;
}

@Injectable()
export class PermissionsService implements OnModuleInit {
  private cache = new Map<string, Set<string>>();

  constructor(private prisma: PrismaService) {}

  async onModuleInit() {
    await this.refresh();
  }

  async refresh() {
    const rows = await this.prisma.roleModule.findMany();
    const next = new Map<string, Set<string>>();
    for (const r of rows) {
      let set = next.get(r.roleCode);
      if (!set) {
        set = new Set();
        next.set(r.roleCode, set);
      }
      set.add(r.moduleCode);
    }
    this.cache = next;
  }

  hasModule(roleCode: string, moduleCode: string): boolean {
    return this.cache.get(roleCode)?.has(moduleCode) ?? false;
  }

  hasAction(roleCode: string, action: Action): boolean {
    const rule = getRule(roleCode);
    return !!rule && rule.actions.includes(action);
  }

  canAccess(roleCode: string, moduleCode: string, action: Action): boolean {
    return this.hasModule(roleCode, moduleCode) && this.hasAction(roleCode, action);
  }

  modulesForRole(roleCode: string): string[] {
    return Array.from(this.cache.get(roleCode) ?? []);
  }

  /** Permission codes (`module:action`) the user has, for the frontend `can()` helper. */
  permissionsForRole(roleCode: string): string[] {
    const rule = getRule(roleCode);
    if (!rule) return [];
    const modules = this.modulesForRole(roleCode);
    const out: string[] = [];
    for (const m of modules) {
      for (const a of rule.actions) out.push(`${m}:${a}`);
    }
    return out;
  }

  /** Apply org filter to a Prisma `where` if the role is org-scoped. Mutates and returns. */
  applyScope<T extends Record<string, any>>(user: AuthUser, where: T): T {
    const rule = getRule(user.role);
    if (rule?.scope === 'org' && user.organizationId) {
      (where as any).orgId = user.organizationId;
    }
    return where;
  }

  /** For create/update: force the resource's orgId to match the caller if org-scoped. */
  resolveOrgIdForWrite(user: AuthUser, requestedOrgId?: string): string {
    const rule = getRule(user.role);
    if (rule?.scope === 'org') {
      if (!user.organizationId) {
        throw new ForbiddenException(
          'Таны бүртгэл аль ч байгууллагатай холбогдоогүй байна. Системийн админтай холбогдоно уу.',
        );
      }
      return user.organizationId;
    }
    if (!requestedOrgId) {
      throw new ForbiddenException('Аль байгууллагад хадгалахаа сонгоно уу.');
    }
    return requestedOrgId;
  }

  /** Verify the caller may touch a resource that lives in `resourceOrgId`. */
  assertCanTouchOrg(user: AuthUser, resourceOrgId: string) {
    const rule = getRule(user.role);
    if (rule?.scope === 'org' && user.organizationId !== resourceOrgId) {
      throw new ForbiddenException(
        'Энэ бичлэг таны байгууллагад хамаарахгүй тул хандах эрхгүй.',
      );
    }
  }

  assertSysadmin(user: AuthUser) {
    if (!getRule(user.role)?.canManagePermissions) {
      throw new ForbiddenException('Энэ үйлдлийг зөвхөн системийн админ хийнэ.');
    }
  }

  isSysadmin(user: AuthUser) {
    return !!getRule(user.role)?.canManagePermissions;
  }

  isOrgScoped(user: AuthUser) {
    return getRule(user.role)?.scope === 'org';
  }

  // ----- matrix admin (sysadmin only — guarded at controller layer) -----

  async listRoles() {
    return this.prisma.role.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async listModules() {
    return this.prisma.module.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async listMatrix() {
    return this.prisma.roleModule.findMany();
  }

  async setCell(roleCode: string, moduleCode: string, granted: boolean) {
    const role = await this.prisma.role.findUnique({ where: { code: roleCode } });
    if (!role) throw new NotFoundException('Эрх олдсонгүй');
    const mod = await this.prisma.module.findUnique({ where: { code: moduleCode } });
    if (!mod) throw new NotFoundException('Модул олдсонгүй');

    if (granted) {
      await this.prisma.roleModule.upsert({
        where:  { roleCode_moduleCode: { roleCode, moduleCode } },
        update: {},
        create: { roleCode, moduleCode },
      });
    } else {
      await this.prisma.roleModule.deleteMany({ where: { roleCode, moduleCode } });
    }
    await this.refresh();
    return { roleCode, moduleCode, granted };
  }
}
