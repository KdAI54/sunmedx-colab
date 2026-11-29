import type { PermissionAction, UserRole } from '../types/colab';

export const ROLES: Record<string, UserRole> = {
  SUPERADMIN: 'superadmin',
  ORG_ADMIN: 'orgadmin',
  OWNER: 'owner',
  CONTRIBUTOR: 'contributor',
  VALIDATOR: 'validator',
};

const ROLE_PERMISSIONS: Record<UserRole, PermissionAction[]> = {
  superadmin: [
    'CREATE_COLAB',
    'DELETE_COLAB',
    'RELEASE_BOUNTY',
    'MANAGE_USERS',
    'VIEW_ADMIN',
    'CONFIGURE_ORG',
    'SUBMIT_DELIVERABLE',
    'VALIDATE_SUBMISSION',
    'MANAGE_PLATFORM',
    'LINK_RESOURCES',
  ],
  orgadmin: [
    'CREATE_COLAB',
    'MANAGE_USERS',
    'CONFIGURE_ORG',
    'VIEW_ADMIN',
    'LINK_RESOURCES',
  ],
  owner: ['CREATE_COLAB', 'RELEASE_BOUNTY'],
  contributor: ['SUBMIT_DELIVERABLE', 'CREATE_COLAB'],
  validator: ['VALIDATE_SUBMISSION'],
};

export function hasPermission(role: UserRole, action: PermissionAction): boolean {
  return ROLE_PERMISSIONS[role]?.includes(action) ?? false;
}

export function enforceRole(role: UserRole, required: UserRole[]): void {
  if (!required.includes(role)) {
    throw new Error(
      `Access denied. Required role: ${required.join(' or ')}, current role: ${role}`
    );
  }
}

export function getRoleLabel(role: UserRole): {
  label: string;
  textColor: string;
  bgColor: string;
} {
  switch (role) {
    case 'superadmin':
      return {
        label: 'Super Admin',
        textColor: 'text-rose-700 dark:text-rose-300',
        bgColor: 'bg-rose-500/10',
      };
    case 'orgadmin':
      return {
        label: 'Org Admin',
        textColor: 'text-cyan-700 dark:text-cyan-300',
        bgColor: 'bg-cyan-500/10',
      };
    case 'owner':
      return {
        label: 'Problem Owner',
        textColor: 'text-amber-700 dark:text-[#F4A724]',
        bgColor: 'bg-[#F4A724]/15',
      };
    case 'validator':
      return {
        label: 'Validator',
        textColor: 'text-emerald-700 dark:text-emerald-300',
        bgColor: 'bg-emerald-500/10',
      };
    case 'contributor':
    default:
      return {
        label: 'Contributor',
        textColor: 'text-slate-700 dark:text-slate-300',
        bgColor: 'bg-slate-500/10',
      };
  }
}
