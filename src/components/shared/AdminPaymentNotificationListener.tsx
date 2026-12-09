'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname } from '@/i18n/routing';
import { Alert } from '@/components/ui';
import { useAuthStore } from '@/lib/store/authStore';
import { consumeOrderHandledInPopup, getPaymentHubUrl } from '@/lib/payments';
import { formatSalaryNumber } from '@/lib/utils';
import type { PaymentNotificationPayload } from '@/types/payment';

function getReferenceTypeLabel(referenceType?: string | null): string {
  switch ((referenceType || '').toUpperCase()) {
    case 'PACKAGE_RENEWAL':
      return 'phiếu gia hạn';
    case 'PACKAGE_FREEZE':
      return 'phiếu bảo lưu';
    case 'PACKAGE_TRANSFER':
      return 'phiếu sang nhượng';
    case 'PACKAGE':
    case 'PT_SESSION':
      return 'hợp đồng gói tập';
    case 'DAY_TICKET':
    case 'POS':
      return 'đơn POS / vé ngày';
    default:
      return 'hóa đơn';
  }
}

interface GlobalToastState {
  type: 'success' | 'error';
  message: string;
}

export function AdminPaymentNotificationListener() {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const accessToken = useAuthStore((s) => s.accessToken);
  const [toast, setToast] = useState<GlobalToastState | null>(null);
  const recentOrderTimestampsRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const saved = sessionStorage.getItem('gymx_flash_toast');
      if (saved) {
        sessionStorage.removeItem('gymx_flash_toast');
        const parsed = JSON.parse(saved) as Partial<GlobalToastState> | null;
        if (parsed?.message) {
          timer = setTimeout(() => {
            setToast({
              type: parsed.type === 'error' ? 'error' : 'success',
              message: parsed.message as string,
            });
          }, 0);
        }
      }
    } catch {
      // Ignore storage errors
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    const handleFlashEvent = (e: Event) => {
      const detail = (e as CustomEvent<Partial<GlobalToastState>>)?.detail;
      if (detail?.message) {
        try {
          sessionStorage.removeItem('gymx_flash_toast');
        } catch {
          // Ignore storage errors
        }
        setToast({
          type: detail.type === 'error' ? 'error' : 'success',
          message: detail.message,
        });
      }
    };

    window.addEventListener('gymx:flash-toast', handleFlashEvent);
    return () => window.removeEventListener('gymx:flash-toast', handleFlashEvent);
  }, []);

  useEffect(() => {
    if (!accessToken) return;

    let isDisposed = false;
    let startPromise: Promise<void> | null = null;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(getPaymentHubUrl(), {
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
            console.warn(`[AdminPaymentSignalR] ${message}`);
          }
        },
      })
      .build();

    const invalidateAllRelated = () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-renewal-ticket-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-freeze-ticket-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['transfer-ticket-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-member-transactions'] });
      void queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      void queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-pos-ticket-detail'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-overview'] });
    };

    const handlePaymentSuccess = (payload: PaymentNotificationPayload) => {
      if (isDisposed) return;

      const orderCode = Number(payload?.orderCode || 0);
      const now = Date.now();
      if (orderCode > 0) {
        const lastSeen = recentOrderTimestampsRef.current.get(orderCode) || 0;
        if (now - lastSeen < 5000) {
          return;
        }
        recentOrderTimestampsRef.current.set(orderCode, now);
      }

      invalidateAllRelated();

      if (consumeOrderHandledInPopup(payload?.orderCode)) {
        return;
      }

      const typeLabel = getReferenceTypeLabel(payload?.referenceType);
      const amountText = payload?.amount ? ` ${formatSalaryNumber(Number(payload.amount))} ₫` : '';
      const invSuffix = payload?.invoiceNumber ? ` (${payload.invoiceNumber})` : '';
      setToast({
        type: 'success',
        message: `Đã nhận thanh toán${amountText} cho ${typeLabel}${invSuffix}!`,
      });
    };

    const handlePaymentCancelled = () => {
      if (!isDisposed) {
        invalidateAllRelated();
      }
    };

    connection.on('PaymentSuccess', handlePaymentSuccess);
    connection.on('PaymentCancelled', handlePaymentCancelled);

    connection.onreconnected(async () => {
      if (isDisposed) return;
      await connection.invoke('JoinAdminPaymentsGroup').catch(() => {});
    });

    startPromise = connection.start();
    startPromise
      .then(async () => {
        if (isDisposed) {
          await connection.stop().catch(() => {});
          return;
        }
        await connection.invoke('JoinAdminPaymentsGroup').catch(() => {});
      })
      .catch(() => {});

    return () => {
      isDisposed = true;
      connection.off('PaymentSuccess', handlePaymentSuccess);
      connection.off('PaymentCancelled', handlePaymentCancelled);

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
            if (connection.state === signalR.HubConnectionState.Connected) {
              await connection.invoke('LeaveAdminPaymentsGroup').catch(() => {});
            }
            await connection.stop().catch(() => {});
          }
        } catch {
          // Ignore cleanup errors on unmount
        }
      };
      void safeStop();
    };
  }, [accessToken, queryClient]);

  if (!toast) return null;

  return (
    <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[220] w-max max-w-[calc(100vw-32px)] sm:max-w-[760px] pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
      <Alert
        size="sm"
        variant={toast.type === 'success' ? 'success' : 'danger'}
        onClose={() => setToast(null)}
        className="w-auto min-w-[280px] max-w-[calc(100vw-32px)] sm:max-w-[760px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
      >
        <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug sm:whitespace-nowrap">
          {toast.message}
        </p>
      </Alert>
    </div>
  );
}

export default AdminPaymentNotificationListener;
