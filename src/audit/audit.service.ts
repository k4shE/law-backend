import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';

export const AuditAction = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  LOGIN:  'LOGIN',
  LOGOUT: 'LOGOUT',
  LOGIN_FAILED: 'LOGIN_FAILED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  SYSTEM_ERROR: 'SYSTEM_ERROR',
  PERMISSION_CHANGE: 'PERMISSION_CHANGE',
} as const;

export type AuditActionValue = (typeof AuditAction)[keyof typeof AuditAction];

interface AuditUser {
  id: string;
}

@Injectable({ scope: Scope.REQUEST })
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private req: Request,
  ) {}

  /**
   * Append an audit row. Failures are swallowed and logged — auditing must
   * never break the user-facing operation.
   */
  async log(
    actor: AuditUser | string | null,
    action: AuditActionValue | string,
    resource: string,
    resourceId?: string | null,
    detail?: unknown,
  ): Promise<void> {
    try {
      const userId = typeof actor === 'string' ? actor : actor?.id ?? null;
      const ip =
        (this.req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ??
        this.req.ip ??
        null;
      await this.prisma.auditLog.create({
        data: {
          userId,
          action,
          resource,
          resourceId: resourceId ?? null,
          detail: detail === undefined || detail === null ? null : JSON.stringify(detail),
          ip,
        },
      });
    } catch (e) {
      this.logger.warn(`Failed to write audit row: ${(e as Error).message}`);
    }
  }

  async list(filters: {
    action?: string;
    resource?: string;
    userId?: string;
    from?: Date;
    to?: Date;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};
    if (filters.action)   where.action = filters.action;
    if (filters.resource) where.resource = filters.resource;
    if (filters.userId)   where.userId = filters.userId;
    if (filters.from || filters.to) {
      where.createdAt = {};
      if (filters.from) where.createdAt.gte = filters.from;
      if (filters.to)   where.createdAt.lte = filters.to;
    }
    if (filters.search) {
      where.OR = [
        { resource: { contains: filters.search } },
        { action:   { contains: filters.search } },
        { detail:   { contains: filters.search } },
        { user: { username: { contains: filters.search } } },
        { user: { fullName: { contains: filters.search } } },
      ];
    }

    const page     = filters.page ?? 1;
    const pageSize = filters.pageSize ?? 50;
    const skip     = (page - 1) * pageSize;

    const [rows, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        include: { user: { select: { id: true, username: true, fullName: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items: rows.map((r) => ({
        id:           r.id,
        userId:       r.userId,
        username:     r.user?.username ?? null,
        userFullName: r.user?.fullName ?? null,
        action:       r.action,
        resource:     r.resource,
        resourceId:   r.resourceId,
        detail:       r.detail,
        ip:           r.ip,
        createdAt:    r.createdAt,
      })),
      total,
      page,
      pageSize,
    };
  }
}
