'use client';

import { useEffect, useRef } from 'react';
import * as signalR from '@microsoft/signalr';
import { useAuthStore } from '@/lib/store/authStore';
import { getPaymentHubUrl } from '@/lib/payments/paymentUtils';
import type {
  ContractSignedRealtimePayload,
  ContractSigningDisplayPayload,
} from '@/types/electronicContract';

interface UseContractSigningSyncOptions {
  memberPackageId?: string | null;
  joinCustomerDisplayGroup?: boolean;
  enabled: boolean;
  onSigningRequested?: (payload: ContractSigningDisplayPayload) => void;
  onPartiallySigned?: (payload: ContractSignedRealtimePayload) => void;
  onSigned?: (payload: ContractSignedRealtimePayload) => void;
}

export function useContractSigningSync({
  memberPackageId,
  joinCustomerDisplayGroup = false,
  enabled,
  onSigningRequested,
  onPartiallySigned,
  onSigned,
}: UseContractSigningSyncOptions) {
  const onSigningRequestedRef = useRef(onSigningRequested);
  const onPartiallySignedRef = useRef(onPartiallySigned);
  const onSignedRef = useRef(onSigned);

  useEffect(() => {
    onSigningRequestedRef.current = onSigningRequested;
  }, [onSigningRequested]);

  useEffect(() => {
    onPartiallySignedRef.current = onPartiallySigned;
  }, [onPartiallySigned]);

  useEffect(() => {
    onSignedRef.current = onSigned;
  }, [onSigned]);

  useEffect(() => {
    if (!enabled || (!memberPackageId && !joinCustomerDisplayGroup)) {
      return;
    }

    let isDisposed = false;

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
            console.warn(`[ContractSignalR] ${message}`);
          }
        },
      })
      .build();

    connection.on('ContractSigningRequested', (payload: ContractSigningDisplayPayload) => {
      if (!isDisposed) {
        onSigningRequestedRef.current?.(payload);
      }
    });

    connection.on('ContractPartiallySigned', (payload: ContractSignedRealtimePayload) => {
      if (!isDisposed) {
        onPartiallySignedRef.current?.(payload);
      }
    });

    connection.on('ContractSigned', (payload: ContractSignedRealtimePayload) => {
      if (!isDisposed) {
        onSignedRef.current?.(payload);
      }
    });

    const joinGroups = async () => {
      if (memberPackageId) {
        await connection.invoke('JoinContractGroup', memberPackageId).catch(() => {});
      }
      if (joinCustomerDisplayGroup) {
        await connection.invoke('JoinCustomerDisplayGroup').catch(() => {});
      }
    };

    connection.onreconnected(() => {
      if (!isDisposed) {
        void joinGroups();
      }
    });

    const startPromise = connection
      .start()
      .then(() => {
        if (!isDisposed) {
          return joinGroups();
        }
        return undefined;
      })
      .catch(() => undefined);

    return () => {
      isDisposed = true;
      void startPromise.finally(() => {
        if (connection.state === signalR.HubConnectionState.Connected) {
          if (memberPackageId) {
            void connection.invoke('LeaveContractGroup', memberPackageId).catch(() => {});
          }
          if (joinCustomerDisplayGroup) {
            void connection.invoke('LeaveCustomerDisplayGroup').catch(() => {});
          }
        }
        void connection.stop().catch(() => {});
      });
    };
  }, [enabled, memberPackageId, joinCustomerDisplayGroup]);
}
