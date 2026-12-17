'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { adminPosService } from '@/lib/api';
import { showFlashToast } from '@/lib/payments';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { PaymentGatewayInfo } from '@/types/payment';
import { OperationPaymentDialog, type OperationSummaryItem } from './OperationPaymentDialog';

interface PendingTicketPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticketType: 'RENEWAL' | 'FREEZE' | 'TRANSFER' | 'CANCELLATION' | 'DAY_TICKET';
  ticketId: string;
  ticketCode: string;
  title: string;
  subtitle?: string;
  summaryItems?: OperationSummaryItem[];
  totalAmount: number;
  onSuccess?: (message: string) => void;
  onDeferClose?: (message: string) => void;
  onError?: (message: string) => void;
}

export function PendingTicketPaymentDialog({
  open,
  onOpenChange,
  ticketType,
  ticketId,
  ticketCode,
  title,
  subtitle,
  summaryItems = [],
  totalAmount,
  onSuccess,
  onDeferClose,
  onError,
}: PendingTicketPaymentDialogProps) {
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentGatewayInfo | null>(null);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-renewal-ticket-detail', ticketId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-freeze-ticket-detail', ticketId] }),
      queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['transfer-ticket-detail', ticketId] }),
      queryClient.invalidateQueries({ queryKey: ['cancellation-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['cancellation-ticket-detail', ticketId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail'] }),
      queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] }),
      queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-pos-ticket-detail', ticketId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] }),
    ]);
  };

  const targetLabel = ticketType === 'DAY_TICKET' ? `vé ${ticketCode}` : `phiếu ${ticketCode}`;

  const handleConfirm = async (paymentMethod: 'CASH' | 'VIETQR', paidAmount?: number) => {
    setIsSubmitting(true);
    try {
      const payload = { paymentMethod, paidAmount: paidAmount ?? totalAmount };
      const res =
        ticketType === 'DAY_TICKET'
          ? await adminPosService.payTicket(ticketId, paymentMethod)
          : ticketType === 'RENEWAL'
          ? await adminMemberPackageService.payRenewalTicket(ticketId, payload)
          : ticketType === 'FREEZE'
          ? await adminMemberPackageService.payFreezeTicket(ticketId, payload)
          : ticketType === 'CANCELLATION'
          ? await adminMemberPackageService.payCancellationTicket(ticketId, payload)
          : await adminMemberPackageService.payTransferTicket(ticketId, payload);

      const data = ((res as unknown as Record<string, unknown>)?.data ?? res) as
        | { paymentInfo?: PaymentGatewayInfo | null }
        | undefined;
      const gatewayInfo = data?.paymentInfo;

      if (paymentMethod === 'VIETQR' && gatewayInfo && (gatewayInfo.qrCode || gatewayInfo.orderCode)) {
        setPaymentData(gatewayInfo);
        await invalidateAll();
        return;
      }

      await invalidateAll();
      setPaymentData(null);
      onOpenChange(false);
      const msg = `Đã thanh toán và kích hoạt ${targetLabel}!`;
      if (onSuccess) onSuccess(msg);
      else showFlashToast('success', msg);
    } catch (err) {
      await invalidateAll();
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        setPaymentData(null);
        onOpenChange(false);
      }
      const errMsg = getErrorMessage(err) || `Không thể khởi tạo thanh toán cho ${targetLabel}.`;
      if (onError) onError(errMsg);
      else showFlashToast('error', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <OperationPaymentDialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setPaymentData(null);
        onOpenChange(nextOpen);
      }}
      title={title}
      subtitle={subtitle}
      summaryItems={summaryItems}
      totalAmount={totalAmount}
      isSubmitting={isSubmitting}
      initialStep="payment"
      paymentData={paymentData}
      onConfirm={handleConfirm}
      onResetPaymentData={() => setPaymentData(null)}
      onPaymentSuccess={async () => {
        await invalidateAll();
        setPaymentData(null);
        onOpenChange(false);
        const msg = `Đã thanh toán và kích hoạt ${targetLabel}!`;
        if (onSuccess) onSuccess(msg);
        else showFlashToast('success', msg);
      }}
      onDeferClose={async () => {
        await invalidateAll();
        setPaymentData(null);
        onOpenChange(false);
        const msg =
          ticketType === 'DAY_TICKET'
            ? `Vé ${ticketCode} đang chờ thanh toán.`
            : `Phiếu ${ticketCode} đang chờ thanh toán.`;
        if (onDeferClose) onDeferClose(msg);
        else showFlashToast('success', msg);
      }}
    />
  );
}

export default PendingTicketPaymentDialog;
