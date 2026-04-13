import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateInspectionDto, UpdateInspectionDto } from './dto/inspection.dto';

@Injectable()
export class InspectionsService {
  constructor(private prisma: PrismaService) {}

  private serialize(ins: any) {
    return {
      ...ins,
      members: JSON.parse(ins.members || '[]'),
    };
  }

  async findAll(filters: {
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

  async findOne(id: string) {
    const ins = await this.prisma.inspection.findUnique({
      where: { id },
      include: {
        organization: true,
        violations: true,
        attachments: true,
      },
    });
    if (!ins) throw new NotFoundException('Хяналт шалгалт олдсонгүй');
    return this.serialize(ins);
  }

  async create(dto: CreateInspectionDto) {
    const { members, ...rest } = dto;
    const ins = await this.prisma.inspection.create({
      data: { ...rest, members: JSON.stringify(members) },
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    return this.serialize(ins);
  }

  async update(id: string, dto: UpdateInspectionDto) {
    await this.findOne(id);
    const { members, ...rest } = dto;
    const data: any = { ...rest };
    if (members !== undefined) data.members = JSON.stringify(members);
    const ins = await this.prisma.inspection.update({
      where: { id },
      data,
      include: { organization: { select: { id: true, name: true, code: true } } },
    });
    return this.serialize(ins);
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.inspection.delete({ where: { id } });
  }
}
