'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { adminPosService } from '@/lib/api';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import { formatPaymentMethodLabel, showFlashToast } from '@/lib/payments';
import { getErrorMessage } from '@/lib/utils/error-helper';
import {
  Badge,
  ContractDocumentIcon,
  DataTable,
  type ColumnDef,
  Dialog,
  SquareCheckIcon,
  Tabs,
  TrashBinIcon,
  VietQRIcon,
} from '@/components/ui';
import type { PaymentGatewayInfo } from '@/types/payment';
import type { DayTicket, PosCheckoutResponse } from '@/types/pos';
import {
  OperationPaymentDialog,
  type OperationSummaryItem,
} from '@/components/admin/member-packages/shared/OperationPaymentDialog';
import { DAY_TICKET_STATUS_BADGE } from './DayTicketsTable';
import { PosReceiptModal } from './PosReceiptModal';

interface DayTicketDetailSlidePanelProps {
  ticket: DayTicket | null;
  open: boolean;
  onClose: () => void;
  onUpdated?: () => void;
  onNotify?: (type: 'success' | 'error', text: string) => void;
}

type DetailTabKey = 'general' | 'payment';

const DETAIL_TABS: { id: DetailTabKey; label: string }[] = [
  { id: 'general', label: 'Thông tin chung' },
  { id: 'payment', label: 'Thanh toán & Hóa đơn' },
];

interface DayTicketPaymentRow {
  id: string;
  invoiceNumber: string;
  paymentMethod: string;
  vatDisplay: string;
  totalAmount: number;
  paidTimeLabel: string;
}

function InfoItem({
  label,
  value,
  isHighlight = false,
  className = '',
}: {
  label: string;
  value?: React.ReactNode;
  isHighlight?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
      <span className="text-[13px] font-medium text-[#64748B] leading-none">{label}</span>
      <div
        className={`text-[14px] leading-relaxed break-words ${
          isHighlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]'
        }`}
      >
        {value || '—'}
      </div>
    </div>
  );
}

