import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Global catch-all that logs uncaught **5xx** errors to the audit_logs table.
 * Anything that's already a NestJS HttpException is left to Nest's default
 * handling — those are user-facing 4xx errors and don't need a system-error row.
 *
 * Failures inside the filter itself are swallowed so error handling never
 * cascades.
 */
@Catch()
export class SystemErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(SystemErrorFilter.name);

  constructor(private prisma: PrismaService) {}

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    let status = 500;
    let body: any = { statusCode: 500, message: 'Системийн алдаа гарлаа' };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const r = exception.getResponse();
      body = typeof r === 'string' ? { statusCode: status, message: r } : r;
    } else {
      // Unhandled — log full stack server-side, don't leak it to client.
      const err = exception as Error;
      this.logger.error(`[SYSTEM_ERROR] ${req.method} ${req.url}: ${err?.message}`, err?.stack);
    }

    // Only audit genuine server-side errors. Skip 4xx user errors.
    if (status >= 500) {
      try {
        const userId = (req as any).user?.id ?? null;
        const ip =
          (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.ip ?? null;
        const err = exception as Error;
        await this.prisma.auditLog.create({
          data: {
            userId,
            action: 'SYSTEM_ERROR',
            resource: 'http',
            detail: JSON.stringify({
              method: req.method,
              url: req.url,
              status,
              name: err?.name ?? 'UnknownError',
              message: err?.message ?? String(exception),
            }),
            ip,
          },
        });
      } catch (e) {
        this.logger.warn(`Failed to write SYSTEM_ERROR audit: ${(e as Error).message}`);
      }
    }

    if (!res.headersSent) {
      res.status(status).json(body);
    }
  }
}
