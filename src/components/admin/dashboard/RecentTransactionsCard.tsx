'use client';

import React, { useMemo } from 'react';
import { Link } from '@/i18n/routing';
import { Badge, Card, CardContent, CardHeader, DataTable, type ColumnDef } from '@/components/ui';
import { PopArrowRightIcon } from '@/components/ui/icons';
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
        key: 'customer',
        header: 'Khách hàng',
        width: 'w-[28%]',
        truncate: true,
        pr: 'pr-2',
        render: (tx) => (
          <div className="min-w-0">
            <p className="text-[12.5px] min-[1680px]:text-[13.5px] font-medium text-[#202939] truncate">
              {tx.customerName}
            </p>
            <p className="text-[11px] text-[#64748B] truncate">{tx.code}</p>
          </div>
        ),
      },
      {
        key: 'packageName',
        header: 'Gói / Dịch vụ',
        width: 'w-[28%]',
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
        width: 'w-[14%]',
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
        width: 'w-[16%]',
        align: 'right',
        className: 'whitespace-nowrap',
        render: (tx) => (
          <span className="text-[12.5px] min-[1680px]:text-[13.5px] font-semibold text-[#064343] tabular-nums">
            {formatVND(tx.amount)}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        width: 'w-[14%]',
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
            className="text-[11px] px-2 py-0.5"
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
            className="text-[12px] min-[1680px]:text-[13px] text-[#064343] hover:underline font-medium inline-flex items-center gap-1 shrink-0"
          >
            <span>Xem tất cả</span>
            <PopArrowRightIcon
              size={14}
              stroke="currentColor"
              strokeWidth={0.35}
              className="w-3.5 h-3.5 shrink-0"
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
            rowHeightClass="h-[42px] min-[1680px]:h-[48px]"
            tableClassName="min-w-[600px] lg:min-w-full"
            emptyState={
              <div className="py-10 text-center text-[13px] min-[1680px]:text-[14px] text-[#64748B]">
                Chưa có giao dịch nào được ghi nhận
              </div>
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

export default RecentTransactionsCard;
