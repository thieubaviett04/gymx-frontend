'use client';

import { usePathname } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store/authStore';

export type DashboardBasePath = '/admin' | '/receptionist' | '/trainer';

export function useRoleBasePath(): {
  basePath: DashboardBasePath;
  isReceptionist: boolean;
  isAdmin: boolean;
  isTrainer: boolean;
} {
  const pathname = usePathname() || '';
  const userRoles = useAuthStore((s) => s.user?.roles ?? []);
  const normalizedRoles = userRoles.map((r) => r.toUpperCase());
  const isAdminRole = normalizedRoles.includes('ADMIN');
  const isReceptionistRole = normalizedRoles.includes('RECEPTIONIST');
  const isTrainerRole = normalizedRoles.includes('TRAINER');

  const cleanPath = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, '').toLowerCase();

  let basePath: DashboardBasePath = '/admin';
  if (cleanPath === '/receptionist' || cleanPath.startsWith('/receptionist/')) {
    basePath = '/receptionist';
  } else if (cleanPath === '/trainer' || cleanPath.startsWith('/trainer/')) {
    basePath = '/trainer';
  } else if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    basePath = '/admin';
  } else if (isReceptionistRole && !isAdminRole) {
    basePath = '/receptionist';
  } else if (isTrainerRole && !isAdminRole) {
    basePath = '/trainer';
  }

  return {
    basePath,
    isAdmin: isAdminRole,
    isReceptionist: basePath === '/receptionist' || isReceptionistRole,
    isTrainer: basePath === '/trainer' || isTrainerRole,
  };
}
