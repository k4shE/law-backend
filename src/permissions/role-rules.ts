export type Action = 'read' | 'create' | 'update' | 'delete';
export type Scope  = 'all' | 'org';

export interface RoleRule {
  scope: Scope;
  actions: Action[];
  canManagePermissions: boolean;
  canManageUsersAllOrgs: boolean;
}

export const ROLE_RULES: Record<string, RoleRule> = {
  sysadmin: {
    scope: 'all',
    actions: ['read', 'create', 'update', 'delete'],
    canManagePermissions: true,
    canManageUsersAllOrgs: true,
  },
  org_admin: {
    scope: 'org',
    actions: ['read', 'create', 'update', 'delete'],
    canManagePermissions: false,
    canManageUsersAllOrgs: false,
  },
  user: {
    scope: 'org',
    actions: ['read', 'create', 'update'],
    canManagePermissions: false,
    canManageUsersAllOrgs: false,
  },
  inspector: {
    scope: 'all',
    actions: ['read'],
    canManagePermissions: false,
    canManageUsersAllOrgs: false,
  },
};

export function getRule(roleCode: string): RoleRule | undefined {
  return ROLE_RULES[roleCode];
}

/** Mongolian display label per module — for error messages. */
export const MODULE_LABELS: Record<string, string> = {
  'dashboard':       'Дашбоард',
  'inspection-plan': 'Жилийн төлөвлөгөө',
  'inspection':      'Хяналт шалгалт',
  'violation':       'Алдаа, зөрчил',
  'organization':    'Байгууллага',
  'user':            'Хэрэглэгч',
  'audit-log':       'Үйл ажиллагааны түүх',
  'system-settings': 'Системийн тохиргоо',
};

export const moduleLabel = (code: string) => MODULE_LABELS[code] ?? code;

/** Mongolian verb per action — for error messages. */
export const ACTION_VERBS: Record<Action, string> = {
  read:   'харах',
  create: 'нэмэх',
  update: 'засах',
  delete: 'устгах',
};

export const ROLE_LABELS: Record<string, string> = {
  sysadmin:  'Системийн админ',
  org_admin: 'Админ',
  user:      'Хэрэглэгч',
  inspector: 'Хяналт шалгагч',
};

export const roleLabel = (code: string) => ROLE_LABELS[code] ?? code;
