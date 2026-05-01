import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { AuditAction, AuditService } from '../audit/audit.service';
import { CreateOrganizationDto, UpdateOrganizationDto } from './dto/organization.dto';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  organizationId: string | null;
}

@Injectable()
export class OrganizationsService {
  constructor(
    private prisma: PrismaService,
    private perms: PermissionsService,
    private audit: AuditService,
  ) {}

  async findAll(user: AuthUser, search?: string, active?: boolean) {
    const where: any = {};
    if (active !== undefined) where.active = active;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { code: { contains: search } },
      ];
    }
    if (this.perms.isOrgScoped(user) && user.organizationId) {
      where.id = user.organizationId;
    }
    return this.prisma.organization.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(user: AuthUser, id: string) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Байгууллага олдсонгүй');
    if (this.perms.isOrgScoped(user) && user.organizationId !== id) {
      throw new NotFoundException('Байгууллага олдсонгүй');
    }
    return org;
  }

  async create(user: AuthUser, dto: CreateOrganizationDto) {
    this.perms.assertSysadmin(user);
    const exists = await this.prisma.organization.findUnique({ where: { code: dto.code } });
    if (exists) throw new ConflictException('Тухайн кодтой байгууллага бүртгэгдсэн байна');
    const org = await this.prisma.organization.create({ data: dto });
    await this.audit.log(user, AuditAction.CREATE, 'organization', org.id, { name: org.name, code: org.code });
    return org;
  }

  async update(user: AuthUser, id: string, dto: UpdateOrganizationDto) {
    this.perms.assertSysadmin(user);
    await this.findOne(user, id);
    if (dto.code) {
      const conflict = await this.prisma.organization.findFirst({
        where: { code: dto.code, NOT: { id } },
      });
      if (conflict) throw new ConflictException('Тухайн кодтой байгууллага бүртгэгдсэн байна');
    }
    const org = await this.prisma.organization.update({ where: { id }, data: dto });
    await this.audit.log(user, AuditAction.UPDATE, 'organization', org.id, { name: org.name, code: org.code });
    return org;
  }

  async remove(user: AuthUser, id: string) {
    this.perms.assertSysadmin(user);
    const existing = await this.findOne(user, id);
    const result = await this.prisma.organization.delete({ where: { id } });
    await this.audit.log(user, AuditAction.DELETE, 'organization', id, { name: existing.name, code: existing.code });
    return result;
  }
}
