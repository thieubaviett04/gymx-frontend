'use client';

import React, { useState, useEffect } from 'react';
import * as signalR from '@microsoft/signalr';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { PopNotificationBellIcon } from '@/components/ui/icons';
import { cn } from '@/lib/utils';
import notificationService from '@/lib/api/modules/notificationService';
import { getNotificationHubUrl } from '@/lib/payments';
import { useAuthStore } from '@/lib/store/authStore';
import { canUserReceiveNotification } from '@/lib/utils/notificationPermissions';
import {
  useSettingsStore,
  playNotificationChime,
  type ToastNotificationCategory,
} from '@/lib/store/settingsStore';
import type { NotificationItem, PagedNotificationsResult } from '@/types/notification';
import { NotificationSlidePanel } from './NotificationSlidePanel';

// Module-level deduplication so duplicate header mounts or rapid pushes never stack duplicate toasts
const seenRealtimeNotificationIds = new Set<string>();

function invalidateDomainQueriesByType(
  queryClient: ReturnType<typeof useQueryClient>,
  notificationType?: string,
) {
  switch ((notificationType || '').toUpperCase()) {
    case 'SCHEDULE':
      void queryClient.invalidateQueries({ queryKey: ['weekly-schedule'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-schedule-registrations'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-weekly-registrations'] });
      break;
    case 'PAYMENT':
      void queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-overview'] });
      break;
    case 'PAYROLL':
      void queryClient.invalidateQueries({ queryKey: ['admin-violations'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-violations-list'] });
      void queryClient.invalidateQueries({ queryKey: ['member-violations-list'] });
      void queryClient.invalidateQueries({ queryKey: ['member-violations-pending-badge'] });
      void queryClient.invalidateQueries({ queryKey: ['member-violations-rules-lookup'] });
      void queryClient.invalidateQueries({ queryKey: ['member-violation-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-penalty-rules'] });
      void queryClient.invalidateQueries({ queryKey: ['penalty-rules-lookup-all'] });
      void queryClient.invalidateQueries({ queryKey: ['staff-active-penalty-rules'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-violations'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-payroll-periods'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-payroll-current-month'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-payroll-bonuses'] });
      void queryClient.invalidateQueries({ queryKey: ['staff-my-payslips'] });
      void queryClient.invalidateQueries({ queryKey: ['staff-my-payslip-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-overview'] });
      break;
    case 'DOCUMENT':
      void queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-cancellation-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-overview'] });
      break;
    case 'SYSTEM':
    default:
      void queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-violations'] });
      void queryClient.invalidateQueries({ queryKey: ['member-violations-list'] });
      void queryClient.invalidateQueries({ queryKey: ['member-violations-pending-badge'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-employees'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-overview'] });
      break;
  }
}

export function NotificationBell({ className }: { className?: string } = {}) {
  const queryClient = useQueryClient();
  const { accessToken } = useAuthStore();

  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const { data: unreadCountData } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: () => notificationService.getUnreadCount(),
    enabled: Boolean(accessToken),
    staleTime: 30_000,
  });

  const unreadCount = unreadCountData ?? 0;

  useEffect(() => {
    if (!accessToken) return;

    let isDisposed = false;
    let startPromise: Promise<void> | null = null;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(getNotificationHubUrl(), {
        accessTokenFactory: () => useAuthStore.getState().accessToken || '',
      })
      .withAutomaticReconnect()
      .configureLogging({
        log(logLevel: signalR.LogLevel, message: string) {
          if (
            message.includes('stopped during negotiation') ||
            message.includes('stopped while negotiate') ||
            message.includes('abort')
          ) {
            return;
          }
          if (logLevel >= signalR.LogLevel.Error) {
            console.warn(`[NotificationSignalR] ${message}`);
          }
        },
      })
      .build();

    const handleReceiveNotification = (payload: NotificationItem) => {
      if (isDisposed || !payload?.id) return;
      if (!canUserReceiveNotification(useAuthStore.getState().user, payload.notificationType)) {
        return;
      }

      const isFirstSight = !seenRealtimeNotificationIds.has(payload.id);
      if (isFirstSight) {
        seenRealtimeNotificationIds.add(payload.id);
        if (seenRealtimeNotificationIds.size > 200) {
          const oldest = seenRealtimeNotificationIds.values().next().value;
          if (oldest) seenRealtimeNotificationIds.delete(oldest);
        }

        queryClient.setQueryData<number>(['notifications-unread-count'], (prev) =>
          typeof prev === 'number' ? prev + 1 : 1,
        );

        queryClient.setQueriesData<PagedNotificationsResult>(
          { queryKey: ['notifications'] },
          (old) => {
            if (!old || !Array.isArray(old.items)) return old;
            if (old.items.some((n) => n.id === payload.id)) return old;
            return {
              ...old,
              items: [payload, ...old.items].slice(0, old.pageSize || 15),
              totalCount: old.totalCount + 1,
            };
          },
        );

        const { soundEnabled, enabledToastTypes } = useSettingsStore.getState();
        const category = (payload.notificationType || 'SYSTEM').toUpperCase() as ToastNotificationCategory;
        const isTrackedCategory = [
          'SCHEDULE',
          'PAYMENT',
          'PAYROLL',
          'DOCUMENT',
          'CONSULTATION',
          'SYSTEM',
        ].includes(category);
        if (soundEnabled && (!isTrackedCategory || enabledToastTypes.includes(category))) {
          playNotificationChime();
        }
      }

      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      invalidateDomainQueriesByType(queryClient, payload.notificationType);
    };

    const handleAnalyticsUpdated = () => {
      if (isDisposed) return;
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-overview'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
    };

    connection.on('ReceiveNotification', handleReceiveNotification);
    connection.on('AnalyticsUpdated', handleAnalyticsUpdated);

    startPromise = connection.start().catch(() => {});

    return () => {
      isDisposed = true;
      connection.off('ReceiveNotification', handleReceiveNotification);
      connection.off('AnalyticsUpdated', handleAnalyticsUpdated);

      const safeStop = async () => {
        try {
          if (startPromise) {
            await startPromise.catch(() => {});
          }
          if (
            connection.state === signalR.HubConnectionState.Connected ||
            connection.state === signalR.HubConnectionState.Connecting ||
            connection.state === signalR.HubConnectionState.Reconnecting
          ) {
            await connection.stop().catch(() => {});
          }
        } catch {
          // Ignore cleanup errors on unmount
        }
      };
      void safeStop();
    };
  }, [accessToken, queryClient]);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsPanelOpen(true)}
        className={cn(
          'relative p-2 rounded-xl text-[#6A7282] hover:text-[#101828] hover:bg-[#F3F4F6] transition-colors cursor-pointer',
          className,
        )}
        aria-label="Mở danh sách thông báo"
      >
        <PopNotificationBellIcon size={20} className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EE464C] text-white text-[9px] leading-none font-semibold inline-flex items-center justify-center text-center ring-[1.5px] ring-white tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <NotificationSlidePanel
        open={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        unreadCount={unreadCount}
      />
    </>
  );
}

export default NotificationBell;
