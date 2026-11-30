'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminMemberService } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { formatDateTime, formatSalaryNumber } from '@/lib/utils';
import { formatPaymentMethodLabel } from '@/lib/payments';
import type { MemberTransaction } from '@/types/member';

interface TransactionHistoryTabProps {
  memberId: string;
}

const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  PURCHASE: 'Mua gói',
  RENEW: 'Gia hạn gói',
  FREEZE_FEE: 'Phí bảo lưu',
  TRANSFER_FEE: 'Phí chuyển nhượng',
  OTHER: 'Khác',
};

function transactionTypeLabel(type: string): string {
  return TRANSACTION_TYPE_LABELS[type] || type;
}

export function TransactionHistoryTab({ memberId }: TransactionHistoryTabProps) {
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-member-transactions', memberId, page],
    queryFn: () => adminMemberService.transactions(memberId, { page, pageSize }),
    enabled: !!memberId,
  });

  const transactions: MemberTransaction[] = res?.data?.items ?? [];
  const total = res?.data?.totalCount ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  if (isError) {
    return (
      <div className="min-h-[200px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  if (!isLoading && transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-2">
        <p className="text-[14px] text-[#64748B]">Chưa có giao dịch nào.</p>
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
      header: 'Mã phiếu',
      width: 'w-[15%]',
      className: 'whitespace-nowrap',
      render: (tx) => (
        <span className="text-[#064343] font-normal">{tx.invoiceCode}</span>
      ),
    },
    {
      key: 'type',
      header: 'Loại',
      width: 'w-[16%]',
      render: (tx) => (
        <span className="text-[12px] bg-white border border-[#E2E8F0] text-[#525252] px-2.5 py-1 rounded-[6px] whitespace-nowrap">
          {transactionTypeLabel(tx.type)}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền',
      width: 'w-[14%]',
      className: 'whitespace-nowrap',
      render: (tx) => (
        <span className="font-medium text-[#064343]">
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
      width: 'w-[18%]',
      className: 'whitespace-nowrap',
      render: (tx) => formatDateTime(tx.createdAt),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="text-[13px] text-[#64748B]">Tổng cộng {total} giao dịch</div>

      <DataTable
        columns={columns}
        data={transactions}
        isLoading={isLoading}
        keyExtractor={(tx) => tx.id}
        skeletonRowCount={5}
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="h-8 px-3 rounded-[6px] border border-[#E2E8F0] text-[13px] text-[#525252] disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
          >
            Trước
          </button>
          <span className="text-[13px] text-[#64748B]">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="h-8 px-3 rounded-[6px] border border-[#E2E8F0] text-[13px] text-[#525252] disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
          >
            Sau
          </button>
        </div>
      )}
    </div>
  );
}

export default TransactionHistoryTab;
