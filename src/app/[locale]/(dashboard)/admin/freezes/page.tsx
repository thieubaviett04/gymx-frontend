'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { ContractPauseIcon, PopClipboardTextIcon } from '@/components/ui/icons';
import { Alert, ConfirmDialog, DatePicker, Dialog, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import {
  extractPagedTotal,
  FreezeTicketsTable,
  MemberPackageTopTabs,
  PackageFreezeForm,
} from '@/components/admin/member-packages';
import { TicketDetailSlidePanel } from '@/components/admin/member-packages/shared/TicketDetailSlidePanel';
import { PendingTicketPaymentDialog } from '@/components/admin/member-packages/shared/PendingTicketPaymentDialog';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { FreezeTicketSummaryDto } from '@/types/memberPackage';

const getTodayLocalStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function FreezesPage() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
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
  const [reinstateConfirmOpen, setReinstateConfirmOpen] = useState(false);
  const [reinstateDate, setReinstateDate] = useState(getTodayLocalStr);
  const [isReinstating, setIsReinstating] = useState(false);
  const [reinstateDateError, setReinstateDateError] = useState<string | null>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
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
    queryKey: ['admin-freeze-ticket-detail', selectedTicketId],
    queryFn: async () => {
      if (!selectedTicketId) return null;
      const res = await adminMemberPackageService.getFreezeTicketDetail(selectedTicketId);
      return (res as any)?.data ?? res;
    },
    enabled: Boolean(selectedTicketId),
  });

  const { data: freezeStats } = useQuery({
    queryKey: ['admin-freeze-tickets', 'top-stats'],
    queryFn: async () => {
      const [allRes, activeRes, pendingRes] = await Promise.all([
        adminMemberPackageService.getFreezeTickets({ page: 1, pageSize: 1 }),
        adminMemberPackageService.getFreezeTickets({ status: 'ACTIVE', page: 1, pageSize: 1 }),
        adminMemberPackageService.getFreezeTickets({ status: 'PENDING_PAYMENT', page: 1, pageSize: 1 }),
      ]);
      return {
        total: extractPagedTotal(allRes),
        active: extractPagedTotal(activeRes),
        pending: extractPagedTotal(pendingRes),
      };
    },
  });

  const handleReinstate = async (ticket: FreezeTicketSummaryDto): Promise<boolean> => {
    if (!reinstateDate) {
      setReinstateDateError('Vui lòng chọn ngày mở bảo lưu.');
      return false;
    }
    if (ticket.freezeStartDate && reinstateDate < ticket.freezeStartDate.slice(0, 10)) {
      setReinstateDateError('Ngày mở bảo lưu không được trước ngày bắt đầu bảo lưu.');
      return false;
    }
    if (ticket.resumeDate && reinstateDate > ticket.resumeDate.slice(0, 10)) {
      setReinstateDateError('Ngày mở bảo lưu không được vượt quá ngày tập lại dự kiến.');
      return false;
    }
    setReinstateDateError(null);
    try {
      await adminMemberPackageService.reinstatePackage(
        ticket.memberId,
        ticket.memberPackageId,
        reinstateDate
      );
      setToastMessage({
        type: 'success',
        text: 'Mở bảo lưu hợp đồng thành công!',
      });
      setSelectedTicketId(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-ticket-detail', selectedTicketId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      await queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] });
      return true;
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(err) || 'Không thể mở bảo lưu. Vui lòng thử lại.',
      });
      return false;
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
      await adminMemberPackageService.cancelFreezeTicket(
        ticketDetail.id,
        cancelReason.trim()
      );
      setToastMessage({ type: 'success', text: 'Đã hủy phiếu bảo lưu thành công!' });
      setCancelConfirmOpen(false);
      setCancelReason('');
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-ticket-detail', selectedTicketId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      await queryClient.invalidateQueries({ queryKey: ['contract-slide-panel-search'] });
      await queryClient.invalidateQueries({ queryKey: ['member-package-detail-freeze-count'] });
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(err) || 'Không thể hủy phiếu bảo lưu.',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDeleteTicket = async () => {
    if (!ticketDetail) return;
    setIsDeleting(true);
    try {
      await adminMemberPackageService.deleteFreezeTicket(ticketDetail.id);
      setToastMessage({ type: 'success', text: 'Đã xóa phiếu bảo lưu thành công!' });
      setDeleteConfirmOpen(false);
      setSelectedTicketId(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-freeze-tickets'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    } catch (err) {
      setToastMessage({
        type: 'error',
        text: getErrorMessage(err) || 'Không thể xóa phiếu bảo lưu.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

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
          { key: 'form', title: 'Tạo phiếu bảo lưu', icon: ContractPauseIcon },
          { key: 'list', title: 'Danh sách phiếu bảo lưu', icon: PopClipboardTextIcon },
        ]}
        stats={[
          { label: 'Tổng phiếu', value: freezeStats?.total ?? '—', tone: 'primary' },
          { label: 'Đang bảo lưu', value: freezeStats?.active ?? '—', tone: 'success' },
          { label: 'Chờ thanh toán', value: freezeStats?.pending ?? '—', tone: 'warning' },
        ]}
      />

      <div className="w-full flex-1 flex flex-col">
        {activeTab === 'form' ? (
          <PackageFreezeForm
            preselectedMemberId={initialMemberId}
            preselectedPackageId={initialPackageId}
            onSuccess={() => {
              setToastMessage({ type: 'success', text: 'Tạo và thanh toán phiếu bảo lưu thành công!' });
              setActiveTab('list');
            }}
            onPendingPaymentClose={() => {
              setToastMessage({
                type: 'success',
                text: 'Phiếu bảo lưu đã được lưu ở trạng thái Chờ thanh toán.',
              });
              setActiveTab('list');
            }}
          />
        ) : (
          <FreezeTicketsTable
            onSelectTicket={(ticket) => setSelectedTicketId(ticket.id)}
            onReinstate={(ticket) => {
              setSelectedTicketId(ticket.id);
              setReinstateDate(getTodayLocalStr());
              setReinstateConfirmOpen(true);
            }}
          />
        )}
      </div>

      {ticketDetail && (
        <TicketDetailSlidePanel
          open={Boolean(selectedTicketId)}
          onClose={() => setSelectedTicketId(null)}
          title="Chi tiết phiếu bảo lưu"
          ticketCode={ticketDetail.ticketCode}
          statusLabel={
            ticketDetail.status === 'ACTIVE'
              ? 'Đang bảo lưu'
              : ticketDetail.status === 'SCHEDULED'
              ? 'Lên lịch'
              : ticketDetail.status === 'EARLY_RESUMED'
              ? 'Mở lại sớm'
              : ticketDetail.status === 'RESUMED' || ticketDetail.status === 'COMPLETED'
              ? 'Đã mở lại'
              : ticketDetail.status === 'PENDING_PAYMENT'
              ? 'Chờ thanh toán'
              : ticketDetail.status === 'CANCELLED'
              ? 'Đã hủy'
              : ticketDetail.status
          }
          statusVariant={
            ticketDetail.status === 'RESUMED' || ticketDetail.status === 'COMPLETED'
              ? 'success'
              : ticketDetail.status === 'ACTIVE'
              ? 'teal'
              : ticketDetail.status === 'EARLY_RESUMED'
              ? 'planning'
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
            { label: 'Ngày bắt đầu', value: formatDate(ticketDetail.freezeStartDate) },
            { label: 'Tập lại dự kiến', value: formatDate(ticketDetail.resumeDate) },
            { label: 'Số ngày bảo lưu', value: `${ticketDetail.freezeDays} ngày`, isHighlight: true },
            { label: 'Phí bảo lưu', value: formatVND(ticketDetail.totalAmount), isHighlight: true },
            {
              label: 'Nhân viên thực hiện',
              value: ticketDetail.salesEmployeeName || ticketDetail.createdByName || '—',
            },
            { label: 'Lý do', value: ticketDetail.reason || '—', fullWidth: true },
          ]}
          impact={
            ticketDetail.contractImpact ??
            ticketDetail.impact ?? {
              beforeStartDate: ticketDetail.freezeStartDate,
              afterStartDate: ticketDetail.freezeStartDate,
              beforeEndDate: undefined,
              afterEndDate: ticketDetail.resumeDate,
              beforeStatus: 'ACTIVE',
              afterStatus:
                ticketDetail.status === 'RESUMED' || ticketDetail.status === 'EARLY_RESUMED'
                  ? 'ACTIVE'
                  : 'SUSPENDED',
            }
          }
          invoices={ticketDetail.invoices}
          canPayRemaining={
            ticketDetail.status === 'PENDING_PAYMENT' && Number(ticketDetail.totalAmount ?? 0) > 0
          }
          payButtonLabel="Thanh toán"
          onPayRemaining={() => setPayDialogOpen(true)}
          canReinstate={ticketDetail.status === 'ACTIVE'}
          onReinstate={() => {
            setReinstateDate(getTodayLocalStr());
            setReinstateDateError(null);
            setReinstateConfirmOpen(true);
          }}
          canCancel={
            ticketDetail.status === 'ACTIVE' ||
            ticketDetail.status === 'SCHEDULED' ||
            ticketDetail.status === 'PENDING_PAYMENT' ||
            ticketDetail.status === 'EARLY_RESUMED' ||
            ticketDetail.status === 'RESUMED'
          }
          onCancel={() => {
            setCancelReason('');
            setCancelReasonError(null);
            setCancelConfirmOpen(true);
          }}
          canDelete={ticketDetail.status === 'CANCELLED'}
          onDelete={() => setDeleteConfirmOpen(true)}
        />
      )}

      {ticketDetail && (
        <PendingTicketPaymentDialog
          open={payDialogOpen}
          onOpenChange={setPayDialogOpen}
          ticketType="FREEZE"
          ticketId={ticketDetail.id}
          ticketCode={ticketDetail.ticketCode}
          title="Thanh toán phiếu bảo lưu"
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
                Xác nhận hủy phiếu bảo lưu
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
              placeholder="Nhập lý do hủy phiếu bảo lưu..."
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

      {deleteConfirmOpen && ticketDetail && (
        <ConfirmDialog
          isOpen={deleteConfirmOpen}
          onClose={() => !isDeleting && setDeleteConfirmOpen(false)}
          onConfirm={handleDeleteTicket}
          title="Xác nhận xóa phiếu bảo lưu"
          description={`Bạn có chắc chắn muốn xóa phiếu bảo lưu ${ticketDetail.ticketCode}? Phiếu sẽ bị xóa khỏi danh sách.`}
          confirmText={isDeleting ? 'Đang xóa...' : 'Xóa phiếu'}
          cancelText="Hủy"
          type="danger"
          state="delete"
          isLoading={isDeleting}
        />
      )}

      {reinstateConfirmOpen && ticketDetail && (
        <Dialog
          isOpen={reinstateConfirmOpen}
          onClose={() => !isReinstating && setReinstateConfirmOpen(false)}
          size="md"
          showCloseButton={false}
          className="max-w-[440px] w-full p-0 overflow-hidden shadow-[0px_8px_30px_rgba(0,0,0,0.12)] border border-[#E2E8F0] rounded-[12px] bg-white"
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#F1F5F9]">
            <div className="min-w-0">
              <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-tight">
                Mở bảo lưu hợp đồng
              </h3>
              <p className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] mt-1">
                Chọn ngày mở lại gói tập cho hội viên {ticketDetail.memberName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReinstateConfirmOpen(false)}
              disabled={isReinstating}
              className="p-1.5 -mr-1 rounded-lg text-[#94A3B8] hover:text-[#0A0A0A] hover:bg-[#F1F5F9] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5 text-[#64748B]" />
            </button>
          </div>

          <div className="p-5 space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#2F3D50] block">
                Ngày mở bảo lưu <span className="text-red-500">*</span>
              </label>
              <DatePicker
                value={reinstateDate}
                onChange={(val) => {
                  setReinstateDate(val || getTodayLocalStr());
                  if (reinstateDateError) setReinstateDateError(null);
                }}
                disabledDays={(date) => {
                  const y = date.getFullYear();
                  const m = String(date.getMonth() + 1).padStart(2, '0');
                  const d = String(date.getDate()).padStart(2, '0');
                  const iso = `${y}-${m}-${d}`;
                  const minIso = ticketDetail.freezeStartDate?.slice(0, 10);
                  const maxIso = ticketDetail.resumeDate?.slice(0, 10);
                  if (minIso && iso < minIso) return true;
                  if (maxIso && iso > maxIso) return true;
                  return false;
                }}
                className={cn(
                  'h-[40px] min-[1680px]:h-[42px]',
                  reinstateDateError && 'border-[#EE464C] bg-[#FFF5F5]'
                )}
              />
              {reinstateDateError && (
                <p className="text-[12px] text-[#EE464C] leading-none pt-0.5">{reinstateDateError}</p>
              )}
            </div>
          </div>

          <div className="py-3 px-5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-end gap-2.5 rounded-b-[12px]">
            <button
              type="button"
              onClick={() => setReinstateConfirmOpen(false)}
              disabled={isReinstating}
              className="h-[36px] min-[1680px]:h-[38px] px-4 bg-white border border-[#E2E8F0] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isReinstating}
              onClick={async () => {
                setIsReinstating(true);
                const ok = await handleReinstate(ticketDetail);
                setIsReinstating(false);
                if (ok) {
                  setReinstateConfirmOpen(false);
                }
              }}
              className="h-[36px] min-[1680px]:h-[38px] px-4 bg-[#064343] hover:bg-[#053737] rounded-[8px] text-[12.5px] min-[1680px]:text-[13px] font-normal text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {isReinstating ? 'Đang xử lý...' : 'Mở bảo lưu'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
