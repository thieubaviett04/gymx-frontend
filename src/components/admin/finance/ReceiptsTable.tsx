'use client';

import React from 'react';
import { Badge, DataTable, EyeViewIcon } from '@/components/ui';
import type { ColumnDef } from '@/components/ui';
import { EmptySearchState } from '@/components/shared';
import { formatDate, formatVND } from '@/lib/utils/formatters';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type { InvoiceSummaryDto } from '@/types/finance';

interface ReceiptsTableProps {
  items: InvoiceSummaryDto[];
  isLoading: boolean;
  pageIndex: number;
  pageSize: number;
  onClearFilter?: () => void;
  onView?: (invoice: InvoiceSummaryDto) => void;
}

export const REFERENCE_TYPE_LABELS: Record<string, string> = {
  PACKAGE: 'Gói tập hội viên',
  PT_SESSION: 'Gói tập PT',
  DAY_TICKET: 'Vé tập theo ngày',
  GENERAL: 'Bán lẻ & Dịch vụ khác',
  PACKAGE_RENEWAL: 'Gia hạn gói tập',
  PACKAGE_FREEZE: 'Phí bảo lưu hợp đồng',
  PACKAGE_TRANSFER: 'Phí sang nhượng hợp đồng',
  PACKAGE_CANCELLATION: 'Phí hủy hợp đồng',
  // Tương thích ngược dữ liệu cũ
  PT_PACKAGE: 'Gói tập PT',
  RETAIL: 'Bán lẻ & Dịch vụ khác',
  POS_RETAIL: 'Bán lẻ & Dịch vụ khác',
  SERVICE_FEE: 'Bán lẻ & Dịch vụ khác',
  OTHER: 'Bán lẻ & Dịch vụ khác',
};

export function getReferenceTypeLabel(type?: string | null): string {
  if (!type) return 'Thu khác';
  return REFERENCE_TYPE_LABELS[type.toUpperCase()] || type;
}

export function getCustomerDisplayName(item: InvoiceSummaryDto): string {
  if (item.customerName) {
    return item.customerName;
  }
  return 'Khách vãng lai';
}

export function getReceiptDescription(item: InvoiceSummaryDto): string {
  if (item.description && item.description.trim()) {
    return item.description.trim();
  }
  switch ((item.referenceType || '').toUpperCase()) {
    case 'PACKAGE':
      return `Ghi nhận khoản thu tiền thanh toán gói tập hội viên theo phiếu thu ${item.invoiceNumber}.`;
    case 'PT_SESSION':
    case 'PT_PACKAGE':
      return `Ghi nhận khoản thu tiền thanh toán gói tập PT theo phiếu thu ${item.invoiceNumber}.`;
    case 'PACKAGE_RENEWAL':
      return `Ghi nhận khoản thu gia hạn gói tập hội viên theo phiếu thu ${item.invoiceNumber}.`;
    case 'PACKAGE_FREEZE':
      return `Ghi nhận khoản thu phí bảo lưu hợp đồng theo phiếu thu ${item.invoiceNumber}.`;
    case 'PACKAGE_TRANSFER':
      return `Ghi nhận khoản thu phí sang nhượng hợp đồng theo phiếu thu ${item.invoiceNumber}.`;
    case 'PACKAGE_CANCELLATION':
      return `Ghi nhận khoản thu phí hủy hợp đồng theo phiếu thu ${item.invoiceNumber}.`;
    case 'DAY_TICKET':
      return `Ghi nhận khoản thu bán vé tập lượt trong ngày theo phiếu thu ${item.invoiceNumber}.`;
    case 'SERVICE_FEE':
      return `Ghi nhận khoản thu phí dịch vụ & tiện ích hội viên theo phiếu thu ${item.invoiceNumber}.`;
    case 'RETAIL':
    case 'POS_RETAIL':
      return `Ghi nhận khoản thu từ bán lẻ quầy theo phiếu thu ${item.invoiceNumber}.`;
    default:
      return `Ghi nhận khoản thu theo phiếu thu ${item.invoiceNumber}.`;
  }
}

