'use client';

import React, { useMemo } from 'react';
import { Link } from '@/i18n/routing';
import { Badge, Card, CardContent, CardHeader, DataTable, type ColumnDef } from '@/components/ui';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { PopArrowUpRightIcon } from '@/components/ui/icons';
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
        key: 'code',
        header: 'Mã hóa đơn',
        width: 'w-[18%]',
        truncate: true,
        pr: 'pr-2',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#064343] tabular-nums truncate block">
            {tx.code}
          </span>
        ),
      },
      {
        key: 'customer',
        header: 'Khách hàng',
        width: 'w-[22%]',
        truncate: true,
        pr: 'pr-2',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-normal text-[#202939] truncate block">
            {tx.customerName}
          </span>
        ),
      },
      {
        key: 'packageName',
        header: 'Gói / Dịch vụ',
        width: 'w-[24%]',
        truncate: true,
        pr: 'pr-2',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#475569] truncate block">
            {tx.packageName}
          </span>
        ),
      },
      {
        key: 'time',
        header: 'Thời gian',
        width: 'w-[12%]',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <span className="text-[12px] min-[1680px]:text-[12.5px] text-[#64748B] tabular-nums">
            {tx.time}
          </span>
        ),
      },
      {
        key: 'amount',
        header: 'Số tiền',
        width: 'w-[12%]',
        align: 'right',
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
        width: 'w-[12%]',
        align: 'center',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <Badge
            variant={
              tx.status === 'completed'
                ? 'active'
                : tx.status === 'pending'
                ? 'inactive'
                : 'destructive'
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
    <Card className="h-full rounded-[8px] border-[#E2E8F0] bg-white shadow-xs relative overflow-hidden flex flex-col">
      <CardHeader className="px-0 pt-3.5 min-[1680px]:pt-5 pb-3 min-[1680px]:pb-4 border-b border-[#F1F5F9] space-y-0">
        <div className="relative flex items-center justify-between gap-2 px-4 sm:px-5 min-[1680px]:px-6">
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] pointer-events-none"
          />
          <h3 className="text-[16px] min-[1680px]:text-[18px] font-bold text-[#011010] leading-none tracking-[-0.02em] font-heading">
            Giao dịch mới nhất
          </h3>
          <Link
            href="/admin/finance"
            title="Xem tất cả giao dịch"
            aria-label="Xem tất cả giao dịch"
            className="w-8 h-8 rounded-[8px] border border-[#E2E8F0] bg-white hover:border-[#064343]/35 hover:bg-[#F0F5F5]/60 text-[#064343] inline-flex items-center justify-center transition-colors shrink-0"
          >
            <PopArrowUpRightIcon
              size={16}
              className="w-4 h-4 shrink-0"
            />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="px-4 sm:px-5 min-[1680px]:px-6 pt-2 pb-4 min-[1680px]:pb-6 flex-1 flex flex-col justify-between">
        <div className="flex-1">
          <DataTable
            columns={columns}
            data={list}
            isLoading={isLoading}
            keyExtractor={(tx) => tx.id}
            skeletonRowCount={5}
            rowHeightClass="h-[37px] min-[1680px]:h-[43px]"
            tableClassName="min-w-[600px] lg:min-w-full"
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
      </CardContent>
    </Card>
  );
}

export default RecentTransactionsCard;
