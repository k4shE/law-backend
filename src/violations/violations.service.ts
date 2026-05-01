import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { AuditAction, AuditService } from '../audit/audit.service';
import { CreateViolationDto, UpdateViolationDto } from './dto/violation.dto';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  organizationId: string | null;
}

@Injectable()
export class ViolationsService {
  constructor(
    private prisma: PrismaService,
    private perms: PermissionsService,
    private audit: AuditService,
  ) {}

  async findAll(user: AuthUser, filters: {
    year?: number;
    orgId?: string;
    inspectionId?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};
    if (filters.year)         where.year = filters.year;
    if (filters.orgId)        where.orgId = filters.orgId;
    if (filters.inspectionId) where.inspectionId = filters.inspectionId;
    if (filters.search) {
      where.OR = [
        { offenderName: { contains: filters.search } },
        { summary: { contains: filters.search } },
        { organization: { name: { contains: filters.search } } },
      ];
    }

    this.perms.applyScope(user, where);

    const page     = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;
    const skip     = (page - 1) * pageSize;

    const [items, total] = await Promise.all([
      this.prisma.violation.findMany({
        where,
        include: {
          organization: { select: { id: true, name: true, code: true } },
          inspection:   { select: { id: true, subject: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.violation.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(user: AuthUser, id: string) {
    const v = await this.prisma.violation.findUnique({
      where: { id },
      include: {
        organization: true,
        inspection:   { select: { id: true, subject: true } },
      },
    });
    if (!v) throw new NotFoundException('Зөрчил олдсонгүй');
    this.perms.assertCanTouchOrg(user, v.orgId);
    return v;
  }

  async create(user: AuthUser, dto: CreateViolationDto) {
    const orgId = this.perms.resolveOrgIdForWrite(user, dto.orgId);
    const v = await this.prisma.violation.create({
      data: { ...dto, orgId },
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    await this.audit.log(user, AuditAction.CREATE, 'violation', v.id, {
      offenderName: v.offenderName, orgId: v.orgId,
    });
    return v;
  }

  async update(user: AuthUser, id: string, dto: UpdateViolationDto) {
    await this.findOne(user, id);
    const data: any = { ...dto };
    if (dto.orgId) data.orgId = this.perms.resolveOrgIdForWrite(user, dto.orgId);
    const v = await this.prisma.violation.update({
      where: { id },
      data,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    await this.audit.log(user, AuditAction.UPDATE, 'violation', v.id, { offenderName: v.offenderName });
    return v;
  }

  async remove(user: AuthUser, id: string) {
    const existing = await this.findOne(user, id);
    const result = await this.prisma.violation.delete({ where: { id } });
    await this.audit.log(user, AuditAction.DELETE, 'violation', id, { offenderName: existing.offenderName });
    return result;
  }
}
