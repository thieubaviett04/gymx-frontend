'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/routing';
import {
  X,
  FileText,
  ArrowRight,
  Receipt,
  Printer,
  Edit3,
  RotateCcw,
  Ban,
  PlayCircle,
} from 'lucide-react';
import { Badge, DataTable, Tabs, TrashBinIcon, VietQRIcon, type ColumnDef } from '@/components/ui';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import type {
  AdminMemberPackageInvoiceDto,
  TicketImpactSnapshotDto,
} from '@/types/memberPackage';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import { cn } from '@/lib/utils';

export interface TicketInfoItem {
  label: string;
  value: React.ReactNode;
}

function calculateDurationDays(startStr?: string, endStr?: string): number | null {
  if (!startStr || !endStr) return null;
  const parseYmd = (value: string) => {
    const clean = value.slice(0, 10);
    const parts = clean.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  };
  const startUtc = parseYmd(startStr);
  const endUtc = parseYmd(endStr);
  if (startUtc === null || endUtc === null) {
    const startMs = new Date(startStr).getTime();
    const endMs = new Date(endStr).getTime();
    if (Number.isNaN(startMs) || Number.isNaN(endMs)) return null;
    return Math.max(0, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
  }
  return Math.max(0, Math.round((endUtc - startUtc) / (1000 * 60 * 60 * 24)));
}

interface TicketDetailSlidePanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  ticketCode: string;
  statusLabel: string;
  statusVariant?: 'default' | 'success' | 'warning' | 'danger' | 'processing' | 'teal' | 'planning';
  infoItems: TicketInfoItem[];
  impact?: TicketImpactSnapshotDto | null;
  invoices?: AdminMemberPackageInvoiceDto[];
  onEdit?: () => void;
  onCancel?: () => void;
  onDelete?: () => void;
  onReinstate?: () => void;
  onRevoke?: () => void;
  onPayRemaining?: () => void;
  onPrint?: () => void;
  canEdit?: boolean;
  canCancel?: boolean;
  canDelete?: boolean;
  canReinstate?: boolean;
  canRevoke?: boolean;
  canPayRemaining?: boolean;
  payButtonLabel?: string;
}

