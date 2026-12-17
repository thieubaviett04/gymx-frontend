'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@/i18n/routing';
import { useContractSigningSync, useRoleBasePath } from '@/lib/hooks';
import { X } from 'lucide-react';
import { ContractReloadIcon, PopClipboardTextIcon } from '@/components/ui/icons';
import { Alert, Dialog, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  extractPagedTotal,
  MemberPackageDetailSlidePanel,
  MemberPackageTopTabs,
  PackageRenewForm,
  RenewalTicketsTable,
} from '@/components/admin/member-packages';
import { TicketDetailSlidePanel } from '@/components/admin/member-packages/shared/TicketDetailSlidePanel';
import { PendingTicketPaymentDialog } from '@/components/admin/member-packages/shared/PendingTicketPaymentDialog';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { electronicContractService } from '@/lib/api';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { AdminMemberPackageSummaryDto } from '@/types/memberPackage';
import type { ElectronicContractSummary } from '@/types/electronicContract';

export default function RenewalsPage() {
  const router = useRouter();
  const { basePath } = useRoleBasePath();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const tabParam = searchParams.get('tab');
  const ticketIdParam = searchParams.get('ticketId');
  const initialTab: 'form' | 'list' = tabParam === 'list' || Boolean(ticketIdParam) ? 'list' : 'form';
  const initialMemberId = searchParams.get('memberId') || undefined;
  const initialPackageId = searchParams.get('packageId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [memberId, setMemberId] = useState<string | undefined>(initialMemberId);
  const [packageId, setPackageId] = useState<string | undefined>(initialPackageId);
  const [selectedDetailPackageId, setSelectedDetailPackageId] = useState<string | null>(null);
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
    queryKey: ['admin-renewal-ticket-detail', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await adminMemberPackageService.getRenewalTicketDetail(selectedTicketId);
      return (res as any)?.data ?? res;
    },
    enabled: Boolean(selectedTicketId),
  });

  const { data: electronicContract, isLoading: isLoadingContract } = useQuery<ElectronicContractSummary | null>({
    queryKey: ['electronic-contract', 'RENEWAL', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await electronicContractService.getByReference('RENEWAL', selectedTicketId);
      return res.data ?? null;
    },
    enabled: Boolean(selectedTicketId),
  });

  useContractSigningSync({
    memberPackageId: selectedTicketId,
    enabled: Boolean(selectedTicketId && ticketDetail?.status === 'PENDING_SIGNATURE'),
    onSigned: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-renewal-ticket-detail', selectedTicketId] });
      queryClient.invalidateQueries({ queryKey: ['electronic-contract', 'RENEWAL', selectedTicketId] });
      queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      setToastMessage({ type: 'success', text: 'Hội viên đã hoàn tất ký số phụ lục gia hạn!' });
    },
  });

  const handleOpenPdf = async () => {
    if (!electronicContract?.id) return;
    setIsOpeningPdf(true);
    try {
      const blob = await electronicContractService.downloadAdminSignedPdf(electronicContract.id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(err) || 'Không thể mở tệp PDF phụ lục gia hạn.',
      });
    } finally {
      setIsOpeningPdf(false);
    }
  };

  const handleResendSignLink = async () => {
    if (!selectedTicketId) return;
    setIsResendingSignLink(true);
    try {
      await electronicContractService.resendSigningLinkByReference('RENEWAL', selectedTicketId);
      setResendCooldownUntilMs(Date.now() + 60_000);
      setNowMs(Date.now());
      queryClient.invalidateQueries({ queryKey: ['electronic-contract', 'RENEWAL', selectedTicketId] });
      setToastMessage({ type: 'success', text: 'Đã gửi lại Email mời ký phụ lục gia hạn cho hội viên.' });
      setSelectedTicketId(null);
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(err) || 'Không thể gửi lại liên kết ký lúc này.',
      });
    } finally {
      setIsResendingSignLink(false);
    }
  };

  const { data: renewalStats } = useQuery({
    queryKey: ['admin-renewal-tickets', 'top-stats'],
    queryFn: async () => {
      const [allRes, activeRes, pendingRes] = await Promise.all([
        adminMemberPackageService.getRenewalTickets({ page: 1, pageSize: 1 }),
        adminMemberPackageService.getRenewalTickets({ status: 'ACTIVE', page: 1, pageSize: 1 }),
        adminMemberPackageService.getRenewalTickets({ status: 'PENDING_PAYMENT', page: 1, pageSize: 1 }),
      ]);
      return {
        total: extractPagedTotal(allRes),
        active: extractPagedTotal(activeRes),
        pending: extractPagedTotal(pendingRes),
      };
    },
  });

  const handleQuickAction = (
    action: string,
    pkg: AdminMemberPackageSummaryDto
  ) => {
    if (action === 'renew') {
      setMemberId(pkg.memberId);
      setPackageId(pkg.id);
      setActiveTab('form');
    } else if (action === 'freeze') {
      router.push(`${basePath}/freezes?memberId=${pkg.memberId}&packageId=${pkg.id}`);
    } else if (action === 'transfer') {
      router.push(`${basePath}/transfers?memberId=${pkg.memberId}&packageId=${pkg.id}`);
    }
  };

  const handleCancelTicket = async () => {
    if (!ticketDetail) return;
    if (!cancelReason.trim()) {
      setCancelReasonError('Vui lòng nhập lý do hủy phiếu.');
      return;
    }
    setCancelReasonError(null);
    setIsCancelling(true);
    try {
      await adminMemberPackageService.cancelRenewalTicket(ticketDetail.id, cancelReason.trim());
      setToastMessage({ type: 'success', text: 'Đã hủy phiếu gia hạn thành công!' });
      setCancelConfirmOpen(false);
      setCancelReason('');
      setSelectedTicketId(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-renewal-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(err) || 'Không thể hủy phiếu gia hạn.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col min-[1680px]:min-h-[calc(100vh-140px)] space-y-3.5 min-[1680px]:space-y-5">
      {toastMessage && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[220] max-w-[calc(100vw-24px)] sm:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toastMessage.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToastMessage(null)}
            className="w-auto min-w-[260px] max-w-[calc(100vw-24px)] sm:max-w-[560px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white"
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
          { key: 'form', title: 'Tạo phiếu gia hạn', icon: ContractReloadIcon },
          { key: 'list', title: 'Danh sách phiếu gia hạn', icon: PopClipboardTextIcon },
        ]}
        stats={[
          { label: 'Tổng phiếu', value: renewalStats?.total ?? '—', tone: 'primary' },
          { label: 'Đang hiệu lực', value: renewalStats?.active ?? '—', tone: 'success' },
          { label: 'Chờ thanh toán', value: renewalStats?.pending ?? '—', tone: 'warning' },
        ]}
      />

      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' && (
          <PackageRenewForm
            preselectedMemberId={memberId}
            preselectedPackageId={packageId}
            onSuccess={() => {
              setToastMessage({ type: 'success', text: 'Tạo và thanh toán phiếu gia hạn thành công!' });
              setActiveTab('list');
            }}
            onPendingPaymentClose={() => {
              setToastMessage({
                type: 'success',
                text: 'Phiếu gia hạn đã được lưu. Bạn có thể gửi lại link ký hoặc thanh toán trong danh sách phiếu.',
              });
              setActiveTab('list');
            }}
          />
        )}

        {activeTab === 'list' && (
          <RenewalTicketsTable
            onSelectTicket={(ticket) => setSelectedTicketId(ticket.id)}
          />
        )}
      </div>

      <MemberPackageDetailSlidePanel
        packageId={selectedDetailPackageId}
        isOpen={Boolean(selectedDetailPackageId)}
        onClose={() => setSelectedDetailPackageId(null)}
        onNavigateAction={handleQuickAction}
      />

      {ticketDetail && (
        <TicketDetailSlidePanel
          open={Boolean(selectedTicketId)}
          onClose={() => setSelectedTicketId(null)}
          title="Chi tiết phiếu gia hạn"
          ticketCode={ticketDetail.ticketCode}
          statusLabel={
            ticketDetail.status === 'PENDING_SIGNATURE'
              ? 'Chờ ký'
              : ticketDetail.status === 'ACTIVE'
              ? 'Hiệu lực'
              : ticketDetail.status === 'SCHEDULED'
              ? 'Lên lịch'
              : ticketDetail.status === 'PENDING_PAYMENT'
              ? 'Chờ thanh toán'
              : ticketDetail.status === 'INACTIVE'
              ? 'Ngừng hiệu lực'
              : ticketDetail.status === 'CANCELLED'
              ? 'Đã hủy'
              : ticketDetail.status
          }
          statusVariant={
            ticketDetail.status === 'PENDING_SIGNATURE'
              ? 'planning'
              : ticketDetail.status === 'ACTIVE'
              ? 'success'
              : ticketDetail.status === 'SCHEDULED'
              ? 'processing'
              : ticketDetail.status === 'CANCELLED'
              ? 'danger'
              : 'warning'
          }
          infoItems={[
            { label: 'Mã phiếu', value: ticketDetail.ticketCode || '—', isHighlight: true },
            { label: 'Mã hợp đồng', value: ticketDetail.contractNumber || '—', isHighlight: true },
            { label: 'Hội viên', value: ticketDetail.memberName },
            { label: 'Gói tập', value: ticketDetail.packageName },
            { label: 'Hạn cũ', value: formatDate(ticketDetail.previousEndDate) },
            { label: 'Hạn mới', value: formatDate(ticketDetail.newEndDate), isHighlight: true },
            { label: 'Tổng thanh toán', value: formatVND(ticketDetail.totalAmount), isHighlight: true },
            { label: 'Đã thanh toán', value: formatVND(ticketDetail.paidAmount) },
            { label: 'Còn nợ', value: formatVND(ticketDetail.remainingDebt) },
            { label: 'Ngày gia hạn', value: formatDate(ticketDetail.extensionDate) },
            {
              label: 'Nhân viên thực hiện',
              value: ticketDetail.salesEmployeeName || ticketDetail.createdByName || '—',
            },
            ...(ticketDetail.note ? [{ label: 'Ghi chú', value: ticketDetail.note, fullWidth: true }] : []),
          ]}
          impact={
            ticketDetail.contractImpact ??
            ticketDetail.impact ?? {
              previousEndDate: ticketDetail.previousEndDate,
              newEndDate: ticketDetail.newEndDate,
              extensionDays: ticketDetail.extensionDays,
              additionalSessions: ticketDetail.additionalSessions,
            }
          }
          invoices={(ticketDetail.invoices || []).map((inv: NonNullable<typeof ticketDetail.invoices>[number]) => ({
            ...inv,
            amount: inv.amount && inv.amount > 0 ? inv.amount : ticketDetail.paidAmount || ticketDetail.totalAmount || 0,
          }))}
          electronicContract={electronicContract}
          isLoadingContract={isLoadingContract}
          canSignContract={ticketDetail.status === 'PENDING_SIGNATURE'}
          signButtonLabel="Ký phụ lục"
          isResendingSignLink={isResendingSignLink}
          resendSignCooldown={resendCooldown}
          onSignContract={handleResendSignLink}
          isOpeningPdf={isOpeningPdf}
          onOpenPdf={handleOpenPdf}
          canPayRemaining={
            ticketDetail.status === 'PENDING_PAYMENT' && Number(ticketDetail.totalAmount ?? 0) > 0
          }
          payButtonLabel="Thanh toán"
          onPayRemaining={() => setPayDialogOpen(true)}
          canCancel={
            ticketDetail.status === 'PENDING_SIGNATURE' ||
            ticketDetail.status === 'ACTIVE' ||
            ticketDetail.status === 'SCHEDULED' ||
            ticketDetail.status === 'PENDING_PAYMENT'
          }
          onCancel={() => {
            setCancelReason('');
            setCancelReasonError(null);
            setCancelConfirmOpen(true);
          }}
        />
      )}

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
                Xác nhận hủy phiếu gia hạn
              </h3>
              <p className="text-[13px] text-[#64748B] mt-1">
                Phiếu {ticketDetail.ticketCode} — {ticketDetail.memberName}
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
              placeholder="Nhập lý do hủy phiếu gia hạn..."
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
          ticketType="RENEWAL"
          ticketId={ticketDetail.id}
          ticketCode={ticketDetail.ticketCode}
          title="Thanh toán phiếu gia hạn"
          subtitle={`Phiếu ${ticketDetail.ticketCode} — ${ticketDetail.memberName}`}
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