export function ReceiptsTable({
  items,
  isLoading,
  pageIndex,
  pageSize,
  onClearFilter,
  onView,
}: ReceiptsTableProps) {
  const columns: ColumnDef<InvoiceSummaryDto>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[4%]',
      render: (_: unknown, idx: number) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full">
          {(pageIndex - 1) * pageSize + idx + 1}
        </span>
      ),
    },
    {
      key: 'invoiceNumber',
      header: 'Số phiếu thu',
      width: 'w-[12%]',
      render: (item: InvoiceSummaryDto) => (
        <button
          type="button"
          onClick={() => onView?.(item)}
          className="text-left font-normal text-[#064343] hover:underline cursor-pointer text-[12.5px] min-[1680px]:text-[14px] truncate block w-full"
          title={item.invoiceNumber}
        >
          {item.invoiceNumber}
        </button>
      ),
    },
    {
      key: 'date',
      header: 'Ngày thu',
      width: 'w-[9%]',
      render: (item: InvoiceSummaryDto) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full">
          {formatDate(item.paidAt || item.issuedAt)}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Đối tượng',
      width: 'w-[13%]',
      truncate: true,
      pr: 'pr-3',
      render: (item: InvoiceSummaryDto) => {
        const displayName = getCustomerDisplayName(item);
        return (
          <div className="flex items-center gap-[8px] min-[1680px]:gap-[10px] min-w-0">
            <div className="relative w-[26px] h-[26px] min-[1680px]:w-[28px] min-[1680px]:h-[28px] rounded-full overflow-hidden bg-slate-200 shrink-0 flex items-center justify-center">
              <span className="font-normal text-xs text-[#064343]">
                {displayName.charAt(0).toUpperCase()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onView?.(item)}
              className="text-left font-normal text-[#202939] hover:underline cursor-pointer truncate block w-full text-[12.5px] min-[1680px]:text-[14px]"
              title={displayName}
            >
              {displayName}
            </button>
          </div>
        );
      },
    },
    {
      key: 'referenceType',
      header: 'Nguồn thu',
      width: 'w-[11%]',
      truncate: true,
      pr: 'pr-3',
      render: (item: InvoiceSummaryDto) => (
        <span
          className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full"
          title={getReferenceTypeLabel(item.referenceType)}
        >
          {getReferenceTypeLabel(item.referenceType)}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Nội dung thu',
      width: 'w-[14%]',
      truncate: true,
      pr: 'pr-4',
      render: (item: InvoiceSummaryDto) => {
        const desc = getReceiptDescription(item);
        return (
          <span
            className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#64748B] truncate block w-full"
            title={desc}
          >
            {desc}
          </span>
        );
      },
    },
    {
      key: 'amount',
      header: 'Số tiền thu',
      width: 'w-[12%]',
      pr: 'pr-3',
      render: (item: InvoiceSummaryDto) => (
        <span className="font-medium text-[#064343] text-[12.5px] min-[1680px]:text-[14px] truncate block w-full" title={`+${formatVND(item.totalAmount)}`}>
          +{formatVND(item.totalAmount)}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức',
      width: 'w-[10%]',
      pr: 'pr-3',
      render: (item: InvoiceSummaryDto) => (
        <span className="text-[12.5px] min-[1680px]:text-[14px] font-normal text-[#202939] truncate block w-full" title={formatPaymentMethodLabel(item.paymentMethod)}>
          {formatPaymentMethodLabel(item.paymentMethod)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: 'w-[9%]',
      render: (item: InvoiceSummaryDto) => {
        if (item.status === 'PAID') {
          return (
            <Badge variant="active" className="text-[12px] px-2.5 py-0.5 font-normal">
              Đã thu tiền
            </Badge>
          );
        }
        if (item.status === 'PENDING') {
          return (
            <Badge variant="upcoming" className="text-[12px] px-2.5 py-0.5 font-normal">
              Chờ thanh toán
            </Badge>
          );
        }
        return (
          <Badge variant="discontinued" className="text-[12px] px-2.5 py-0.5 font-normal">
            Đã hủy
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: 'w-[6%]',
      headerClassName: 'text-left pl-[10px]',
      render: (item: InvoiceSummaryDto) => (
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            onClick={() => onView?.(item)}
            className="w-[28px] h-[28px] rounded-[6px] flex items-center justify-center hover:bg-[#FFB800]/15 transition-colors cursor-pointer"
            title="Xem chi tiết phiếu thu"
            aria-label="Xem chi tiết"
          >
            <EyeViewIcon className="w-[18px] h-[18px]" color="#FFB800" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full">
      <DataTable
        columns={columns}
        data={items}
        isLoading={isLoading}
        skeletonRowCount={pageSize}
        rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
        keyExtractor={(item) => item.id}
        emptyState={
          <EmptySearchState
            title="Chưa có dữ liệu phiếu thu nào"
            message="Toàn bộ các khoản thu từ hóa đơn và gói tập sẽ được hiển thị tại đây."
            onClearFilter={onClearFilter}
          />
        }
      />
    </div>
  );
}

export default ReceiptsTable;
