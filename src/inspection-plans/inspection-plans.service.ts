import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInspectionPlanDto, UpdateInspectionPlanDto } from './dto/inspection-plan.dto';

@Injectable()
export class InspectionPlansService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: {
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

  async findOne(id: string) {
    const plan = await this.prisma.inspectionPlan.findUnique({
      where: { id },
      include: { organization: true },
    });
    if (!plan) throw new NotFoundException('Төлөвлөгөө олдсонгүй');
    return plan;
  }

  async create(dto: CreateInspectionPlanDto) {
    return this.prisma.inspectionPlan.create({
      data: dto,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
  }

  async update(id: string, dto: UpdateInspectionPlanDto) {
    await this.findOne(id);
    return this.prisma.inspectionPlan.update({
      where: { id },
      data: dto,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.inspectionPlan.delete({ where: { id } });
  }
}
