'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QrCode, Camera, UserCheck } from 'lucide-react';
import { adminMemberService } from '@/lib/api';
import { DataTable, type ColumnDef } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { formatDateTime } from '@/lib/utils';
import type { MemberCheckin } from '@/types/member';

interface CheckinHistoryTabProps {
  memberId: string;
}

function CheckinMethodIcon({ method }: { method: string }) {
  switch ((method || '').toUpperCase()) {
    case 'QR':
      return <QrCode className="w-3.5 h-3.5" />;
    case 'FACE':
      return <Camera className="w-3.5 h-3.5" />;
    default:
      return <UserCheck className="w-3.5 h-3.5" />;
  }
}

function methodLabel(method: string): string {
  switch ((method || '').toUpperCase()) {
    case 'QR':
      return 'QR Code';
    case 'FACE':
      return 'Nhận diện khuôn mặt';
    case 'MANUAL':
      return 'Thủ công';
    default:
      return method;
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

  if (isError) {
    return (
      <div className="min-h-[200px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => refetch()} />
      </div>
    );
  }

  if (!isLoading && checkins.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-2">
        <p className="text-[14px] text-[#64748B]">Chưa có lịch sử check-in.</p>
      </div>
    );
  }

  const columns: ColumnDef<MemberCheckin>[] = [
    {
      key: 'stt',
      header: 'STT',
      width: 'w-[6%]',
      render: (_item, idx) => (page - 1) * pageSize + idx + 1,
    },
    {
      key: 'checkinAt',
      header: 'Thời gian vào',
      width: 'w-[18%]',
      className: 'whitespace-nowrap',
      render: (item) => formatDateTime(item.checkinAt),
    },
    {
      key: 'checkoutAt',
      header: 'Thời gian ra',
      width: 'w-[18%]',
      className: 'whitespace-nowrap',
      render: (item) =>
        item.checkoutAt ? (
          formatDateTime(item.checkoutAt)
        ) : (
          <span className="text-[#9EA5C0]">Chưa ra</span>
        ),
    },
    {
      key: 'method',
      header: 'Phương thức',
      width: 'w-[20%]',
      render: (item) => (
        <span className="inline-flex items-center gap-1.5 text-[12px] text-[#525252] bg-white border border-[#E2E8F0] px-2.5 py-1 rounded-[6px]">
          <CheckinMethodIcon method={item.method} />
          {methodLabel(item.method)}
        </span>
      ),
    },
    {
      key: 'staffName',
      header: 'Nhân viên',
      width: 'w-[16%]',
      truncate: true,
      render: (item) =>
        item.staffName || <span className="text-[#9EA5C0]">—</span>,
    },
    {
      key: 'note',
      header: 'Ghi chú',
      width: 'w-[22%]',
      truncate: true,
      render: (item) => item.note || <span className="text-[#9EA5C0]">—</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="text-[13px] text-[#64748B]">Tổng cộng {total} lần check-in</div>

      <DataTable
        columns={columns}
        data={checkins}
        isLoading={isLoading}
        keyExtractor={(item) => item.id}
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

export default CheckinHistoryTab;
