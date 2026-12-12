'use client';

import { useEffect } from 'react';
import { useRouter } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store/authStore';
import { AuthRedirectLoader } from '@/components/auth/AuthRedirectLoader';
import { resolveDashboardPath } from '@/lib/auth/roleRedirect';
import type { UserRole } from '@/types/auth';

export interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export default function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const router = useRouter();
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;

    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (allowedRoles && user) {
      const hasAccess = user.roles?.some((role) => allowedRoles.includes(role));
      if (!hasAccess) {
        const targetPath = resolveDashboardPath(user.roles, user.hasEmployeeProfile);
        router.push(targetPath);
      }
    }
  }, [_hasHydrated, isAuthenticated, user, allowedRoles, router]);

  if (!_hasHydrated) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#F8FAFC] px-4">
        <AuthRedirectLoader mode="checking" />
      </div>
    );
  }

  if (!isAuthenticated) return null;
  if (allowedRoles && !user?.roles?.some((role) => allowedRoles.includes(role))) return null;

  return <>{children}</>;
}