export function DayTicketDetailSlidePanel({
  ticket,
  open,
  onClose,
  onUpdated,
  onNotify,
}: DayTicketDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTabKey>('general');
  const [isUsing, setIsUsing] = useState(false);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [payDialogOpen, setPayDialogOpen] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentData, setPaymentData] = useState<PaymentGatewayInfo | null>(null);

  const [receiptOpen, setReceiptOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab('general');
    }
  }, [open, ticket?.id]);

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['admin-pos-ticket-detail', ticket?.id],
    enabled: Boolean(open && ticket?.id),
    queryFn: async () => {
      if (!ticket?.id) return null;
      const res = await adminPosService.getTicketDetail(ticket.id);
      return ((res as unknown as { data?: DayTicket })?.data ?? res) as DayTicket;
    },
  });

  const activeTicket = detailData ?? ticket;

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !cancelDialogOpen && !deleteDialogOpen && !payDialogOpen && !receiptOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, cancelDialogOpen, deleteDialogOpen, payDialogOpen, receiptOpen, onClose]);

  if (!open || !activeTicket) return null;

  const statusBadge = DAY_TICKET_STATUS_BADGE[activeTicket.status] || {
    label: activeTicket.status,
    variant: 'secondary' as const,
  };

  const todayStr = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  })();

  const isEffectiveToday = String(activeTicket.ticketDate).slice(0, 10) === todayStr;
  const canCheckIn = activeTicket.status === 'ACTIVE' && isEffectiveToday;
  const canPay = activeTicket.status === 'PENDING_PAYMENT';
  const canCancel = activeTicket.status === 'ACTIVE' || activeTicket.status === 'PENDING_PAYMENT';
  const canDelete = activeTicket.status === 'CANCELLED';

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-pos-tickets'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-pos-ticket-detail', activeTicket.id] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-invoices'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-finance-revenue-analytics'] }),
    ]);
    onUpdated?.();
  };

  const notify = (type: 'success' | 'error', msg: string) => {
    if (onNotify) onNotify(type, msg);
    else showFlashToast(type, msg);
  };

  const handleCheckIn = async () => {
    setIsUsing(true);
    try {
      await adminPosService.markTicketUsed(activeTicket.id);
      await invalidateAll();
      notify('success', `Đã xác nhận vào tập cho vé ${activeTicket.ticketCode}!`);
    } catch (err) {
      notify('error', getErrorMessage(err) || 'Không thể check-in vé này.');
    } finally {
      setIsUsing(false);
    }
  };

  const handleConfirmCancel = async () => {
    setIsCancelling(true);
    try {
      await adminPosService.cancelTicket(activeTicket.id, cancelReason.trim() || undefined);
      setCancelDialogOpen(false);
      setCancelReason('');
      await invalidateAll();
      notify('success', `Đã hủy vé ${activeTicket.ticketCode}.`);
    } catch (err) {
      notify('error', getErrorMessage(err) || 'Không thể hủy vé này.');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await adminPosService.deleteTicket(activeTicket.id);
      setDeleteDialogOpen(false);
      await invalidateAll();
      notify('success', `Đã xóa vé ${activeTicket.ticketCode}.`);
      onClose();
    } catch (err) {
      notify('error', getErrorMessage(err) || 'Không thể xóa vé này.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmPay = async (paymentMethod: 'CASH' | 'VIETQR') => {
    setIsPaying(true);
    try {
      const res = await adminPosService.payTicket(activeTicket.id, paymentMethod);
      const data = (res as unknown as { data?: typeof res })?.data ?? res;
      const gatewayInfo = (data as { paymentInfo?: PaymentGatewayInfo | null })?.paymentInfo;

      if (paymentMethod === 'VIETQR' && gatewayInfo && (gatewayInfo.qrCode || gatewayInfo.orderCode)) {
        setPaymentData(gatewayInfo);
        await invalidateAll();
        return;
      }

      setPaymentData(null);
      setPayDialogOpen(false);
      await invalidateAll();
      notify('success', `Đã thanh toán và kích hoạt vé ${activeTicket.ticketCode}!`);
    } catch (err) {
      notify('error', getErrorMessage(err) || 'Không thể thanh toán vé này.');
    } finally {
      setIsPaying(false);
    }
  };

  const paySummaryItems: OperationSummaryItem[] = [
    { label: 'Mã vé', value: activeTicket.ticketCode },
    {
      label: 'Khách hàng',
      value: activeTicket.customerName || activeTicket.guestName || 'Khách vãng lai',
    },
    { label: 'Loại vé', value: activeTicket.ticketTypeName || 'Vé ngày' },
    { label: 'Ngày hiệu lực', value: formatDate(activeTicket.ticketDate) },
    {
      label: 'Tổng thanh toán',
      value: formatVND(activeTicket.priceAtPurchase),
      highlight: true,
    },
  ];

  const receiptPayload: PosCheckoutResponse = {
    invoiceId: activeTicket.invoiceId || activeTicket.id,
    invoiceNumber: activeTicket.invoiceNumber || activeTicket.ticketCode,
    invoiceStatus:
      activeTicket.invoiceStatus ||
      (activeTicket.status === 'PENDING_PAYMENT' ? 'PENDING' : 'PAID'),
    subtotal: Math.max(0, activeTicket.priceAtPurchase - (activeTicket.vatAmount || 0)),
    vatAmount: activeTicket.vatAmount || 0,
    totalAmount: activeTicket.priceAtPurchase,
    paymentMethod: activeTicket.paymentMethod,
    issuedAt: activeTicket.createdDate,
    customerName: activeTicket.customerName || activeTicket.guestName,
    customerPhone: activeTicket.customerPhone || activeTicket.guestPhone,
    dayTicketsCreated: [activeTicket],
  };

  const resolvedInvoiceStatus =
    activeTicket.invoiceStatus ||
    (activeTicket.status === 'PENDING_PAYMENT'
      ? 'PENDING'
      : activeTicket.status === 'CANCELLED'
        ? 'CANCELLED'
        : 'PAID');

  const paymentRow: DayTicketPaymentRow = {
    id: activeTicket.invoiceId || activeTicket.id,
    invoiceNumber: activeTicket.invoiceNumber || '—',
    paymentMethod: activeTicket.paymentMethod,
    vatDisplay: activeTicket.applyVat ? `${activeTicket.vatPercent}%` : '0%',
    totalAmount: activeTicket.priceAtPurchase,
    paidTimeLabel:
      resolvedInvoiceStatus === 'PAID'
        ? formatDateTime(activeTicket.createdDate) || '—'
        : resolvedInvoiceStatus === 'CANCELLED'
          ? 'Đã hủy'
          : 'Chưa thanh toán',
  };

  const paymentColumns: ColumnDef<DayTicketPaymentRow>[] = [
    {
      key: 'invoiceNumber',
      header: 'Số hóa đơn',
      width: 'w-[24%]',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="text-[13px] font-normal text-[#064343]">{row.invoiceNumber}</span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức',
      width: 'w-[21%]',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="text-[13px] font-normal text-[#202939]">
          {formatPaymentMethodLabel(row.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'vatDisplay',
      header: 'VAT',
      width: 'w-[12%]',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="text-[13px] font-normal text-[#202939]">{row.vatDisplay}</span>
      ),
    },
    {
      key: 'totalAmount',
      header: 'Tổng tiền',
      width: 'w-[19%]',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="text-[13px] font-medium text-[#064343]">
          {row.totalAmount > 0 ? formatVND(row.totalAmount) : 'Miễn phí'}
        </span>
      ),
    },
    {
      key: 'paidTimeLabel',
      header: 'Thời gian thanh toán',
      width: 'w-[24%]',
      className: 'whitespace-nowrap',
      render: (row) => (
        <span className="text-[13px] font-normal text-[#64748B]">{row.paidTimeLabel}</span>
      ),
    },
  ];

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Chi tiết vé ngày"
        className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:w-[760px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
        >
          {/* Header */}
          <div className="pt-6 pb-4 pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
            <div className="flex items-center h-[28px] border-l-[4px] border-[#064343] pl-5">
              <h2 className="text-[20px] sm:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
                Chi tiết vé ngày
              </h2>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[#64748B] hidden sm:inline">
                  Trạng thái:
                </span>
                <Badge
                  variant={statusBadge.variant}
                  className="text-[13px] font-normal leading-[16px] px-2.5 py-[3px] rounded-[6px]"
                >
                  {statusBadge.label}
                </Badge>
              </div>

              <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-6 py-5 shrink-0 bg-white">
            <Tabs
              tabs={DETAIL_TABS}
              activeTab={activeTab}
              onChange={(tab) => setActiveTab(tab as DetailTabKey)}
              tabClassName="px-3.5 py-2 text-[13px] font-medium whitespace-nowrap"
              className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            />
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-6 pt-1 pb-8 space-y-7">
            {isLoading && !detailData ? (
              <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
                <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
                <p className="text-[14px]">Đang tải dữ liệu chi tiết vé ngày...</p>
              </div>
            ) : activeTab === 'general' ? (
              <>
                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                    <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN KHÁCH HÀNG
                    </h4>
                  </div>
                  <div className="px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5">
                    <InfoItem
                      label="Tên khách hàng"
                      value={activeTicket.customerName || activeTicket.guestName || 'Khách vãng lai'}
                    />
                    <InfoItem
                      label="Đối tượng mua"
                      value={activeTicket.customerType === 'MEMBER' ? 'Hội viên' : 'Khách vãng lai'}
                    />
                    <InfoItem
                      label="Số điện thoại"
                      value={activeTicket.customerPhone || activeTicket.guestPhone || '—'}
                    />
                    {activeTicket.memberCode && (
                      <InfoItem label="Mã hội viên" value={activeTicket.memberCode} isHighlight />
                    )}
                    {activeTicket.customerEmail && (
                      <InfoItem label="Email" value={activeTicket.customerEmail} />
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl">
                  <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                    <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      THÔNG TIN VÉ &amp; HIỆU LỰC
                    </h4>
                  </div>
                  <div className="px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5">
                    <InfoItem label="Mã vé" value={activeTicket.ticketCode} isHighlight />
                    <InfoItem label="Loại vé" value={activeTicket.ticketTypeName || 'Vé ngày'} isHighlight />
                    <InfoItem label="Ngày hiệu lực" value={formatDate(activeTicket.ticketDate)} />
                    <InfoItem label="Số lượng" value={`${activeTicket.quantity} vé`} />
                    <InfoItem
                      label="Quy cách xuất vé"
                      value={activeTicket.isGrouped ? 'Xuất một vé' : 'Xuất vé lẻ'}
                    />
                    <InfoItem label="Nhân viên bán" value={activeTicket.soldByName || '—'} />
                    <InfoItem label="Thời gian tạo" value={formatDateTime(activeTicket.createdDate)} />
                    <InfoItem
                      label="Thời gian check-in"
                      value={activeTicket.usedAt ? formatDateTime(activeTicket.usedAt) : 'Chưa sử dụng'}
                    />
                    <InfoItem label="Ghi chú" value={activeTicket.note || '—'} />
                  </div>
                </div>

                {activeTicket.status === 'CANCELLED' && (
                  <div className="bg-white rounded-xl">
                    <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                      <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                        THÔNG TIN HỦY VÉ
                      </h4>
                    </div>
                    <div className="px-4 grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5">
                      <InfoItem
                        label="Thời gian hủy"
                        value={activeTicket.cancelledAt ? formatDateTime(activeTicket.cancelledAt) : '—'}
                      />
                      <InfoItem label="Người hủy" value={activeTicket.cancelledByName || '—'} />
                      <InfoItem label="Lý do hủy" value={activeTicket.cancelReason || '—'} />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-xl space-y-3">
                <div className="border-b border-[#F1F5F9] pb-2">
                  <h4 className="text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THANH TOÁN &amp; HÓA ĐƠN
                  </h4>
                </div>
                <DataTable<DayTicketPaymentRow>
                  columns={paymentColumns}
                  data={[paymentRow]}
                  keyExtractor={(row) => row.id}
                  rowHeightClass="h-[43px]"
                  tableClassName="min-w-full"
                />
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="h-[80px] px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-end gap-2 sm:gap-2.5 shrink-0 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {canCancel && (
              <button
                type="button"
                onClick={() => setCancelDialogOpen(true)}
                className="h-[40px] px-3.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
              >
                <TrashBinIcon className="w-4 h-4 text-rose-600" color="currentColor" />
                <span>Hủy vé</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              className="h-[40px] px-3.5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
            >
              <ContractDocumentIcon className="w-4 h-4 text-[#202939]" />
              <span>In vé</span>
            </button>

            {canPay && (
              <button
                type="button"
                onClick={() => {
                  setPaymentData(null);
                  setPayDialogOpen(true);
                }}
                className="h-[40px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-normal leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
              >
                <VietQRIcon className="w-4 h-4 text-white" />
                <span>Thanh toán ngay</span>
              </button>
            )}

            {canCheckIn && (
              <button
                type="button"
                disabled={isUsing}
                onClick={handleCheckIn}
                className="h-[40px] px-4 bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-normal leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap disabled:opacity-50"
              >
                {isUsing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <SquareCheckIcon className="w-4 h-4 text-white" />
                )}
                <span>Xác nhận vào tập</span>
              </button>
            )}

            {canDelete && (
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(true)}
                className="h-[40px] px-3.5 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[13px] font-medium leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
              >
                <TrashBinIcon className="w-4 h-4 text-rose-600" color="currentColor" />
                <span>Xóa vé</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          if (!isDeleting) setDeleteDialogOpen(false);
        }}
        size="md"
      >
        <div className="space-y-4">
          <div className="pr-6">
            <h3 className="text-[17px] font-bold text-[#011010]">Xóa vé đã hủy</h3>
            <p className="text-[13px] text-[#64748B] mt-1">
              Bạn có chắc chắn muốn xóa vé{' '}
              <span className="font-semibold text-[#064343]">{activeTicket.ticketCode}</span> khỏi danh sách?
            </p>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => setDeleteDialogOpen(false)}
              className="h-[38px] px-4 rounded-[8px] border border-[#CDD5DF] bg-white text-[13px] text-[#525252] font-medium cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="h-[38px] px-4 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-normal cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
            </button>
          </div>
        </div>
      </Dialog>

      {/* Cancel Reason Dialog */}
      <Dialog
        isOpen={cancelDialogOpen}
        onClose={() => {
          if (!isCancelling) setCancelDialogOpen(false);
        }}
        size="md"
      >
        <div className="space-y-4">
          <div className="pr-6">
            <h3 className="text-[17px] font-bold text-[#011010]">Hủy vé ngày</h3>
            <p className="text-[13px] text-[#64748B] mt-1">
              Xác nhận hủy phiếu vé{' '}
              <span className="font-semibold text-[#064343]">{activeTicket.ticketCode}</span>? Hành động này
              không thể hoàn tác.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-[#2F3D50] block">Lý do hủy vé</label>
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy vé"
              className="w-full h-[42px] px-3.5 bg-slate-50 border border-slate-200 rounded-[8px] text-[13.5px] text-[#202939] placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:border-[#064343] focus:ring-1 focus:ring-[#064343]"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => setCancelDialogOpen(false)}
              className="h-[38px] px-4 rounded-[8px] border border-[#CDD5DF] bg-white text-[13px] text-[#525252] font-medium cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isCancelling}
              onClick={handleConfirmCancel}
              className="h-[38px] px-4 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-normal cursor-pointer disabled:opacity-50"
            >
              {isCancelling ? 'Đang hủy...' : 'Xác nhận hủy vé'}
            </button>
          </div>
        </div>
      </Dialog>

      {/* Pending Payment Dialog */}
      <OperationPaymentDialog
        open={payDialogOpen}
        onOpenChange={(nextOpen) => {
          setPayDialogOpen(nextOpen);
          if (!nextOpen) setPaymentData(null);
        }}
        title={`Thanh toán vé ${activeTicket.ticketCode}`}
        summaryItems={paySummaryItems}
        totalAmount={activeTicket.priceAtPurchase}
        isSubmitting={isPaying}
        paymentData={paymentData}
        onConfirm={handleConfirmPay}
        onResetPaymentData={() => setPaymentData(null)}
        onDeferClose={() => {
          setPayDialogOpen(false);
          setPaymentData(null);
          invalidateAll();
        }}
        onPaymentSuccess={() => {
          setPayDialogOpen(false);
          setPaymentData(null);
          invalidateAll();
          notify('success', `Đã thanh toán và kích hoạt vé ${activeTicket.ticketCode}!`);
        }}
      />

      <PosReceiptModal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        data={receiptPayload}
      />
    </>
  );
}

export default DayTicketDetailSlidePanel;
