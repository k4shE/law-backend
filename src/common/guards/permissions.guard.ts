import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ACCESS_KEY, AccessRequirement } from '../decorators/access.decorator';
import { PermissionsService } from '../../permissions/permissions.service';
import { ACTION_VERBS, getRule, moduleLabel, roleLabel } from '../../permissions/role-rules';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  private readonly logger = new Logger(PermissionsGuard.name);

  constructor(
    private reflector: Reflector,
    private perms: PermissionsService,
    private prisma: PrismaService,
  ) {}

  /** Append an `ACCESS_DENIED` audit row. Fire-and-forget. */
  private recordDenial(req: any, userId: string | null, role: string | null, reason: string, required: AccessRequirement) {
    const ip =
      (req.headers?.['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ?? req.ip ?? null;
    this.prisma.auditLog
      .create({
        data: {
          userId,
          action: 'ACCESS_DENIED',
          resource: required.module,
          detail: JSON.stringify({
            method: req.method,
            url: req.url,
            module: required.module,
            action: required.action,
            role,
            reason,
          }),
          ip,
        },
      })
      .catch((e) => this.logger.warn(`Failed to write ACCESS_DENIED audit: ${(e as Error).message}`));
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const required = this.reflector.getAllAndOverride<AccessRequirement>(ACCESS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const user = req.user;
    if (!user) {
      this.logger.warn(`[PermissionsGuard] ${req.method} ${req.url}: req.user missing`);
      this.recordDenial(req, null, null, 'no_user', required);
      throw new ForbiddenException('Нэвтэрсэн хэрэглэгч олдсонгүй. Дахин нэвтэрнэ үү.');
    }

    const rule = getRule(user.role);
    if (!rule) {
      this.recordDenial(req, user.id ?? null, user.role ?? null, 'unknown_role', required);
      throw new ForbiddenException(`Тодорхойгүй эрхтэй хэрэглэгч: ${user.role}`);
    }

    const modLabel  = moduleLabel(required.module);
    const verb      = ACTION_VERBS[required.action];
    const rLabel    = roleLabel(user.role);

    if (!this.perms.hasModule(user.role, required.module)) {
      this.recordDenial(req, user.id, user.role, 'module_not_granted', required);
      throw new ForbiddenException(
        `"${modLabel}" модульд хандах эрх "${rLabel}"-д олгогдоогүй байна.`,
      );
    }

    if (!rule.actions.includes(required.action)) {
      this.recordDenial(req, user.id, user.role, 'action_not_allowed', required);
      throw new ForbiddenException(
        `"${modLabel}" дотор ${verb} үйлдлийг "${rLabel}" хийх боломжгүй.`,
      );
    }

    return true;
  }
}
