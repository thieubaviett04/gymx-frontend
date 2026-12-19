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

export function decodeJwtPayload(token?: string | null): Record<string, unknown> | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getJwtUserId(token?: string | null): string | null {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;
  const raw =
    payload.sub ??
    payload.nameid ??
    payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'];
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null;
}

export function isJwtTokenValid(token?: string | null, bufferSeconds = 15): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (typeof payload.exp !== 'number') return true;
  const nowSeconds = Math.floor(Date.now() / 1000);
  return payload.exp > nowSeconds + bufferSeconds;
}
