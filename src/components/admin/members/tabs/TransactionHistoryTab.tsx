'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { ConnectionErrorState } from '@/components/shared';
import { formatDateTime, formatSalaryNumber } from '@/lib/utils';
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
        <p className="text-[13px] text-[#64748B]">Đang tải lịch sử giao dịch...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-[200px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-2">
        <p className="text-[14px] text-[#64748B]">Chưa có giao dịch nào.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-[13px] text-[#64748B]">Tổng cộng {total} giao dịch</div>
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-[4px]">
          <thead>
            <tr className="bg-white">
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">STT</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Mã phiếu</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Loại</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Số tiền</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Phương thức TT</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Nhân viên thu</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Thời gian</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx, idx) => (
              <tr key={tx.id} className="bg-white hover:bg-[#F8FAFC] transition-colors">
                <td className="py-3 px-3 text-[13px] text-[#64748B] rounded-l-[8px]">
                  {(page - 1) * pageSize + idx + 1}
                </td>
                <td className="py-3 px-3 text-[13px] font-mono font-semibold text-[#064343]">
                  {tx.invoiceCode}
                </td>
                <td className="py-3 px-3">
                  <span className="text-[12px] bg-[#F1F5F9] text-[#525252] px-2.5 py-1 rounded-[6px]">
                    {transactionTypeLabel(tx.type)}
                  </span>
                </td>
                <td className="py-3 px-3 text-[13px] font-semibold text-[#064343] whitespace-nowrap">
                  {formatSalaryNumber(tx.amount)} ₫
                </td>
                <td className="py-3 px-3 text-[13px] text-[#202939]">
                  {tx.paymentMethod || <span className="text-[#9EA5C0]">—</span>}
                </td>
                <td className="py-3 px-3 text-[13px] text-[#202939]">
                  {tx.staffName || <span className="text-[#9EA5C0]">—</span>}
                </td>
                <td className="py-3 px-3 text-[13px] text-[#64748B] whitespace-nowrap rounded-r-[8px]">
                  {formatDateTime(tx.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="h-8 px-3 rounded-[6px] border border-[#E2E8F0] text-[13px] text-[#525252] disabled:opacity-40 hover:bg-slate-50"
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
            className="h-8 px-3 rounded-[6px] border border-[#E2E8F0] text-[13px] text-[#525252] disabled:opacity-40 hover:bg-slate-50"
          >
            Sau
          </button>
        </div>
      )}
    </div>
  );
}

export default TransactionHistoryTab;
