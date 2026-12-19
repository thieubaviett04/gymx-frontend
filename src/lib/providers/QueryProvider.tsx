'use client';

import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuthStore } from '@/lib/store/authStore';

const AUTH_STORAGE_KEY = 'gymx-auth-storage';

interface PersistedAuthSnapshot {
  state?: {
    user?: { id?: string } | null;
    isAuthenticated?: boolean;
  };
}

function parsePersistedAuth(raw: string | null): PersistedAuthSnapshot['state'] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as PersistedAuthSnapshot;
    return parsed?.state ?? null;
  } catch {
    return null;
  }
}

/**
 * Đồng bộ phiên đăng nhập giữa nhiều tab cùng trình duyệt:
 * - Khi tab khác đổi tài khoản hoặc đăng xuất, hủy ngay accessToken cũ trong RAM,
 *   rehydrate user mới từ localStorage và xóa sạch React Query cache để tránh lệch role/403.
 */
function AuthSessionSync() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const prevUserIdRef = useRef<string | null>(userId);

  useEffect(() => {
    if (prevUserIdRef.current !== userId) {
      prevUserIdRef.current = userId;
      queryClient.clear();
    }
  }, [userId, queryClient]);

  useEffect(() => {
    const syncFromStorageValue = (rawValue: string | null) => {
      const persisted = parsePersistedAuth(rawValue);
      const current = useAuthStore.getState();

      if (!persisted?.isAuthenticated || !persisted.user?.id) {
        if (current.isAuthenticated || current.accessToken) {
          current.logout();
          queryClient.clear();
        }
        return;
      }

      const persistedUserId = persisted.user.id.toLowerCase();
      const currentUserId = current.user?.id?.toLowerCase();

      if (persistedUserId !== currentUserId) {
        // Xóa ngay JWT cũ trong RAM trước khi rehydrate user mới để không bao giờ gửi nhầm token của tài khoản trước
        current.setAccessToken(null);
        void useAuthStore.persist.rehydrate();
        queryClient.clear();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== AUTH_STORAGE_KEY) return;
      syncFromStorageValue(event.newValue);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      try {
        syncFromStorageValue(window.localStorage.getItem(AUTH_STORAGE_KEY));
      } catch {
        // Ignore storage read errors
      }
    };

    const handleAuthUserChanged = () => {
      queryClient.clear();
    };

    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('gymx:auth-user-changed', handleAuthUserChanged);

    return () => {
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('gymx:auth-user-changed', handleAuthUserChanged);
    };
  }, [queryClient]);

  return null;
}

export default function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            gcTime: 15 * 60 * 1000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionSync />
      {children}
    </QueryClientProvider>
  );
}
