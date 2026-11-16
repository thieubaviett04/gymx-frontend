'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, QrCode, Camera, UserCheck } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { ConnectionErrorState } from '@/components/shared';
import { formatDateTime } from '@/lib/utils';
import type { MemberCheckin } from '@/types/member';

interface CheckinHistoryTabProps {
  memberId: string;
}

function CheckinMethodIcon({ method }: { method: string }) {
  switch ((method || '').toUpperCase()) {
    case 'QR': return <QrCode className="w-3.5 h-3.5" />;
    case 'FACE': return <Camera className="w-3.5 h-3.5" />;
    default: return <UserCheck className="w-3.5 h-3.5" />;
  }
}

function methodLabel(method: string): string {
  switch ((method || '').toUpperCase()) {
    case 'QR': return 'QR Code';
    case 'FACE': return 'Nhận diện khuôn mặt';
    case 'MANUAL': return 'Thủ công';
    default: return method;
  }
}

export function CheckinHistoryTab({ memberId }: CheckinHistoryTabProps) {
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data: res, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-member-checkins', memberId, page],
    queryFn: () => adminMemberService.checkins(memberId, { page, pageSize }),
    enabled: !!memberId,
  });

  const checkins: MemberCheckin[] = res?.data?.items ?? [];
  const total = res?.data?.totalCount ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-[#064343]" />
        <p className="text-[13px] text-[#64748B]">Đang tải lịch sử check-in...</p>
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

  if (checkins.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-2">
        <p className="text-[14px] text-[#64748B]">Chưa có lịch sử check-in.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-[13px] text-[#64748B]">Tổng cộng {total} lần check-in</div>
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-separate border-spacing-y-[4px]">
          <thead>
            <tr className="bg-white">
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">STT</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Thời gian vào</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Thời gian ra</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Phương thức</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Nhân viên</th>
              <th className="py-2 px-3 text-[12px] font-medium text-[#64748B] whitespace-nowrap">Ghi chú</th>
            </tr>
          </thead>
          <tbody>
            {checkins.map((item, idx) => (
              <tr key={item.id} className="bg-white hover:bg-[#F8FAFC] transition-colors">
                <td className="py-3 px-3 text-[13px] text-[#64748B] rounded-l-[8px]">
                  {(page - 1) * pageSize + idx + 1}
                </td>
                <td className="py-3 px-3 text-[13px] text-[#202939] font-medium whitespace-nowrap">
                  {formatDateTime(item.checkinAt)}
                </td>
                <td className="py-3 px-3 text-[13px] text-[#202939] whitespace-nowrap">
                  {item.checkoutAt ? formatDateTime(item.checkoutAt) : <span className="text-[#9EA5C0]">Chưa ra</span>}
                </td>
                <td className="py-3 px-3">
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-[#525252] bg-[#F1F5F9] px-2.5 py-1 rounded-[6px]">
                    <CheckinMethodIcon method={item.method} />
                    {methodLabel(item.method)}
                  </span>
                </td>
                <td className="py-3 px-3 text-[13px] text-[#202939]">
                  {item.staffName || <span className="text-[#9EA5C0]">—</span>}
                </td>
                <td className="py-3 px-3 text-[13px] text-[#64748B] rounded-r-[8px]">
                  {item.note || <span className="text-[#9EA5C0]">—</span>}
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

export default CheckinHistoryTab;
