import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { AuditAction, AuditService } from '../audit/audit.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/inspection.dto';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  organizationId: string | null;
}

@Injectable()
export class InspectionsService {
  constructor(
    private prisma: PrismaService,
    private perms: PermissionsService,
    private audit: AuditService,
  ) {}

  private serialize(ins: any) {
    return {
      ...ins,
      members: JSON.parse(ins.members || '[]'),
    };
  }

  async findAll(user: AuthUser, filters: {
    year?: number;
    orgId?: string;
    type?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};
    if (filters.year)  where.year = filters.year;
    if (filters.orgId) where.orgId = filters.orgId;
    if (filters.type)  where.type = filters.type;
    if (filters.search) {
      where.OR = [
        { subject: { contains: filters.search } },
        { teamLeader: { contains: filters.search } },
        { organization: { name: { contains: filters.search } } },
      ];
    }

    this.perms.applyScope(user, where);

    const page     = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;
    const skip     = (page - 1) * pageSize;

    const [rawItems, total] = await Promise.all([
      this.prisma.inspection.findMany({
        where,
        include: { organization: { select: { id: true, name: true, code: true } } },
        orderBy: { startDate: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.inspection.count({ where }),
    ]);

    return { items: rawItems.map(this.serialize), total, page, pageSize };
  }

  async findOne(user: AuthUser, id: string) {
    // Attachments are polymorphic now — fetched via /api/attachments separately,
    // not joined here.
    const ins = await this.prisma.inspection.findUnique({
      where: { id },
      include: {
        organization: true,
        violations: true,
      },
    });
    if (!ins) throw new NotFoundException('Хяналт шалгалт олдсонгүй');
    this.perms.assertCanTouchOrg(user, ins.orgId);
    return this.serialize(ins);
  }

  async create(user: AuthUser, dto: CreateInspectionDto) {
    const orgId = this.perms.resolveOrgIdForWrite(user, dto.orgId);
    const { members, year, ...rest } = dto;
    const resolvedYear = year ?? Number(dto.startDate?.slice(0, 4)) ?? new Date().getFullYear();
    const ins = await this.prisma.inspection.create({
      data: {
        ...rest,
        orgId,
        year: resolvedYear,
        secretary: rest.secretary ?? '',
        members: JSON.stringify(members ?? []),
      },
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    await this.audit.log(user, AuditAction.CREATE, 'inspection', ins.id, {
      subject: ins.subject, orgId: ins.orgId, year: ins.year,
    });
    return this.serialize(ins);
  }

  async update(user: AuthUser, id: string, dto: UpdateInspectionDto) {
    await this.findOne(user, id);
    const { members, ...rest } = dto;
    const data: any = { ...rest };
    if (members !== undefined) data.members = JSON.stringify(members);
    if (dto.orgId) data.orgId = this.perms.resolveOrgIdForWrite(user, dto.orgId);
    const ins = await this.prisma.inspection.update({
      where: { id },
      data,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    await this.audit.log(user, AuditAction.UPDATE, 'inspection', ins.id, { subject: ins.subject });
    return this.serialize(ins);
  }

  async remove(user: AuthUser, id: string) {
    const existing = await this.findOne(user, id);
    const result = await this.prisma.inspection.delete({ where: { id } });
    await this.audit.log(user, AuditAction.DELETE, 'inspection', id, { subject: existing.subject });
    return result;
  }
}
