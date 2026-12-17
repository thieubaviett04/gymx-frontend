'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@/i18n/routing';
import { useRoleBasePath } from '@/lib/hooks';
import { adminMemberService } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { TicketEmptyState } from '@/components/admin/member-packages/shared/TicketEmptyState';
import { formatDateTime, formatSalaryNumber } from '@/lib/utils';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type { MemberTransaction } from '@/types/member';
import { MemberPagination } from '../MemberPagination';

interface TransactionHistoryTabProps {
  memberId: string;
}

const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  PACKAGE: 'Đăng ký gói tập',
  PURCHASE: 'Mua gói',
  RENEW: 'Gia hạn gói',
  PACKAGE_RENEWAL: 'Gia hạn gói tập',
  FREEZE: 'Bảo lưu gói',
  FREEZE_FEE: 'Phí bảo lưu',
  PACKAGE_FREEZE: 'Phí bảo lưu hợp đồng',
  TRANSFER: 'Sang nhượng gói',
  TRANSFER_FEE: 'Phí sang nhượng',
  PACKAGE_TRANSFER: 'Phí sang nhượng hợp đồng',
  CANCEL_FEE: 'Phí hủy hợp đồng',
  PACKAGE_CANCELLATION: 'Phí hủy hợp đồng',
  PT_SESSION: 'Gói PT',
  DAY_TICKET: 'Vé ngày',
  OTHER: 'Khác',
};

function transactionTypeLabel(type: string): string {
  const key = (type || '').toUpperCase();
  return TRANSACTION_TYPE_LABELS[key] || type;
}

export function TransactionHistoryTab({ memberId }: TransactionHistoryTabProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { isAdmin } = useRoleBasePath();
  const { data: res, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-member-transactions', memberId, page, pageSize],
    queryFn: () => adminMemberService.transactions(memberId, { page, pageSize }),
    enabled: !!memberId,
  });

  const transactions: MemberTransaction[] = res?.data?.items ?? [];
  const total = res?.data?.totalCount ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  if (isError) {
    return (
      <div className="flex flex-col gap-3 min-[1680px]:gap-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            LỊCH SỬ HÓA ĐƠN &amp; GIAO DỊCH
          </h4>
        </div>
        <div className="min-h-[200px] flex flex-col justify-center">
          <ConnectionErrorState
            error={error}
            size="sm"
            resourceLabel="lịch sử giao dịch"
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  if (!isLoading && transactions.length === 0) {
    return (
      <div className="flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
          <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
            LỊCH SỬ HÓA ĐƠN &amp; GIAO DỊCH
          </h4>
          <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
            Tổng cộng <span className="font-semibold text-[#064343]">{total}</span> giao dịch
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center">
          <TicketEmptyState
            illustration="finance"
            size="sm"
            title="Chưa có hóa đơn giao dịch"
            subtitle="Lịch sử hóa đơn thanh toán của hội viên sẽ hiển thị tại đây."
          />
        </div>
      </div>
    );
  }

  const columns: ColumnDef<MemberTransaction>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[6%]',
      render: (_tx, idx) => (page - 1) * pageSize + idx + 1,
    },
    {
      key: 'invoiceCode',
      header: 'Mã hóa đơn',
      width: 'w-[16%]',
      truncate: true,
      render: (tx) =>
        isAdmin ? (
          <Link
            href={`/admin/finance?tab=receipts&search=${encodeURIComponent(tx.invoiceCode)}&status=ALL&open=1`}
            className="text-[#064343] font-normal hover:underline truncate block"
            title={tx.invoiceCode}
          >
            {tx.invoiceCode}
          </Link>
        ) : (
          <span
            className="text-[#064343] font-normal truncate block"
            title={tx.invoiceCode}
          >
            {tx.invoiceCode}
          </span>
        ),
    },
    {
      key: 'type',
      header: 'Loại giao dịch',
      width: 'w-[16%]',
      truncate: true,
      render: (tx) => {
        const label = transactionTypeLabel(tx.type);
        return (
          <span
            className="text-[12.5px] min-[1680px]:text-[13px] font-normal text-[#202939] truncate block"
            title={label}
          >
            {label}
          </span>
        );
      },
    },
    {
      key: 'amount',
      header: 'Số tiền',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (tx) => (
        <span className="font-normal text-[#064343]">
          {formatSalaryNumber(tx.amount)} ₫
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'Phương thức TT',
      width: 'w-[15%]',
      truncate: true,
      render: (tx) =>
        tx.paymentMethod ? (
          formatPaymentMethodLabel(tx.paymentMethod)
        ) : (
          <span className="text-[#9EA5C0]">—</span>
        ),
    },
    {
      key: 'staffName',
      header: 'Nhân viên thu',
      width: 'w-[16%]',
      truncate: true,
      render: (tx) => tx.staffName || <span className="text-[#9EA5C0]">—</span>,
    },
    {
      key: 'createdAt',
      header: 'Thời gian',
      width: 'w-[17%]',
      className: 'whitespace-nowrap',
      render: (tx) => formatDateTime(tx.createdAt),
    },
  ];

  return (
    <div className="flex-1 flex flex-col gap-3 min-[1680px]:gap-4">
      <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2 min-[1680px]:pb-2.5">
        <h4 className="text-[12px] min-[1680px]:text-[13px] font-semibold text-[#011010] tracking-[-0.0074em] uppercase">
          LỊCH SỬ HÓA ĐƠN &amp; GIAO DỊCH
        </h4>
        <div className="text-[12.5px] min-[1680px]:text-[13px] text-[#64748B]">
          Tổng cộng <span className="font-semibold text-[#064343]">{total}</span> giao dịch
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <DataTable
          columns={columns}
          data={transactions}
          isLoading={isLoading}
          keyExtractor={(tx) => tx.id}
          skeletonRowCount={5}
        />
      </div>

      <div className="mt-auto pt-2">
        <MemberPagination
          pageIndex={page}
          pageSize={pageSize}
          totalCount={total}
          totalPages={Math.max(1, totalPages)}
          hasPreviousPage={page > 1}
          hasNextPage={page < totalPages}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}

export default TransactionHistoryTab;
