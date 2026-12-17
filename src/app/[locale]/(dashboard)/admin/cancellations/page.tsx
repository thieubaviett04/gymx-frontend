'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PopClipboardTextIcon, PopFileMinusIcon } from '@/components/ui/icons';
import { Alert, ConfirmDialog } from '@/components/ui';
import { extractPagedTotal, MemberPackageTopTabs } from '@/components/admin/member-packages';
import { PackageCancellationForm } from '@/components/admin/member-packages/PackageCancellationForm';
import { CancellationTicketsTable } from '@/components/admin/member-packages/CancellationTicketsTable';
import { TicketDetailSlidePanel, type TicketInfoItem } from '@/components/admin/member-packages/shared/TicketDetailSlidePanel';
import { PendingTicketPaymentDialog } from '@/components/admin/member-packages/shared/PendingTicketPaymentDialog';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { CancellationTicketSummaryDto } from '@/types/memberPackage';

export default function CancellationsPage() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'list' ? 'list' : 'form';
  const initialPackageId = searchParams.get('packageId') || undefined;

  const [activeTab, setActiveTab] = useState<'form' | 'list'>(initialTab);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const { data: ticketDetail } = useQuery({
    queryKey: ['cancellation-ticket-detail', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await adminMemberPackageService.getCancellationTicketDetail(selectedTicketId);
      return (res as any)?.data ?? res ?? null;
    },
    enabled: Boolean(selectedTicketId),
  });

  const { data: cancellationStats } = useQuery({
    queryKey: ['cancellation-tickets', 'top-stats'],
    queryFn: async () => {
      const [allRes, activeRes, pendingRes, revokedRes] = await Promise.all([
        adminMemberPackageService.getCancellationTickets({ page: 1, pageSize: 1 }),
        adminMemberPackageService.getCancellationTickets({ status: 'ACTIVE', page: 1, pageSize: 1 }),
        adminMemberPackageService.getCancellationTickets({ status: 'PENDING_PAYMENT', page: 1, pageSize: 1 }),
        adminMemberPackageService.getCancellationTickets({ status: 'REVOKED', page: 1, pageSize: 1 }),
      ]);
      return {
        total: extractPagedTotal(allRes),
        active: extractPagedTotal(activeRes),
        pending: extractPagedTotal(pendingRes),
        revoked: extractPagedTotal(revokedRes),
      };
    },
  });

  const handleRevokeTicket = async () => {
    if (!selectedTicketId) return;
    try {
      await adminMemberPackageService.revokeCancellationTicket(
        selectedTicketId,
        'Thu hồi phiếu hủy khôi phục hợp đồng'
      );
      setToastMessage({ type: 'success', text: 'Thu hồi phiếu hủy thành công!' });
      setSelectedTicketId(null);
      await queryClient.invalidateQueries({ queryKey: ['cancellation-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
    } catch (error) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(error) || 'Không thể thu hồi phiếu hủy.',
      });
    }
  };

  const handleDeleteTicket = async () => {
    if (!ticketDetail) return;
    setIsDeleting(true);
    try {
      await adminMemberPackageService.deleteCancellationTicket(ticketDetail.id);
      setToastMessage({ type: 'success', text: 'Đã xóa phiếu hủy thành công!' });
      setDeleteConfirmOpen(false);
      setSelectedTicketId(null);
      await queryClient.invalidateQueries({ queryKey: ['cancellation-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
    } catch (error) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(error) || 'Không thể xóa phiếu hủy.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const infoItems: TicketInfoItem[] = ticketDetail
    ? [
        { label: 'Mã phiếu', value: ticketDetail.ticketCode, isHighlight: true },
        {
          label: 'Mã hợp đồng',
          value: ticketDetail.contractNumber || ticketDetail.memberPackageId.slice(0, 8),
          isHighlight: true,
        },
        { label: 'Hội viên', value: ticketDetail.memberName },
        { label: 'Gói tập', value: ticketDetail.packageName },
        { label: 'Tổng đã thu', value: formatVND(ticketDetail.totalPaidSnapshot) },
        { label: 'Phí hủy', value: formatVND(ticketDetail.cancelFee), isHighlight: true },
        ...((ticketDetail.netCollectableFee ?? 0) > 0
          ? [{ label: 'Phí hủy cần thu thêm', value: formatVND(ticketDetail.netCollectableFee), isHighlight: true }]
          : []),
        { label: 'Số tiền hoàn', value: formatVND(ticketDetail.refundAmount), isHighlight: (ticketDetail.refundAmount ?? 0) > 0 },
        { label: 'Ngày hủy', value: formatDate(ticketDetail.cancelDate) },
        {
          label: 'Nhân viên thực hiện',
          value: ticketDetail.salesEmployeeName || ticketDetail.createdByName || '—',
        },
        { label: 'Lý do hủy', value: ticketDetail.reason || '—', fullWidth: true },
        ...(ticketDetail.note ? [{ label: 'Ghi chú', value: ticketDetail.note, fullWidth: true }] : []),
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
          { key: 'form', title: 'Tạo phiếu hủy gói', icon: PopFileMinusIcon },
          { key: 'list', title: 'Danh sách phiếu hủy gói', icon: PopClipboardTextIcon },
        ]}
        stats={[
          { label: 'Tổng phiếu hủy', value: cancellationStats?.total ?? '—', tone: 'primary' },
          { label: 'Chờ thanh toán', value: cancellationStats?.pending ?? '—', tone: 'warning' },
          { label: 'Còn hiệu lực', value: cancellationStats?.active ?? '—', tone: 'danger' },
          { label: 'Đã thu hồi', value: cancellationStats?.revoked ?? '—', tone: 'default' },
        ]}
      />

      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <PackageCancellationForm
            preselectedPackageId={initialPackageId}
            onSuccess={() => {
              setToastMessage({ type: 'success', text: 'Tạo phiếu hủy hợp đồng thành công!' });
              setActiveTab('list');
            }}
            onPendingPaymentClose={() => {
              setToastMessage({ type: 'success', text: 'Phiếu hủy đang chờ thanh toán phí hủy.' });
              setActiveTab('list');
            }}
          />
        ) : (
          <CancellationTicketsTable
            onSelectTicket={(ticket: CancellationTicketSummaryDto) => setSelectedTicketId(ticket.id)}
          />
        )}
      </div>

      <TicketDetailSlidePanel
        open={Boolean(selectedTicketId)}
        onClose={() => setSelectedTicketId(null)}
        title="Chi tiết phiếu hủy hợp đồng"
        ticketCode={ticketDetail?.ticketCode ?? ''}
        statusLabel={
          ticketDetail?.status === 'PENDING_PAYMENT'
            ? 'Chờ thanh toán'
            : ticketDetail?.status === 'REVOKED'
              ? 'Đã thu hồi'
              : 'Còn hiệu lực'
        }
        statusVariant={
          ticketDetail?.status === 'PENDING_PAYMENT'
            ? 'warning'
            : ticketDetail?.status === 'REVOKED'
              ? 'danger'
              : 'success'
        }
        infoItems={infoItems}
        impact={ticketDetail?.contractImpact ?? ticketDetail?.impact}
        invoices={ticketDetail?.invoices ?? []}
        canPayRemaining={Boolean(
          ticketDetail &&
            ticketDetail.status === 'PENDING_PAYMENT' &&
            (ticketDetail.netCollectableFee ?? 0) > 0
        )}
        payButtonLabel="Thanh toán"
        onPayRemaining={() => setPayDialogOpen(true)}
        canRevoke={Boolean(
          ticketDetail && (ticketDetail.status === 'ACTIVE' || ticketDetail.status === 'PENDING_PAYMENT')
        )}
        onRevoke={handleRevokeTicket}
        canDelete={Boolean(ticketDetail && ticketDetail.status === 'REVOKED')}
        onDelete={() => setDeleteConfirmOpen(true)}
      />

      {payDialogOpen && ticketDetail && (
        <PendingTicketPaymentDialog
          open={payDialogOpen}
          onOpenChange={setPayDialogOpen}
          ticketType="CANCELLATION"
          ticketId={ticketDetail.id}
          ticketCode={ticketDetail.ticketCode}
          title="Thanh toán phí hủy hợp đồng"
          subtitle="Hoàn tất thanh toán phí hủy bổ sung để thực hiện hủy hợp đồng"
          summaryItems={[
            { label: 'Mã phiếu', value: ticketDetail.ticketCode },
            { label: 'Hội viên', value: ticketDetail.memberName },
            { label: 'Hợp đồng', value: ticketDetail.contractNumber || ticketDetail.packageName },
            { label: 'Phí hủy cần thu thêm', value: formatVND(ticketDetail.netCollectableFee ?? 0), highlight: true },
          ]}
          totalAmount={ticketDetail.netCollectableFee ?? 0}
          onSuccess={(msg) => {
            setToastMessage({ type: 'success', text: msg });
            setSelectedTicketId(null);
          }}
          onDeferClose={(msg) => {
            setToastMessage({ type: 'success', text: msg });
          }}
          onError={(msg) => {
            setToastMessage({ type: 'error', text: msg });
          }}
        />
      )}

      {deleteConfirmOpen && ticketDetail && (
        <ConfirmDialog
          isOpen={deleteConfirmOpen}
          onClose={() => !isDeleting && setDeleteConfirmOpen(false)}
          onConfirm={handleDeleteTicket}
          title="Xác nhận xóa phiếu hủy"
          description={`Bạn có chắc chắn muốn xóa phiếu hủy ${ticketDetail.ticketCode}? Phiếu sẽ bị xóa khỏi danh sách.`}
          confirmText={isDeleting ? 'Đang xóa...' : 'Xóa phiếu'}
          cancelText="Hủy"
          type="danger"
          state="delete"
          isLoading={isDeleting}
        />
      )}
    </div>
  );
}
