'use client';

import React, { useState } from 'react';
import { Link } from '@/i18n/routing';
import { useRoleBasePath } from '@/lib/hooks';
import {
  X,
  Edit3,
  RotateCcw,
  PlayCircle,
  Loader2,
} from 'lucide-react';
import { Badge, ContractDocumentIcon, DataTable, EditPencilIcon, Tabs, TrashBinIcon, VietQRIcon, type ColumnDef } from '@/components/ui';
import { formatDate, formatDateTime, formatVND } from '@/lib/utils/formatters';
import type {
  AdminMemberPackageInvoiceDto,
  TicketImpactSnapshotDto,
} from '@/types/memberPackage';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import { MEMBER_PACKAGE_STATUS_LABELS } from '@/types/member';
import { cn } from '@/lib/utils';

export interface TicketInfoItem {
  label: string;
  value: React.ReactNode;
  isHighlight?: boolean;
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
  electronicContract?: ElectronicContractSummary | null;
  isLoadingContract?: boolean;
  canSignContract?: boolean;
  signButtonLabel?: string;
  isResendingSignLink?: boolean;
  resendSignCooldown?: number;
  onSignContract?: () => void;
  isOpeningPdf?: boolean;
  onOpenPdf?: () => void;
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
  electronicContract,
  isLoadingContract = false,
  canSignContract = false,
  signButtonLabel = 'Ký hợp đồng',
  isResendingSignLink = false,
  resendSignCooldown = 0,
  onSignContract,
  isOpeningPdf = false,
  onOpenPdf,
}: TicketDetailSlidePanelProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'impact' | 'invoices'>('info');
  const { isAdmin } = useRoleBasePath();

  if (!open) return null;

  const showSignPrimary = Boolean(!isLoadingContract && canSignContract && onSignContract);
  const showOpenPdf = Boolean(!isLoadingContract && electronicContract?.hasSignedPdf && onOpenPdf);
  const showPayPrimary = Boolean(!isLoadingContract && canPayRemaining && onPayRemaining);
  const hasPrimaryAction = Boolean(
    showSignPrimary || showPayPrimary || (canReinstate && onReinstate)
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
      render: (row) =>
        isAdmin ? (
          <Link
            href={`/admin/finance?tab=receipts&search=${encodeURIComponent(row.invoiceNumber)}&status=ALL&open=1`}
            onClick={onClose}
            className="font-normal text-[#064343] hover:underline whitespace-nowrap"
          >
            {row.invoiceNumber}
          </Link>
        ) : (
          <span className="font-normal text-[#064343] whitespace-nowrap">
            {row.invoiceNumber}
          </span>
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
        className="w-full sm:w-[680px] min-[1680px]:w-[760px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="relative pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-5 min-[1680px]:pr-6 pl-4 sm:pl-5 min-[1680px]:pl-6 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] min-w-0">
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none"
            />
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
              {title}
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 ml-auto">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
              <Badge variant={statusVariant === 'danger' ? 'destructive' : statusVariant}>
                {statusLabel}
              </Badge>
            </div>

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 pt-3.5 pb-2.5 min-[1680px]:pt-4 min-[1680px]:pb-3 shrink-0 bg-white">
          <Tabs
            tabs={[
              { id: 'info', label: 'Thông tin phiếu' },
              { id: 'impact', label: 'Tác động lên hợp đồng' },
              { id: 'invoices', label: 'Hóa đơn & Thanh toán' },
            ]}
            activeTab={activeTab}
            onChange={(tab) => setActiveTab(tab as 'info' | 'impact' | 'invoices')}
            tabClassName="px-3.5 min-[1680px]:px-4 py-1.5 min-[1680px]:py-2 text-[12.5px] min-[1680px]:text-[13px] font-medium whitespace-nowrap"
            className="gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-2 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-6">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="bg-white">
                <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                  <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                    THÔNG TIN PHIẾU
                  </h4>
                </div>
                <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                  {infoItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                        {item.label}
                      </span>
                      <div
                        className={cn(
                          'text-[13px] min-[1680px]:text-[14px] leading-relaxed break-words',
                          item.isHighlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]'
                        )}
                      >
                        {item.value || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {electronicContract && (
                <div className="bg-white">
                  <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                    <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                      VĂN BẢN ĐIỆN TỬ &amp; KÝ KẾT
                    </h4>
                  </div>
                  <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                        Hình thức
                      </span>
                      <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010]">
                        {electronicContract.documentType === 'TRANSFER'
                          ? 'Biên bản điện tử 3 bên'
                          : 'Phụ lục điện tử (e-Contract)'}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                        Trạng thái ký
                      </span>
                      <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010]">
                        {electronicContract.status === 'SIGNED'
                          ? 'Đã ký số X.509'
                          : electronicContract.status === 'PARTIALLY_SIGNED'
                            ? 'Đã ký 1/2 bên'
                            : electronicContract.status === 'CANCELLED'
                              ? 'Đã thu hồi'
                              : electronicContract.status === 'EXPIRED'
                                ? 'Hết hạn liên kết'
                                : 'Chờ ký điện tử'}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                        {electronicContract.requiresDualSignature ? 'Email Bên chuyển' : 'Email nhận văn bản'}
                      </span>
                      <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010] break-all">
                        {electronicContract.memberEmail || '—'}
                      </div>
                    </div>

                    {electronicContract.requiresDualSignature && (
                      <>
                        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                          <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                            Bên chuyển (Bên A)
                          </span>
                          <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010]">
                            {electronicContract.primarySignedAtUtc
                              ? `Đã ký (${formatDateTime(electronicContract.primarySignedAtUtc)})`
                              : 'Chờ ký'}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                          <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                            Bên nhận (Bên B)
                          </span>
                          <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010]">
                            {electronicContract.secondarySignedAtUtc
                              ? `Đã ký (${formatDateTime(electronicContract.secondarySignedAtUtc)})`
                              : 'Chờ ký'}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                          <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                            Email Bên nhận
                          </span>
                          <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010] break-all">
                            {electronicContract.secondaryMemberEmail || '—'}
                          </div>
                        </div>
                      </>
                    )}

                    {electronicContract.signedAtUtc && (
                      <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0">
                        <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                          Thời điểm đóng dấu X.509
                        </span>
                        <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010]">
                          {formatDateTime(electronicContract.signedAtUtc)}
                        </div>
                      </div>
                    )}

                    {electronicContract.certificateSerialNumber && (
                      <div className="flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 sm:col-span-2">
                        <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
                          Số Serial chứng thư số
                        </span>
                        <div className="text-[13px] min-[1680px]:text-[14px] font-medium text-[#011010] break-all">
                          {electronicContract.certificateSerialNumber}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'impact' && (
            <div className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  TÁC ĐỘNG LÊN HỢP ĐỒNG
                </h4>
              </div>
              {!impact ? (
                <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16">
                  <img
                    src="/images/empty-rating.svg"
                    alt="Chưa có dữ liệu tác động lên hợp đồng"
                    className="w-[104px] h-[121px] object-contain mb-4"
                  />
                  <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
                    Chưa có dữ liệu tác động lên hợp đồng
                  </p>
                  <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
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
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[520px] sm:min-w-full"
                  maxHeightClassName="max-h-none"
                />
              )}
            </div>
          )}

          {activeTab === 'invoices' && (
            <div className="bg-white">
              <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
                <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                  LỊCH SỬ BIÊN LAI THANH TOÁN
                </h4>
              </div>
              {invoices.length === 0 ? (
                <div className="w-full flex flex-col items-center justify-center py-12 sm:py-16">
                  <img
                    src="/images/empty-rating.svg"
                    alt="Chưa có hóa đơn thanh toán"
                    className="w-[104px] h-[121px] object-contain mb-4"
                  />
                  <p className="text-[14px] min-[1680px]:text-[15px] text-[#202939] font-medium text-center">
                    Chưa có hóa đơn thanh toán
                  </p>
                  <p className="text-[12px] min-[1680px]:text-[13px] text-[#64748B] text-center mt-1">
                    Chưa có biên lai thanh toán nào được ghi nhận cho phiếu này.
                  </p>
                </div>
              ) : (
                <DataTable
                  columns={invoiceColumns}
                  data={invoices}
                  rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
                  tableClassName="w-full min-w-[520px] sm:min-w-full"
                  maxHeightClassName="max-h-none"
                />
              )}
            </div>
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[72px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
          {showOpenPdf && (
            <button
              type="button"
              onClick={onOpenPdf}
              disabled={isOpeningPdf}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-medium flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
            >
              {isOpeningPdf ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#064343]" />
              ) : (
                <ContractDocumentIcon className="w-4 h-4 text-[#202939] shrink-0" />
              )}
              <span>Mở PDF</span>
            </button>
          )}
          {onPrint && !electronicContract && (
            <button
              type="button"
              onClick={onPrint}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ContractDocumentIcon className="w-4 h-4 text-[#202939] shrink-0" />
              <span>In phiếu</span>
            </button>
          )}
          {canEdit && onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Edit3 className="w-4 h-4" />
              <span>Sửa phiếu</span>
            </button>
          )}
          {canDelete && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#EE464C] text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <TrashBinIcon className="w-4 h-4" color="#EE464C" />
              <span>Xóa phiếu</span>
            </button>
          )}
          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#EE464C] text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <TrashBinIcon className="w-4 h-4" color="#EE464C" />
              <span>Hủy phiếu</span>
            </button>
          )}
          {canRevoke && onRevoke && (
            <button
              type="button"
              onClick={onRevoke}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] border border-red-200 bg-white hover:bg-red-50 text-[#EE464C] text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Thu hồi phiếu hủy</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'h-[36px] min-[1680px]:h-[40px] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] leading-[20px] font-normal transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap',
              hasPrimaryAction
                ? 'px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#E2E8F0] text-[#202939] hover:bg-slate-50'
                : 'px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-[#064343] hover:bg-[#053737] text-white shadow-xs'
            )}
          >
            Đóng
          </button>
          {showSignPrimary && (
            <button
              type="button"
              onClick={onSignContract}
              disabled={isResendingSignLink || resendSignCooldown > 0}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 min-[1680px]:gap-2 cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isResendingSignLink ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : (
                <EditPencilIcon className="w-4 h-4 text-white" color="currentColor" />
              )}
              <span>
                {resendSignCooldown > 0 ? `Đã gửi (${resendSignCooldown}s)` : signButtonLabel}
              </span>
            </button>
          )}
          {showPayPrimary && (
            <button
              type="button"
              onClick={onPayRemaining}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 min-[1680px]:gap-2 cursor-pointer shrink-0"
            >
              <VietQRIcon className="w-4 h-4 text-white" />
              <span>{payButtonLabel}</span>
            </button>
          )}
          {canReinstate && onReinstate && !canPayRemaining && (
            <button
              type="button"
              onClick={onReinstate}
              className="h-[36px] min-[1680px]:h-[40px] px-4 min-[1680px]:px-5 rounded-[10px] bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal flex items-center gap-1.5 min-[1680px]:gap-2 cursor-pointer shrink-0"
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
