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

@Injectable()
export class PermissionsGuard implements CanActivate {
  private readonly logger = new Logger(PermissionsGuard.name);

  constructor(
    private reflector: Reflector,
    private perms: PermissionsService,
  ) {}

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
      throw new ForbiddenException('Нэвтэрсэн хэрэглэгч олдсонгүй. Дахин нэвтэрнэ үү.');
    }

    const rule = getRule(user.role);
    if (!rule) {
      throw new ForbiddenException(`Тодорхойгүй эрхтэй хэрэглэгч: ${user.role}`);
    }

    const modLabel  = moduleLabel(required.module);
    const verb      = ACTION_VERBS[required.action];
    const rLabel    = roleLabel(user.role);

    if (!this.perms.hasModule(user.role, required.module)) {
      throw new ForbiddenException(
        `"${modLabel}" модульд хандах эрх "${rLabel}"-д олгогдоогүй байна.`,
      );
    }

    if (!rule.actions.includes(required.action)) {
      throw new ForbiddenException(
        `"${modLabel}" дотор ${verb} үйлдлийг "${rLabel}" хийх боломжгүй.`,
      );
    }

    return true;
  }
}
