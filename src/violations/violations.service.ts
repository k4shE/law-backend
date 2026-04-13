import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateViolationDto, UpdateViolationDto } from './dto/violation.dto';

@Injectable()
export class ViolationsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters: {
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

  async findOne(id: string) {
    const v = await this.prisma.violation.findUnique({
      where: { id },
      include: {
        organization: true,
        inspection:   { select: { id: true, subject: true } },
      },
    });
    if (!v) throw new NotFoundException('Зөрчил олдсонгүй');
    return v;
  }

  async create(dto: CreateViolationDto) {
    return this.prisma.violation.create({
      data: dto,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
  }

  async update(id: string, dto: UpdateViolationDto) {
    await this.findOne(id);
    return this.prisma.violation.update({
      where: { id },
      data: dto,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.violation.delete({ where: { id } });
  }
}
