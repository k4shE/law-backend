import { SetMetadata } from '@nestjs/common';
import type { Action } from '../../permissions/role-rules';

export const ACCESS_KEY = 'access';

export interface AccessRequirement {
  module: string;
  action: Action;
}

export const RequireAccess = (module: string, action: Action) =>
  SetMetadata(ACCESS_KEY, { module, action } satisfies AccessRequirement);
