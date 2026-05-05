import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { promises as fs } from 'fs';
import * as path from 'path';

/** Owner kinds for polymorphic attachments. */
export const ENTITY_TYPES = [
  'inspection-plan',
  'inspection',
  'violation',
  'organization',
] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export function isEntityType(t: string): t is EntityType {
  return (ENTITY_TYPES as readonly string[]).includes(t);
}

@Injectable()
export class AttachmentsService {
  constructor(private prisma: PrismaService) {}

  private toResponse(a: { id: string; originalName: string; mimetype: string; size: number; createdAt: Date; filename: string }) {
    return {
      id: a.id,
      originalName: a.originalName,
      mimetype: a.mimetype,
      size: a.size,
      createdAt: a.createdAt,
      url: `/uploads/${a.filename}`,
    };
  }

  async list(entityId: string, entityType: string) {
    if (!isEntityType(entityType)) {
      throw new BadRequestException('Тохиромжгүй entityType');
    }
    const rows = await this.prisma.attachment.findMany({
      where: { entityId, entityType },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toResponse(r));
  }

  async create(input: {
    entityId: string;
    entityType: string;
    file: Express.Multer.File;
  }) {
    if (!isEntityType(input.entityType)) {
      throw new BadRequestException('Тохиромжгүй entityType');
    }
    if (!input.file) {
      throw new BadRequestException('Файл олдсонгүй');
    }
    const row = await this.prisma.attachment.create({
      data: {
        entityId: input.entityId,
        entityType: input.entityType,
        filename: input.file.filename,
        originalName: input.file.originalname,
        mimetype: input.file.mimetype,
        size: input.file.size,
      },
    });
    return this.toResponse(row);
  }

  async remove(id: string, uploadsDir: string) {
    const row = await this.prisma.attachment.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Файл олдсонгүй');
    await this.prisma.attachment.delete({ where: { id } });
    // Best-effort: remove the on-disk copy. If it's already gone we don't care.
    try {
      await fs.unlink(path.join(uploadsDir, row.filename));
    } catch {
      // ignore
    }
  }
}
