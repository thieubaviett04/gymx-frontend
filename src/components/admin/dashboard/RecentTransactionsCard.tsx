'use client';

import React, { useMemo } from 'react';
import { Link } from '@/i18n/routing';
import { Badge, DataTable, type ColumnDef } from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
import { formatPaymentMethodLabel } from '@/lib/payments';
import { formatVND } from '@/lib/utils/formatters';
import type { DashboardRecentTransactionDto } from '@/types/revenue';

export interface TransactionItem {
  id: string;
  customerName: string;
  code: string;
  packageName: string;
  time: string;
  amount: string;
  status: 'completed' | 'pending' | 'failed';
  statusText: string;
}

export function RecentTransactionsCard({
  transactions,
  isLoading = false,
}: {
  transactions?: DashboardRecentTransactionDto[];
  isLoading?: boolean;
}) {
  const list = transactions ?? [];

  const columns: ColumnDef<DashboardRecentTransactionDto>[] = useMemo(
    () => [
      {
        key: 'stt',
        header: 'STT',
        width: 'w-[4%]',
        render: (_tx, idx) => idx + 1,
      },
      {
        key: 'code',
        header: 'Mã hóa đơn',
        width: 'w-[15%]',
        truncate: true,
        render: (tx) => (
          <Link
            href={`/admin/finance?search=${encodeURIComponent(tx.code)}`}
            className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] hover:underline tabular-nums truncate block"
            title={tx.code}
          >
            {tx.code}
          </Link>
        ),
      },
      {
        key: 'customer',
        header: 'Khách hàng',
        width: 'w-[13%]',
        truncate: true,
        render: (tx) => (
          <span
            className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#011010] truncate block"
            title={tx.customerName}
          >
            {tx.customerName}
          </span>
        ),
      },
      {
        key: 'customerPhone',
        header: 'Số điện thoại',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#202939] tabular-nums">
            {tx.customerPhone || '—'}
          </span>
        ),
      },
      {
        key: 'packageName',
        header: 'Gói / Dịch vụ',
        width: 'w-[15%]',
        truncate: true,
        render: (tx) => (
          <span
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] truncate block"
            title={tx.packageName}
          >
            {tx.packageName}
          </span>
        ),
      },
      {
        key: 'paymentMethod',
        header: 'Hình thức',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#475569]">
            {tx.paymentMethod ? formatPaymentMethodLabel(tx.paymentMethod) : '—'}
          </span>
        ),
      },
      {
        key: 'time',
        header: 'Thời gian',
        width: 'w-[11%]',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B] tabular-nums">
            {tx.time}
          </span>
        ),
      },
      {
        key: 'amount',
        header: 'Số tiền',
        width: 'w-[10%]',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] tabular-nums">
            {formatVND(tx.amount)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[10%]',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <Badge
            variant={
              tx.status === 'completed'
                ? 'active'
                : tx.status === 'pending'
                ? 'warning'
                : 'inactive'
            }
          >
            {tx.statusText}
          </Badge>
        ),
      },
    ],
    []
  );

  return (
    <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-6 pt-4 min-[1680px]:pt-5 pb-[22px] min-[1680px]:pb-[26px] shadow-xs flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex items-center min-h-[24px]">
          <span
            aria-hidden="true"
            className="absolute -left-4 sm:-left-5 min-[1680px]:-left-6 top-1/2 -translate-y-1/2 w-[4px] h-5 bg-[#064343] pointer-events-none"
          />
          <h2 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em]">
            Giao dịch mới nhất
          </h2>
        </div>
        <Link
          href="/admin/finance"
          title="Xem tất cả giao dịch"
          aria-label="Xem tất cả giao dịch"
          className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:bg-[#F0F5F5]/60 text-[#064343] inline-flex items-center justify-center transition-colors shrink-0"
        >
          <PopArrowUpRightIcon size={16} className="w-4 h-4 shrink-0" />
        </Link>
      </div>

      <DataTable
        columns={columns}
        data={list}
        isLoading={isLoading}
        keyExtractor={(tx) => tx.id}
        skeletonRowCount={5}
        rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
        tableClassName="w-full min-w-[820px] lg:min-w-full"
        emptyState={
          <TicketEmptyState
            illustration="finance"
            size="sm"
            title="Chưa có giao dịch nào"
            subtitle="Các giao dịch thanh toán mới nhất sẽ hiển thị tại đây."
          />
        }
      />
    </div>
  );
}

export default RecentTransactionsCard;
