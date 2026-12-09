'use client';

import React from 'react';
import { X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Badge, TrashBinIcon } from '@/components/ui';
import { formatDate, formatPhoneNumber, formatVND } from '@/lib/utils/formatters';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type { InvoiceSummaryDto } from '@/types/finance';
import { getCustomerDisplayName, getReceiptDescription, getReferenceTypeLabel } from './ReceiptsTable';

interface ReceiptDetailSlidePanelProps {
  invoice: InvoiceSummaryDto | null;
  isOpen: boolean;
  onClose: () => void;
  onCancelInvoice?: (invoice: InvoiceSummaryDto) => void;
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
    <div className={`flex flex-col gap-1 min-[1680px]:gap-1.5 min-w-0 ${className}`}>
      <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] leading-none">
        {label}
      </span>
      <div
        className={`text-[13px] min-[1680px]:text-[14px] leading-relaxed break-words ${
          isHighlight ? 'font-semibold text-[#064343]' : 'font-medium text-[#011010]'
        }`}
      >
        {value !== undefined && value !== null && value !== '' ? value : '—'}
      </div>
    </div>
  );
}

export function ReceiptDetailSlidePanel({
  invoice,
  isOpen,
  onClose,
  onCancelInvoice,
}: ReceiptDetailSlidePanelProps) {
  if (!isOpen || !invoice) return null;

  const isPaid = invoice.status === 'PAID';
  const isPending = invoice.status === 'PENDING';
  const isContractReferenceType = [
    'PACKAGE',
    'PT_SESSION',
    'PT_PACKAGE',
    'PACKAGE_RENEWAL',
    'PACKAGE_FREEZE',
    'PACKAGE_TRANSFER',
    'PACKAGE_CANCELLATION',
  ].includes((invoice.referenceType || '').toUpperCase());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết phiếu thu tiền"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[620px] min-[1680px]:w-[700px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-5 min-[1680px]:pr-6 pl-0 flex items-center justify-between shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center h-[24px] min-[1680px]:h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              Chi tiết phiếu thu tiền
            </h2>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-[12px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
              <Badge variant={isPaid ? 'active' : isPending ? 'upcoming' : 'discontinued'}>
                {isPaid ? 'Đã thu tiền' : isPending ? 'Chờ thanh toán' : 'Đã hủy'}
              </Badge>
            </div>

            <div className="w-[1px] h-4 bg-[#E2E8F0]" />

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

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 py-5 min-[1680px]:py-8 space-y-5 min-[1680px]:space-y-8">
          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                THÔNG TIN CHUNG
              </h4>
            </div>

            <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
              <InfoItem label="Số phiếu thu" value={invoice.invoiceNumber} />
              <InfoItem label="Ngày lập phiếu" value={formatDate(invoice.issuedAt)} />
              <InfoItem label="Người lập phiếu" value={invoice.creatorName || 'Hệ thống'} />
              <InfoItem label="Khách hàng" value={getCustomerDisplayName(invoice)} />
              <InfoItem
                label="Số điện thoại"
                value={formatPhoneNumber(invoice.customerPhone) || invoice.customerPhone || '—'}
              />
              <InfoItem
                label="Ngày thanh toán"
                value={invoice.paidAt ? formatDate(invoice.paidAt) : 'Chưa thu'}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                CHI TIẾT KHOẢN THU & THANH TOÁN
              </h4>
            </div>

            <div className="px-2 sm:px-4 min-[1680px]:px-5 grid grid-cols-1 sm:grid-cols-3 gap-x-5 min-[1680px]:gap-x-8 gap-y-4 min-[1680px]:gap-y-6">
              <InfoItem
                label="Nguồn thu"
                value={getReferenceTypeLabel(invoice.referenceType)}
              />
              <InfoItem
                label="Phương thức thanh toán"
                value={formatPaymentMethodLabel(invoice.paymentMethod)}
              />
              <InfoItem
                label="Số tiền thu"
                value={
                  <span className="font-semibold text-[#064343]">
                    +{formatVND(invoice.totalAmount)}
                  </span>
                }
              />
              {isContractReferenceType && invoice.referenceId && (
                <InfoItem
                  label="Hợp đồng liên quan"
                  value={
                    <Link
                      href={`/admin/contracts?tab=list&contractId=${invoice.referenceId}`}
                      onClick={onClose}
                      className="text-[#064343] hover:underline font-medium"
                    >
                      HD-{invoice.referenceId.slice(0, 8).toUpperCase()}
                    </Link>
                  }
                />
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl">
            <div className="border-b border-[#F1F5F9] pb-1.5 min-[1680px]:pb-2 mb-3.5 min-[1680px]:mb-4">
              <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
                NỘI DUNG & DIỄN GIẢI
              </h4>
            </div>

            <div className="px-2 sm:px-4 min-[1680px]:px-5">
              <p className="text-[13px] min-[1680px]:text-[14px] text-[#011010] leading-relaxed whitespace-pre-wrap break-words">
                {getReceiptDescription(invoice)}
              </p>
            </div>
          </div>
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[68px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-nowrap items-center justify-end gap-2.5 min-[1680px]:gap-3 shrink-0">
          {isPending && onCancelInvoice && (
            <button
              type="button"
              onClick={() => {
                onCancelInvoice(invoice);
                onClose();
              }}
              className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-4 rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#EE0033] bg-white hover:bg-red-50 transition-colors cursor-pointer flex items-center gap-1.5 border border-red-200 shrink-0"
            >
              <TrashBinIcon className="w-4 h-4 text-[#EE0033]" color="#EE0033" />
              <span>Hủy giao dịch</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="h-[36px] min-[1680px]:h-[40px] px-5 min-[1680px]:px-6 min-w-[82px] min-[1680px]:min-w-[90px] bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <span>Đóng</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReceiptDetailSlidePanel;
