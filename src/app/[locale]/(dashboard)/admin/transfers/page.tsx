'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { ContractLoopIcon, PopClipboardTextIcon } from '@/components/ui/icons';
import { Alert, Dialog, Textarea } from '@/components/ui';
import {
  extractPagedTotal,
  MemberPackageTopTabs,
  PackageTransferForm,
} from '@/components/admin/member-packages';
import { TransferTicketsTable } from '@/components/admin/member-packages/TransferTicketsTable';
import { TicketDetailSlidePanel, type TicketInfoItem } from '@/components/admin/member-packages/shared/TicketDetailSlidePanel';
import { PendingTicketPaymentDialog } from '@/components/admin/member-packages/shared/PendingTicketPaymentDialog';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { electronicContractService } from '@/lib/api';
import { useContractSigningSync } from '@/lib/hooks';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import { cn } from '@/lib/utils';
import type { TransferTicketSummaryDto } from '@/types/memberPackage';
import type { ElectronicContractSummary } from '@/types/electronicContract';

export default function TransfersPage() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const ticketIdParam = searchParams.get('ticketId');
  const initialTab = searchParams.get('tab') === 'list' || Boolean(ticketIdParam) ? 'list' : 'form';
  const initialMemberId = searchParams.get('memberId') || undefined;
  const initialPackageId = searchParams.get('packageId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(ticketIdParam || null);

  useEffect(() => {
    if (ticketIdParam) {
      setActiveTab('list');
      setSelectedTicketId(ticketIdParam);
    }
  }, [ticketIdParam]);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [isOpeningPdf, setIsOpeningPdf] = useState(false);
  const [isResendingSignLink, setIsResendingSignLink] = useState(false);
  const [resendCooldownUntilMs, setResendCooldownUntilMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const resendCooldown = Math.max(0, Math.ceil((resendCooldownUntilMs - nowMs) / 1000));

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    setResendCooldownUntilMs(0);
  }, [selectedTicketId]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const { data: ticketDetail } = useQuery({
    queryKey: ['transfer-ticket-detail', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await adminMemberPackageService.getTransferTicketDetail(selectedTicketId);
      return (res as any)?.data ?? res ?? null;
    },
    enabled: Boolean(selectedTicketId),
  });

  const { data: electronicContract, isLoading: isLoadingContract } = useQuery<ElectronicContractSummary | null>({
    queryKey: ['electronic-contract', 'TRANSFER', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await electronicContractService.getByReference('TRANSFER', selectedTicketId);
      return res.data ?? null;
    },
    enabled: Boolean(selectedTicketId),
  });

  useContractSigningSync({
    memberPackageId: selectedTicketId,
    enabled: Boolean(selectedTicketId && ticketDetail?.status === 'PENDING_SIGNATURE'),
    onPartiallySigned: () => {
      queryClient.invalidateQueries({ queryKey: ['electronic-contract', 'TRANSFER', selectedTicketId] });
      setToastMessage({ type: 'success', text: 'Một bên đã hoàn tất ký biên bản sang nhượng (1/2)!' });
    },
    onSigned: () => {
      queryClient.invalidateQueries({ queryKey: ['transfer-ticket-detail', selectedTicketId] });
      queryClient.invalidateQueries({ queryKey: ['electronic-contract', 'TRANSFER', selectedTicketId] });
      queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      setToastMessage({ type: 'success', text: 'Cả 2 bên đã hoàn tất ký số biên bản sang nhượng!' });
    },
  });

  const handleOpenPdf = async () => {
    if (!electronicContract?.id) return;
    setIsOpeningPdf(true);
    try {
      const blob = await electronicContractService.downloadAdminSignedPdf(electronicContract.id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(error) || 'Không thể mở tệp PDF biên bản sang nhượng.',
      });
    } finally {
      setIsOpeningPdf(false);
    }
  };

  const handleResendSignLink = async () => {
    if (!selectedTicketId) return;
    setIsResendingSignLink(true);
    try {
      await electronicContractService.resendSigningLinkByReference('TRANSFER', selectedTicketId);
      setResendCooldownUntilMs(Date.now() + 60_000);
      setNowMs(Date.now());
      queryClient.invalidateQueries({ queryKey: ['electronic-contract', 'TRANSFER', selectedTicketId] });
      setToastMessage({
        type: 'success',
        text:
          electronicContract?.status === 'PARTIALLY_SIGNED'
            ? 'Đã gửi lại Email mời ký cho bên chưa ký xác nhận.'
            : 'Đã gửi lại Email mời ký biên bản sang nhượng cho cả hai bên.',
      });
    } catch (error) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(error) || 'Không thể gửi lại liên kết ký lúc này.',
      });
    } finally {
      setIsResendingSignLink(false);
    }
  };

  const { data: transferStats } = useQuery({
    queryKey: ['transfer-tickets', 'top-stats'],
    queryFn: async () => {
      const [allRes, approvedRes, autoApprovedRes, pendingRes] = await Promise.all([
        adminMemberPackageService.getTransferTickets({ page: 1, pageSize: 1 }),
        adminMemberPackageService.getTransferTickets({ status: 'APPROVED', page: 1, pageSize: 1 }),
        adminMemberPackageService.getTransferTickets({ status: 'AUTO_APPROVED', page: 1, pageSize: 1 }),
        adminMemberPackageService.getTransferTickets({ status: 'PENDING_PAYMENT', page: 1, pageSize: 1 }),
      ]);
      return {
        total: extractPagedTotal(allRes),
        approved: extractPagedTotal(approvedRes) + extractPagedTotal(autoApprovedRes),
        pending: extractPagedTotal(pendingRes),
      };
    },
  });

  const handleCancelTicket = async () => {
    if (!selectedTicketId) return;
    if (!cancelReason.trim()) {
      setCancelReasonError('Vui lòng nhập lý do hủy phiếu.');
      return;
    }
    setCancelReasonError(null);
    setIsCancelling(true);
    try {
      await adminMemberPackageService.cancelTransferTicket(selectedTicketId, cancelReason.trim());
      setToastMessage({ type: 'success', text: 'Đã hủy phiếu sang nhượng thành công!' });
      setCancelConfirmOpen(false);
      setCancelReason('');
      setSelectedTicketId(null);
      await queryClient.invalidateQueries({ queryKey: ['transfer-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
    } catch (error) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(error) || 'Không thể hủy phiếu sang nhượng.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const infoItems: TicketInfoItem[] = ticketDetail
    ? [
        { label: 'Mã phiếu', value: ticketDetail.ticketCode },
        { label: 'Gói tập', value: ticketDetail.packageName },
        { label: 'Ngày chuyển', value: formatDate(ticketDetail.transferDate) },
        { label: 'Bên chuyển', value: ticketDetail.sourceMemberName },
        { label: 'Bên nhận', value: ticketDetail.targetMemberName },
        {
          label: 'HĐ mới',
          value: `${formatDate(ticketDetail.newStartDate)} → ${formatDate(ticketDetail.newEndDate)}`,
        },
        { label: 'Phí sang nhượng', value: formatVND(ticketDetail.transferFee ?? 0) },
        ...(Number(ticketDetail.trainerUpgradeFee ?? 0) > 0
          ? [{ label: 'Chênh lệch nâng PT', value: formatVND(ticketDetail.trainerUpgradeFee ?? 0) }]
          : []),
        {
          label: 'Người chịu phí',
          value: ticketDetail.feePayer === 'SENDER' ? 'Người chuyển' : 'Người nhận',
        },
        { label: 'Tổng thanh toán', value: formatVND(ticketDetail.totalAmount) },
        {
          label: 'Nhân viên thực hiện',
          value: ticketDetail.salesEmployeeName || ticketDetail.createdByName || '—',
        },
      ]
    : [];

  return (
    <div className="w-full flex-1 flex flex-col min-[1680px]:min-h-[calc(100vh-140px)] space-y-3.5 min-[1680px]:space-y-5">
      {toastMessage && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[150] max-w-[calc(100vw-24px)] sm:max-w-[500px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toastMessage.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToastMessage(null)}
            className="w-auto min-w-[260px] max-w-[calc(100vw-24px)] sm:max-w-[500px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
          >
            <p className="text-[13px] font-normal !font-normal text-[#202939] leading-snug">
              {toastMessage.text}
            </p>
          </Alert>
        </div>
      )}

      <MemberPackageTopTabs
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab as 'form' | 'list')}
        tabs={[
          { key: 'form', title: 'Tạo phiếu sang nhượng', icon: ContractLoopIcon },
          { key: 'list', title: 'Danh sách phiếu sang nhượng', icon: PopClipboardTextIcon },
        ]}
        stats={[
          { label: 'Tổng phiếu', value: transferStats?.total ?? '—', tone: 'primary' },
          { label: 'Đã duyệt', value: transferStats?.approved ?? '—', tone: 'success' },
          { label: 'Chờ thanh toán', value: transferStats?.pending ?? '—', tone: 'warning' },
        ]}
      />

      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <PackageTransferForm
            preselectedMemberId={initialMemberId}
            preselectedPackageId={initialPackageId}
            onSuccess={() => {
              setToastMessage({ type: 'success', text: 'Tạo và thanh toán phiếu sang nhượng thành công!' });
              setActiveTab('list');
            }}
            onPendingPaymentClose={() => {
              setToastMessage({
                type: 'success',
                text: 'Phiếu sang nhượng đã được lưu. Bạn có thể gửi lại link ký hoặc thanh toán trong danh sách phiếu.',
              });
              setActiveTab('list');
            }}
          />
        ) : (
          <TransferTicketsTable
            onSelectTicket={(ticket: TransferTicketSummaryDto) => setSelectedTicketId(ticket.id)}
          />
        )}
      </div>

      <TicketDetailSlidePanel
        open={Boolean(selectedTicketId)}
        onClose={() => setSelectedTicketId(null)}
        title="Chi tiết phiếu sang nhượng"
        ticketCode={ticketDetail?.ticketCode ?? ''}
        statusLabel={
          ticketDetail?.status === 'PENDING_SIGNATURE'
            ? 'Chờ ký'
            : ticketDetail?.status === 'CANCELLED'
              ? 'Đã hủy'
              : ticketDetail?.status === 'PENDING_PAYMENT'
                ? 'Chờ thanh toán'
                : 'Đã duyệt'
        }
        statusVariant={
          ticketDetail?.status === 'PENDING_SIGNATURE'
            ? 'planning'
            : ticketDetail?.status === 'CANCELLED'
              ? 'danger'
              : ticketDetail?.status === 'PENDING_PAYMENT'
                ? 'warning'
                : 'success'
        }
        infoItems={infoItems}
        impact={ticketDetail?.contractImpact ?? ticketDetail?.impact}
        invoices={ticketDetail?.invoices ?? []}
        electronicContract={electronicContract}
        isLoadingContract={isLoadingContract}
        canSignContract={ticketDetail?.status === 'PENDING_SIGNATURE'}
        signButtonLabel={
          electronicContract?.status === 'PARTIALLY_SIGNED' ? 'Gửi lại bên chưa ký' : 'Gửi link ký'
        }
        isResendingSignLink={isResendingSignLink}
        resendSignCooldown={resendCooldown}
        onSignContract={handleResendSignLink}
        isOpeningPdf={isOpeningPdf}
        onOpenPdf={handleOpenPdf}
        canEdit={false}
        canPayRemaining={Boolean(
          ticketDetail &&
            ticketDetail.status === 'PENDING_PAYMENT' &&
            Number(ticketDetail.totalAmount ?? 0) > 0
        )}
        payButtonLabel="Thanh toán"
        onPayRemaining={() => setPayDialogOpen(true)}
        canCancel={Boolean(ticketDetail && ticketDetail.status !== 'CANCELLED')}
        onCancel={() => {
          setCancelReason('');
          setCancelReasonError(null);
          setCancelConfirmOpen(true);
        }}
      />

      {cancelConfirmOpen && ticketDetail && (
        <Dialog
          isOpen={cancelConfirmOpen}
          onClose={() => !isCancelling && setCancelConfirmOpen(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[460px] w-full p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[16px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-[18px] font-bold text-[#011010] leading-tight">
                Xác nhận hủy phiếu sang nhượng
              </h3>
              <p className="text-[13px] text-[#64748B] mt-1">
                Phiếu {ticketDetail.ticketCode} — {ticketDetail.sourceMemberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCancelConfirmOpen(false)}
              disabled={isCancelling}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-6 space-y-1.5">
            <label className="text-[13px] font-medium text-[#2F3D50] block">
              Lý do hủy phiếu <span className="text-[#EE0033]">*</span>
            </label>
            <Textarea
              value={cancelReason}
              onChange={(e) => {
                setCancelReason(e.target.value);
                if (cancelReasonError) setCancelReasonError(null);
              }}
              placeholder="Nhập lý do hủy phiếu sang nhượng..."
              rows={3}
              className={cn(
                'transition-colors',
                cancelReasonError
                  ? 'bg-[#FFF5F5] border-[#EE464C] focus:border-[#EE464C]'
                  : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#064343]'
              )}
            />
            {cancelReasonError && (
              <p className="text-[12px] text-[#EE464C] leading-none pt-1">{cancelReasonError}</p>
            )}
          </div>

          <div className="min-h-[72px] py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-end gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setCancelConfirmOpen(false)}
              disabled={isCancelling}
              className="h-[40px] px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[13px] font-medium text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isCancelling}
              onClick={handleCancelTicket}
              className="h-[40px] px-5 bg-[#EE464C] hover:bg-[#dc353b] rounded-[10px] text-[13px] font-medium text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isCancelling ? 'Đang xử lý...' : 'Xác nhận hủy phiếu'}
            </button>
          </div>
        </Dialog>
      )}

      {ticketDetail && (
        <PendingTicketPaymentDialog
          open={payDialogOpen}
          onOpenChange={setPayDialogOpen}
          ticketType="TRANSFER"
          ticketId={ticketDetail.id}
          ticketCode={ticketDetail.ticketCode}
          title="Thanh toán phiếu sang nhượng"
          subtitle={`Phiếu ${ticketDetail.ticketCode} — ${ticketDetail.sourceMemberName} → ${ticketDetail.targetMemberName}`}
          totalAmount={Number(ticketDetail.totalAmount ?? 0)}
          onSuccess={(msg) => {
            setToastMessage({ type: 'success', text: msg });
            setSelectedTicketId(null);
          }}
          onDeferClose={(msg) => {
            setToastMessage({ type: 'success', text: msg });
          }}
          onError={(msg) => setToastMessage({ type: 'error', text: msg })}
        />
      )}
    </div>
  );
}