export function TicketDetailSlidePanel({
  open,
  onClose,
  title,
  ticketCode,
  statusLabel,
  statusVariant = 'default',
  infoItems,
  impact,
  invoices = [],
  onEdit,
  onCancel,
  onDelete,
  onReinstate,
  onRevoke,
  onPayRemaining,
  onPrint,
  canEdit = false,
  canCancel = false,
  canDelete = false,
  canReinstate = false,
  canRevoke = false,
  canPayRemaining = false,
  payButtonLabel = 'Thanh toán nốt',
}: TicketDetailSlidePanelProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'impact' | 'invoices'>('info');

  if (!open) return null;

  const hasPrimaryAction = Boolean(
    (canPayRemaining && onPayRemaining) || (canReinstate && onReinstate)
  );

  const statusColors: Record<string, string> = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-red-50 text-red-700 border-red-200',
  };

  const invoiceColumns: ColumnDef<AdminMemberPackageInvoiceDto>[] = [
    {
      key: 'invoiceNumber',
      header: 'Mã hóa đơn',
      render: (row) => (
        <Link
          href={`/admin/finance?tab=receipts&search=${encodeURIComponent(row.invoiceNumber)}&status=ALL&open=1`}
          onClick={onClose}
          className="font-normal text-[#064343] hover:underline whitespace-nowrap"
        >
          {row.invoiceNumber}
        </Link>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền',
      render: (row) => (
        <span className="font-normal text-[#202939]">
          {formatVND(row.totalAmount ?? row.amount ?? 0)}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức',
      render: (row) => {
        const method = row.paymentMethod?.toUpperCase();
        const label = method === 'VIETQR' ? 'VietQR' : method === 'CASH' ? 'Tiền mặt' : (row.paymentMethod || '—');
        return <span className="font-normal text-[#202939]">{label}</span>;
      },
    },
    {
      key: 'issuedAt',
      header: 'Ngày tạo',
      render: (row) => <span className="font-normal text-[#202939]">{formatDate(row.issuedAt)}</span>,
    },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[760px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-6 pb-4 pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[28px] border-l-[4px] border-[#064343] pl-5">
            <h2 className="text-[20px] sm:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
              <Badge
                variant={statusVariant === 'danger' ? 'destructive' : statusVariant}
                className="text-[13px] font-normal leading-[16px] px-2.5 py-[3px] rounded-[6px]"
              >
                {statusLabel}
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

        <div className="px-6 py-5 shrink-0 bg-white">
          <Tabs
            tabs={[
              { id: 'info', label: 'Thông tin phiếu' },
              { id: 'impact', label: 'Tác động lên hợp đồng' },
              { id: 'invoices', label: 'Hóa đơn & Thanh toán' },
            ]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as 'info' | 'impact' | 'invoices')}
            tabClassName="px-3.5 py-2 text-[13px] whitespace-nowrap"
            className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-6 pt-1 pb-8 space-y-8">
          {activeTab === 'info' && (
            <div>
              <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                <h3 className="text-[13px] font-semibold uppercase tracking-wide text-[#202939]">
                  THÔNG TIN PHIẾU
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-5 pl-4">
                {infoItems.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="text-[12px] text-[#64748B]">{item.label}</div>
                    <div className="text-[13.5px] font-medium text-[#0A0A0A] break-words">
                      {item.value || '—'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'impact' && (
            <div>
              <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                <h3 className="text-[13px] font-semibold uppercase tracking-wide text-[#202939]">
                  TÁC ĐỘNG LÊN HỢP ĐỒNG
                </h3>
              </div>
              {!impact ? (
                <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16">
                  <img
                    src="/images/empty-rating.svg"
                    alt="Chưa có dữ liệu tác động lên hợp đồng"
                    className="w-[104px] h-[121px] object-contain mb-4"
                  />
                  <p className="text-[15px] text-[#202939] font-medium text-center">
                    Chưa có dữ liệu tác động lên hợp đồng
                  </p>
                  <p className="text-[13px] text-[#64748B] text-center mt-1">
                    Chưa có thông tin đối chiếu thay đổi trước và sau khi lập phiếu.
                  </p>
                </div>
              ) : (
                <DataTable
                  columns={[
                    { key: 'label', header: 'Hạng mục', render: (r) => <span className="font-normal text-[#202939]">{r.label}</span> },
                    { key: 'before', header: 'Trước phiếu', render: (r) => <span className="font-normal text-[#64748B]">{r.before}</span> },
                    { key: 'after', header: 'Sau phiếu', render: (r) => <span className="font-normal text-[#202939]">{r.after}</span> },
                  ]}
                  data={(() => {
                    const rawImpact = impact as Record<string, unknown>;
                    const beforeStartDate = (impact.beforeStartDate ?? rawImpact.previousStartDate) as string | undefined;
                    const afterStartDate = (impact.afterStartDate ?? rawImpact.newStartDate) as string | undefined;
                    const beforeEndDate = (impact.beforeEndDate ?? rawImpact.previousEndDate) as string | undefined;
                    const afterEndDate = (impact.afterEndDate ?? rawImpact.newEndDate) as string | undefined;
                    const beforeTotalSessions = (impact.beforeTotalSessions ?? rawImpact.previousTotalSessions) as number | null | undefined;
                    const afterTotalSessions = (impact.afterTotalSessions ?? rawImpact.newTotalSessions) as number | null | undefined;
                    const beforeTotalAmount = (impact.beforeTotalAmount ?? rawImpact.previousTotalAmount) as number | null | undefined;
                    const afterTotalAmount = (impact.afterTotalAmount ?? rawImpact.newTotalAmount) as number | null | undefined;
                    const beforeRemainingDebt = (impact.beforeRemainingDebt ?? rawImpact.previousRemainingDebt) as number | null | undefined;
                    const afterRemainingDebt = (impact.afterRemainingDebt ?? rawImpact.newRemainingDebt) as number | null | undefined;
                    const beforeStatus = (impact.beforeStatus ?? rawImpact.previousStatus) as string | undefined;
                    const afterStatus = (impact.afterStatus ?? rawImpact.newStatus) as string | undefined;
                    const hasSessionCount =
                      (beforeTotalSessions !== undefined && beforeTotalSessions !== null) ||
                      (afterTotalSessions !== undefined && afterTotalSessions !== null);
                    const beforeDurationDays = calculateDurationDays(beforeStartDate, beforeEndDate);
                    const afterDurationDays = calculateDurationDays(afterStartDate, afterEndDate);
                    return [
                      {
                        label: 'Ngày bắt đầu',
                        before: beforeStartDate ? formatDate(beforeStartDate) : '—',
                        after: afterStartDate ? formatDate(afterStartDate) : '—',
                      },
                      {
                        label: 'Ngày kết thúc',
                        before: beforeEndDate ? formatDate(beforeEndDate) : '—',
                        after: afterEndDate ? formatDate(afterEndDate) : '—',
                      },
                      hasSessionCount
                        ? {
                            label: 'Tổng số buổi',
                            before:
                              beforeTotalSessions !== undefined && beforeTotalSessions !== null && beforeTotalSessions >= 0
                                ? `${beforeTotalSessions} buổi`
                                : '—',
                            after:
                              afterTotalSessions !== undefined && afterTotalSessions !== null && afterTotalSessions >= 0
                                ? `${afterTotalSessions} buổi`
                                : '—',
                          }
                        : {
                            label: 'Tổng số ngày',
                            before: beforeDurationDays !== null ? `${beforeDurationDays} ngày` : '—',
                            after: afterDurationDays !== null ? `${afterDurationDays} ngày` : '—',
                          },
                      {
                        label: 'Tổng giá trị',
                        before:
                          beforeTotalAmount !== undefined && beforeTotalAmount !== null
                            ? formatVND(beforeTotalAmount)
                            : '—',
                        after:
                          afterTotalAmount !== undefined && afterTotalAmount !== null
                            ? formatVND(afterTotalAmount)
                            : '—',
                      },
                      {
                        label: 'Công nợ còn lại',
                        before:
                          beforeRemainingDebt !== undefined && beforeRemainingDebt !== null
                            ? formatVND(beforeRemainingDebt)
                            : '—',
                        after:
                          afterRemainingDebt !== undefined && afterRemainingDebt !== null
                            ? formatVND(afterRemainingDebt)
                            : '—',
                      },
                      {
                        label: 'Trạng thái HĐ',
                        before: beforeStatus
                          ? MEMBER_PACKAGE_STATUS_LABELS[beforeStatus as keyof typeof MEMBER_PACKAGE_STATUS_LABELS] || beforeStatus
                          : '—',
                        after: afterStatus
                          ? MEMBER_PACKAGE_STATUS_LABELS[afterStatus as keyof typeof MEMBER_PACKAGE_STATUS_LABELS] || afterStatus
                          : '—',
                      },
                    ];
                  })()}
                  rowHeightClass="h-[43px]"
                  tableClassName="w-full"
                  maxHeightClassName="max-h-none"
                />
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div>
              <div className="border-b border-[#F1F5F9] pb-2 mb-4">
                <h3 className="text-[13px] font-semibold uppercase tracking-wide text-[#202939]">
                  LỊCH SỬ BIÊN LAI THANH TOÁN ({invoices.length})
                </h3>
              </div>
              {invoices.length === 0 ? (
                <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16">
                  <img
                    src="/images/empty-rating.svg"
                    alt="Chưa có hóa đơn thanh toán"
                    className="w-[104px] h-[121px] object-contain mb-4"
                  />
                  <p className="text-[15px] text-[#202939] font-medium text-center">
                    Chưa có hóa đơn thanh toán
                  </p>
                  <p className="text-[13px] text-[#64748B] text-center mt-1">
                    Chưa có biên lai thanh toán nào được ghi nhận cho phiếu này.
                  </p>
                </div>
              ) : (
                <DataTable
                  columns={invoiceColumns}
                  data={invoices}
                  rowHeightClass="h-[43px]"
                  tableClassName="w-full"
                  maxHeightClassName="max-h-none"
                />
              )}
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] flex flex-wrap items-center justify-end gap-2.5">
          {onPrint && (
            <button
              type="button"
              onClick={onPrint}
              className="h-[38px] px-3.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-[#2F3D50] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In phiếu</span>
            </button>
          )}
          {canEdit && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="h-[38px] px-3.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-[#2F3D50] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Sửa phiếu</span>
            </button>
          )}
          {canDelete && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="h-[40px] px-4 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#EE464C] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <TrashBinIcon className="w-4 h-4" color="#EE464C" />
              <span>Xóa phiếu</span>
            </button>
          )}
          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-[40px] px-4 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#EE464C] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <TrashBinIcon className="w-4 h-4" color="#EE464C" />
              <span>Hủy phiếu</span>
            </button>
          )}
          {canRevoke && onRevoke && (
            <button
              type="button"
              onClick={onRevoke}
              className="h-[40px] px-4 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#EE464C] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Thu hồi phiếu hủy</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'h-[40px] rounded-[10px] text-[13px] leading-[20px] transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap',
              hasPrimaryAction
                ? 'px-4 min-w-[72px] bg-white border border-[#E2E8F0] font-medium text-[#202939] hover:bg-slate-50'
                : 'px-5 min-w-[80px] bg-[#064343] hover:bg-[#053737] font-normal text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)]'
            )}
          >
            Đóng
          </button>
          {canPayRemaining && onPayRemaining && (
            <button
              type="button"
              onClick={onPayRemaining}
              className="h-[40px] px-4 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-normal flex items-center gap-1.5 cursor-pointer"
            >
              <VietQRIcon className="w-4 h-4 text-white" />
              <span>{payButtonLabel}</span>
            </button>
          )}
          {canReinstate && onReinstate && !canPayRemaining && (
            <button
              type="button"
              onClick={onReinstate}
              className="h-[40px] px-4 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[13px] font-normal flex items-center gap-1.5 cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" />
              <span>Mở bảo lưu</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default TicketDetailSlidePanel;
