'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as signalR from '@microsoft/signalr';
import { paymentService } from '@/lib/api';
import { useAuthStore } from '@/lib/store/authStore';
import { getPaymentHubUrl } from './paymentUtils';
import type { PaymentNotificationPayload, PaymentStatusDto } from '@/types/payment';

export type PaymentSyncState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'polling';

interface UseOrderPaymentSyncOptions {
  orderCode?: number | null;
  enabled: boolean;
  onPaid: (payload: PaymentNotificationPayload) => void;
  onCancelled: (payload?: Partial<PaymentNotificationPayload>) => void;
}

function statusDtoToNotification(dto: PaymentStatusDto): PaymentNotificationPayload {
  return {
    orderCode: dto.orderCode,
    invoiceId: dto.invoiceId,
    invoiceNumber: dto.invoiceNumber,
    status: dto.invoiceStatus,
    referenceType: dto.referenceType,
    referenceId: dto.referenceId,
    amount: dto.amount,
    paidAt: dto.paidAt,
  };
}

export function useOrderPaymentSync({
  orderCode,
  enabled,
  onPaid,
  onCancelled,
}: UseOrderPaymentSyncOptions) {
  const [syncState, setSyncState] = useState<PaymentSyncState>('idle');
  const [isChecking, setIsChecking] = useState(false);

  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  const onCancelledRef = useRef(onCancelled);
  onCancelledRef.current = onCancelled;

  const handledOrderRef = useRef<number | null>(null);

  useEffect(() => {
    handledOrderRef.current = null;
  }, [orderCode]);

  const handleStatusResult = useCallback(
    (dto: PaymentStatusDto) => {
      if (!orderCode || Number(dto.orderCode) !== Number(orderCode)) return;
      if (handledOrderRef.current === orderCode) return;

      const invStatus = (dto.invoiceStatus || '').toUpperCase();
      const gwStatus = (dto.gatewayStatus || '').toUpperCase();

      if (invStatus === 'PAID' || gwStatus === 'PAID') {
        handledOrderRef.current = orderCode;
        onPaidRef.current(statusDtoToNotification(dto));
      } else if (
        invStatus === 'CANCELLED' ||
        invStatus === 'FAILED' ||
        gwStatus === 'CANCELLED' ||
        gwStatus === 'EXPIRED'
      ) {
        handledOrderRef.current = orderCode;
        onCancelledRef.current(statusDtoToNotification(dto));
      }
    },
    [orderCode]
  );

  const checkStatusNow = useCallback(async () => {
    if (!orderCode) return null;
    setIsChecking(true);
    try {
      const res = await paymentService.getStatus(orderCode);
      if (res?.data) {
        handleStatusResult(res.data);
        return res.data;
      }
    } catch {
      // Transient polling errors are intentionally ignored while waiting for completion
    } finally {
      setIsChecking(false);
    }
    return null;
  }, [orderCode, handleStatusResult]);

  useEffect(() => {
    if (!enabled || !orderCode) {
      setSyncState('idle');
      return;
    }

    let isDisposed = false;
    let startPromise: Promise<void> | null = null;
    setSyncState('connecting');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(getPaymentHubUrl(), {
        accessTokenFactory: () => useAuthStore.getState().accessToken || '',
      })
      .withAutomaticReconnect()
      .configureLogging({
        log(logLevel: signalR.LogLevel, message: string) {
          // Suppress unmount/remount abort errors from Next.js error overlay
          if (
            message.includes('stopped during negotiation') ||
            message.includes('stopped while negotiate') ||
            message.includes('abort')
          ) {
            return;
          }
          if (logLevel >= signalR.LogLevel.Error) {
            console.warn(`[PaymentSignalR] ${message}`);
          }
        },
      })
      .build();

    const handlePaidEvent = (payload: PaymentNotificationPayload) => {
      if (isDisposed) return;
      if (Number(payload?.orderCode) !== Number(orderCode)) return;
      if (handledOrderRef.current === orderCode) return;
      handledOrderRef.current = orderCode;
      onPaidRef.current(payload);
    };

    const handleCancelledEvent = (payload: PaymentNotificationPayload) => {
      if (isDisposed) return;
      if (payload?.orderCode && Number(payload.orderCode) !== Number(orderCode)) return;
      if (handledOrderRef.current === orderCode) return;
      handledOrderRef.current = orderCode;
      onCancelledRef.current(payload);
    };

    connection.on('PaymentSuccess', handlePaidEvent);
    connection.on('PaymentCancelled', handleCancelledEvent);

    connection.onreconnecting(() => {
      if (!isDisposed) setSyncState('reconnecting');
    });

    connection.onreconnected(async () => {
      if (isDisposed) return;
      try {
        await connection.invoke('JoinOrderGroup', String(orderCode));
        setSyncState('connected');
        await checkStatusNow();
      } catch {
        if (!isDisposed) setSyncState('polling');
      }
    });

    startPromise = connection.start();
    startPromise
      .then(async () => {
        if (isDisposed) {
          await connection.stop().catch(() => {});
          return;
        }
        try {
          await connection.invoke('JoinOrderGroup', String(orderCode));
          if (!isDisposed) setSyncState('connected');
        } catch {
          if (!isDisposed) setSyncState('polling');
        }
      })
      .catch(() => {
        if (!isDisposed) setSyncState('polling');
      });

    const pollInterval = setInterval(() => {
      if (!isDisposed && handledOrderRef.current !== orderCode) {
        checkStatusNow();
      }
    }, 3000);

    return () => {
      isDisposed = true;
      clearInterval(pollInterval);
      connection.off('PaymentSuccess', handlePaidEvent);
      connection.off('PaymentCancelled', handleCancelledEvent);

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
              await connection.invoke('LeaveOrderGroup', String(orderCode)).catch(() => {});
            }
            await connection.stop().catch(() => {});
          }
        } catch {
          // Ignore cleanup errors
        }
      };
      void safeStop();
    };
  }, [enabled, orderCode, checkStatusNow]);

  return {
    syncState,
    isChecking,
    checkStatusNow,
  };
}
