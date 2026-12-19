'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { useRouter } from '@/i18n/routing';
import { useAuthStore } from '@/lib/store/authStore';
import {
  getRoleDisplayName,
  isJwtTokenValid,
  resolveDashboardPath,
} from '@/lib/auth/roleRedirect';
import type { AuthTokenData } from '@/types/auth';

type GuestGuardStatus = 'checking' | 'redirecting' | 'guest';

let inflightRefreshPromise: Promise<AuthTokenData | null> | null = null;

async function refreshSessionOnce(): Promise<AuthTokenData | null> {
  if (!inflightRefreshPromise) {
    inflightRefreshPromise = axios
      .post<{ success?: boolean; data?: AuthTokenData }>('/api/auth/refresh', undefined, {
        timeout: 8000,
      })
      .then((response) => {
        const tokenData = response.data?.data;
        if (response.data?.success && tokenData?.accessToken) {
          return tokenData;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        inflightRefreshPromise = null;
      });
  }

  return inflightRefreshPromise;
}

export function useGuestGuard(enabled = true) {
  const router = useRouter();
  const {
    user,
    accessToken,
    isAuthenticated,
    _hasHydrated,
    login,
    logout,
  } = useAuthStore();

  const [status, setStatus] = useState<GuestGuardStatus>('checking');
  const [redirectInfo, setRedirectInfo] = useState<{
    fullName: string | null;
    roleLabel: string | null;
  }>({ fullName: null, roleLabel: null });

  useEffect(() => {
    if (!enabled) {
      setStatus('guest');
      return;
    }

    if (!_hasHydrated) {
      setStatus('checking');
      return;
    }

    let cancelled = false;

    const verifyAndRedirect = async () => {
      if (isAuthenticated && user && isJwtTokenValid(accessToken)) {
        if (cancelled) return;
        setRedirectInfo({
          fullName: user.fullName,
          roleLabel: getRoleDisplayName(user.roles),
        });
        setStatus('redirecting');
        const target = resolveDashboardPath(user.roles, user.hasEmployeeProfile);
        router.replace(target);
        return;
      }

      const hasAuthCookie =
        typeof document !== 'undefined' &&
        document.cookie.split(';').some((cookie) => cookie.trim().startsWith('gymx_authenticated=true'));

      if (!isAuthenticated && !hasAuthCookie) {
        if (!cancelled) {
          setStatus('guest');
        }
        return;
      }

      setStatus('checking');
      const refreshedData = await refreshSessionOnce();
      if (cancelled) return;

      if (refreshedData) {
        login(refreshedData);
        setRedirectInfo({
          fullName: refreshedData.fullName,
          roleLabel: getRoleDisplayName(refreshedData.roles),
        });
        setStatus('redirecting');
        const target = resolveDashboardPath(
          refreshedData.roles,
          refreshedData.hasEmployeeProfile,
        );
        router.replace(target);
        return;
      }

      logout();
      setStatus('guest');
    };

    verifyAndRedirect();

    return () => {
      cancelled = true;
    };
  }, [enabled, _hasHydrated, isAuthenticated, user, accessToken, login, logout, router]);

  return {
    isGuest: status === 'guest',
    isCheckingAuth: status !== 'guest',
    loaderMode: status === 'redirecting' ? ('redirecting' as const) : ('checking' as const),
    redirectFullName: redirectInfo.fullName,
    redirectRoleLabel: redirectInfo.roleLabel,
  };
}
