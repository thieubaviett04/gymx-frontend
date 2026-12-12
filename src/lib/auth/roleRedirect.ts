import type { UserRole } from '@/types/auth';

export const ROLE_PRIORITY: UserRole[] = ['ADMIN', 'RECEPTIONIST', 'TRAINER', 'MEMBER'];

const DASHBOARD_MAP: Record<UserRole, string> = {
  ADMIN: '/admin',
  RECEPTIONIST: '/receptionist',
  TRAINER: '/trainer',
  MEMBER: '/member',
};

const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  ADMIN: 'Quản trị viên',
  RECEPTIONIST: 'Lễ tân',
  TRAINER: 'Huấn luyện viên',
  MEMBER: 'Hội viên',
};

export function getPrimaryRole(roles?: UserRole[] | string[] | null): UserRole | null {
  if (!roles || roles.length === 0) return null;
  const normalized = roles.map((role) => String(role).toUpperCase());
  return ROLE_PRIORITY.find((priorityRole) => normalized.includes(priorityRole)) ?? null;
}

export function resolveDashboardPath(
  roles?: UserRole[] | string[] | null,
  hasEmployeeProfile?: boolean,
): string {
  const highestRole = getPrimaryRole(roles);
  if (!highestRole) return '/';
  if (highestRole === 'RECEPTIONIST' && hasEmployeeProfile) {
    return '/receptionist/my-schedule';
  }
  return DASHBOARD_MAP[highestRole] ?? '/';
}

export function getRoleDisplayName(roles?: UserRole[] | string[] | null): string {
  const highestRole = getPrimaryRole(roles);
  if (!highestRole) return 'Hệ thống GymX';
  return ROLE_DISPLAY_NAMES[highestRole] ?? 'Hệ thống GymX';
}

export function isJwtTokenValid(token?: string | null, bufferSeconds = 15): boolean {
  if (!token) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== 'number') return true;
    const nowSeconds = Math.floor(Date.now() / 1000);
    return payload.exp > nowSeconds + bufferSeconds;
  } catch {
    return false;
  }
}
