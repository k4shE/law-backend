import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PermissionsService } from '../permissions/permissions.service';
import { AuditAction, AuditService } from '../audit/audit.service';
import { CreateInspectionPlanDto, UpdateInspectionPlanDto } from './dto/inspection-plan.dto';

interface AuthUser {
  id: string;
  username: string;
  role: string;
  organizationId: string | null;
}

@Injectable()
export class InspectionPlansService {
  constructor(
    private prisma: PrismaService,
    private perms: PermissionsService,
    private audit: AuditService,
  ) {}

  async findAll(user: AuthUser, filters: {
    year?: number;
    orgId?: string;
    category?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};
    if (filters.year)     where.year = filters.year;
    if (filters.orgId)    where.orgId = filters.orgId;
    if (filters.category) where.category = filters.category;
    if (filters.search) {
      where.OR = [
        { subject: { contains: filters.search } },
        { responsibleUnit: { contains: filters.search } },
      ];
    }

    this.perms.applyScope(user, where);

    const page     = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 20;
    const skip     = (page - 1) * pageSize;

    const [items, total] = await Promise.all([
      this.prisma.inspectionPlan.findMany({
        where,
        include: { organization: { select: { id: true, name: true, code: true } } },
        orderBy: [{ year: 'desc' }, { number: 'asc' }],
        skip,
        take: pageSize,
      }),
      this.prisma.inspectionPlan.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(user: AuthUser, id: string) {
    const plan = await this.prisma.inspectionPlan.findUnique({
      where: { id },
      include: { organization: true },
    });
    if (!plan) throw new NotFoundException('Төлөвлөгөө олдсонгүй');
    this.perms.assertCanTouchOrg(user, plan.orgId);
    return plan;
  }

  async create(user: AuthUser, dto: CreateInspectionPlanDto) {
    const orgId = this.perms.resolveOrgIdForWrite(user, dto.orgId);
    const plan = await this.prisma.inspectionPlan.create({
      data: { ...dto, orgId },
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    await this.audit.log(user, AuditAction.CREATE, 'inspection-plan', plan.id, {
      subject: plan.subject, orgId: plan.orgId, year: plan.year,
    });
    return plan;
  }

  async update(user: AuthUser, id: string, dto: UpdateInspectionPlanDto) {
    await this.findOne(user, id);
    const data: any = { ...dto };
    if (dto.orgId) {
      data.orgId = this.perms.resolveOrgIdForWrite(user, dto.orgId);
    }
    const plan = await this.prisma.inspectionPlan.update({
      where: { id },
      data,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    await this.audit.log(user, AuditAction.UPDATE, 'inspection-plan', plan.id, { subject: plan.subject });
    return plan;
  }

  async remove(user: AuthUser, id: string) {
    const existing = await this.findOne(user, id);
    const result = await this.prisma.inspectionPlan.delete({ where: { id } });
    await this.audit.log(user, AuditAction.DELETE, 'inspection-plan', id, { subject: existing.subject });
    return result;
  }
}
